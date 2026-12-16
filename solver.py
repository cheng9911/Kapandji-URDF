"""Bounded inverse kinematics with convex broad phase and triangle patch verification."""

import fcl
import mujoco as mj
import numpy as np
import trimesh
from numpy.linalg import norm
from scipy.optimize import differential_evolution, minimize

from targets import Test


def bvh(a):
    m = fcl.BVHModel()
    m.beginModel(len(a.faces), len(a.vertices))
    m.addSubModel(np.asarray(a.vertices), np.asarray(a.faces, dtype=np.int32))
    m.endModel()
    return fcl.CollisionObject(m)


class Audit(Test):
    def __init__(self, *args):
        super().__init__(*args)
        self.obj = {k: bvh(v) for k, v in self.links.items()}
        self.checkpairs = self.pairs.copy()
        if self.name == "L20":
            self.checkpairs.append(("base_link", "thumb_metacarpals"))

    def update(self, q):
        self.fk(q)
        for k, o in self.obj.items():
            o.setTransform(fcl.Transform(self.R(k), self.pos(k)))

    def dist(self, a, b):
        r = fcl.DistanceResult()
        d = fcl.distance(
            self.obj[a], self.obj[b], fcl.DistanceRequest(enable_nearest_points=True), r
        )
        return d, *r.nearest_points

    def clashes(self):
        return [
            (a, b)
            for a, b in self.checkpairs
            if fcl.collide(
                self.obj[a], self.obj[b], fcl.CollisionRequest(), fcl.CollisionResult()
            )
        ]


def solve(h, k, runs=16):
    a, x, axis, pad = h.thumb
    b, y, n = h.goals[k]
    active = np.where((h.fingers == 0) | (h.fingers == max(1, min(k - 2, 4))))[0]
    lo, hi = h.lo[active], h.hi[active]
    rng = np.random.default_rng(1000 + k)
    j1, j2 = np.empty((2, 3, h.m.nv))

    def jac(l, p, J):
        mj.mj_jac(h.m, h.d, J, None, p * 0.001, h.ids[l])
        return 1000 * J

    A = h.A[:, active]
    q = h.home.copy()
    ga, gb = h.gids[a], h.gids[b]

    def fun(z):
        q[active] = z
        h.fk(q)
        pa, pb = h.pt(a, xx), h.pt(b, yy)
        v = pa - pb
        g = v @ (jac(a, pa, j1) - jac(b, pb, j2))
        val = v @ v
        seen = set()
        for c in h.d.contact:
            i, j = c.geom
            pair = tuple(sorted((i, j)))
            if pair in seen:
                continue
            seen.add(pair)
            t = c.dist * 1000 - (0.02 if pair == target else 0.35)
            if t >= 0:
                continue
            p = c.pos
            mj.mj_jac(h.m, h.d, j1, None, p, h.m.geom_bodyid[i])
            mj.mj_jac(h.m, h.d, j2, None, p, h.m.geom_bodyid[j])
            val += W * t * t
            g += 1000 * W * t * (c.frame[:3] @ (j2 - j1))
        return (val + 0.03 * (z @ z)) / 2, g @ A + 0.03 * z

    target = tuple(sorted((ga, gb)))
    out = []
    for it in range(runs):
        # Vary seed and pad position to sample different admissible contacts.
        z = rng.uniform(lo, hi)
        if it == 0:
            z = (lo + hi) * 0.5
        xx = x.copy()
        yy = y.copy()
        if it % 4 == 1:
            xx = xx + pad * 4 - axis * 3
            if 3 <= k <= 6:
                yy = yy + h.tips[k - 2][3] * 4 - n * 3
        elif it % 4 == 2:
            xx = xx - axis * 4
            yy = yy - n * 2
        elif it % 4 == 3:
            xx = xx + pad * 6 - axis * 4
            yy = yy + rng.normal(0, 2, 3)
        for W in (2, 350):
            res = minimize(
                fun,
                z,
                jac=True,
                bounds=list(zip(lo, hi)),
                method="L-BFGS-B",
                options={"maxiter": 100, "ftol": 1e-10},
            )
            z = res.x
        q[active] = z
        h.fk(q)
        gap, p, r = h.gap(a, b)
        t, u = h.pt(a, x), h.pt(b, y)
        worst = min([0] + [c.dist * 1000 for c in h.d.contact])
        out.append(
            dict(
                q=q.tolist(),
                gap=gap,
                dt=norm(p - t),
                dy=norm(r - u),
                err=norm(t - u),
                worst=worst,
            )
        )
    return out


def patch(mesh, c, r):
    # Clip each triangle to an inscribed convex polyhedron.
    t = mesh.triangles
    t = t[((t.max(1) >= c - r) & (t.min(1) <= c + r)).all(1)]
    sphere = trimesh.creation.icosphere(subdivisions=1, radius=r)
    for axis, p in zip(sphere.face_normals, sphere.triangles_center):
        d = (t - c - p) @ axis
        valid = d <= 0
        keep = valid.all(1)
        cut = valid.any(1) & ~keep
        parts = [t[keep]]
        for count in [1, 2]:
            sel = cut & (valid.sum(1) == count)
            if not sel.any():
                continue
            i = (valid[sel] if count == 1 else ~valid[sel]).argmax(1)
            idx = np.arange(len(i))[:, None], (i[:, None] + np.arange(3)) % 3
            v = t[sel][idx]
            w = d[sel][idx]
            m = (
                v[:, :1]
                + (v[:, 1:] - v[:, :1]) * (w[:, :1] / (w[:, :1] - w[:, 1:]))[:, :, None]
            )
            parts.append(
                np.concatenate((v[:, :1] if count == 1 else v[:, 1:2], m), axis=1)
            )
            if count == 2:
                parts.append(np.concatenate((v[:, 1:], m[:, 1:]), axis=1))
        t = np.concatenate(parts)
    if not len(t):
        raise ValueError("触点不在表面，请重新标记")
    return bvh(
        trimesh.Trimesh(
            t.reshape(-1, 3), np.arange(t.size // 3).reshape(-1, 3), process=False
        )
    )


class Regions:
    def __init__(self, h, k):
        a, x, *_ = h.thumb
        b, y, n = h.goals[k]
        self.h, self.a, self.b = h, a, b
        self.obj1 = patch(h.links[a], x, 10)
        self.obj2 = patch(h.links[b], y, 8)
        self.req = fcl.DistanceRequest(enable_nearest_points=True)

    def measure(self):
        h = self.h
        for l, o in ((self.a, self.obj1), (self.b, self.obj2)):
            o.setTransform(fcl.Transform(h.R(l), h.pos(l)))
        r = fcl.DistanceResult()
        g = fcl.distance(self.obj1, self.obj2, self.req, r)
        return g, *r.nearest_points


def refine(h, k, seed=0):
    reg = Regions(h, k)
    ix = np.where((h.fingers == 0) | (h.fingers == max(1, min(k - 2, 4))))[0]
    q = h.home.copy()
    target = {h.gids[reg.a], h.gids[reg.b]}

    def f(z):
        q[ix] = z
        h.fk(q)
        g, p, r = reg.measure()
        return abs(g - 0.06) + sum(
            max(0, -c.dist * 1000 - (0.7 if set(c.geom) == target else 0)) ** 2 * 4
            for c in h.d.contact
        )

    res = differential_evolution(
        f,
        list(zip(h.lo[ix], h.hi[ix])),
        seed=123 + seed,
        tol=1e-5,
        popsize=8,
        maxiter=120,
    )
    f(res.x)
    h.update(q)
    return q.copy()


def polish(reg, q):
    h = reg.h
    for i in range(10):
        h.update(q)
        d, p, r = reg.measure()
        if d <= 0.055 or d > 3:
            break
        j1, j2 = np.empty((2, 3, h.m.nv))
        mj.mj_jac(h.m, h.d, j1, None, p * 0.001, h.ids[reg.a])
        mj.mj_jac(h.m, h.d, j2, None, r * 0.001, h.ids[reg.b])
        grad = ((p - r) / d) @ (j1 - j2) @ h.A * 1000
        grad[((q <= h.lo + 1e-6) & (grad > 0)) | ((q >= h.hi - 1e-6) & (grad < 0))] = 0
        if norm(grad) < 1.0e-4:
            break
        for scale in (1, 0.5, 0.2, 0.05, 0.01):
            z = np.clip(q - scale * (d - 0.04) * grad / (grad @ grad), h.lo, h.hi)
            h.update(z)
            if 0.001 < reg.measure()[0] < d - 1.0e-6 and not h.clashes():
                q = z
                break
        else:
            break
    return q


def paths(h, q, k):
    yield (q + h.home) * 0.5
    for alpha, beta in ((0.25, 0.65), (0.7, 0.3), (0.45, 0.35), (0.7, 0.7)):
        z = q.copy()
        z[h.fingers == 0] *= alpha
        z[h.fingers != 0] *= beta
        if h.name == "Shadow":
            z[-5] = 0.6
            z[-4] = 0.7
            for i in (0, 4, 8, 13):
                z[i] *= 0.1
        if h.name == "L20":
            z[-4] = q[-4] * 0.65
            z[-3] = 0.68
            z[-2] = 0.25
            z[-1] = 0.15
        yield z
    rng = np.random.default_rng(321 + k)
    for _ in range(5):
        ratio = rng.uniform(0.1, 0.9, len(q))
        z = q * ratio
        z[h.fingers == 0] = rng.uniform(h.lo, h.hi)[h.fingers == 0]
        yield z


def pathcheck(h, q, z, steps=41):
    # Check the most collision-prone samples first.
    f = np.linspace(0, 1, steps)
    traj = (
        h.home
        + np.minimum(2 * f[:, None], 1) * (z - h.home)
        + np.maximum(2 * f[:, None] - 1, 0) * (q - z)
    )
    for t in list(range(steps - 2, -1, -2)) + list(range(steps - 1, -1, -2)):
        h.update(traj[t])
        if h.clashes():
            return False
    return True


def evaluate(h, k, mode="standard"):
    reg = Regions(h, k)
    candidates = solve(h, k, {"quick": 4, "standard": 10, "deep": 24}[mode])
    shots = [np.array(s["q"]) for s in candidates]

    def select(shots):
        out = []
        for q in shots:
            h.update(q)
            if h.clashes():
                for step in (0.0001, 0.0005, 0.002, 0.008, 0.02):
                    z = q + step * (h.home - q)
                    h.update(z)
                    if not h.clashes():
                        q = z
                        break
                else:
                    continue
            q = polish(reg, q)
            h.update(q)
            g, p, r = reg.measure()
            if g < 1.0e-7 or h.clashes():
                continue
            a, x, *_ = h.thumb
            b, y, n = h.goals[k]
            ref = norm(h.pt(a, x) - p) + norm(h.pt(b, y) - r)
            out.append((max(0.06, g) + 0.0001 * ref + 0.00002 * norm(q), q))
        return out

    out = select(shots)
    if mode != "quick" and (not out or min(i[0] for i in out) > 0.5):
        out += select([refine(h, k, s) for s in range(2 if mode == "deep" else 1)])
    out.sort(key=lambda t: t[0])
    for _, q in out[:6]:
        for z in paths(h, q, k):
            z = np.clip(z, h.lo, h.hi)
            if not pathcheck(h, q, z, steps=41 if mode == "quick" else 161):
                continue
            h.update(q)
            gap, p, r = reg.measure()
            a, b = reg.a, reg.b
            return dict(
                k=k,
                gap=float(gap),
                points=[
                    (h.R(l).T @ (pt - h.pos(l))).tolist() for l, pt in [(a, p), (b, r)]
                ],
                via=(h.A @ z + h.bias).tolist(),
                end=h.d.qpos.tolist(),
            )
    return dict(k=k, gap=None, error="未找到通过自碰撞检查的路径")


def score(rows, tolerance):
    return next(
        (r["k"] - 1 for r in rows[1:] if r["gap"] is None or r["gap"] > tolerance), 10
    )
