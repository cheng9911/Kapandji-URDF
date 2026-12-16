import json
from pathlib import Path

from hand import Hand, np, unit

X, Y, Z = np.eye(3)
SVH_LANDMARK = json.loads(Path(__file__).with_name("svh-landmark.json").read_text())


def surface(mesh, p, n):
    """Outermost intersection of line from p in direction n with the actual mesh."""
    hits = mesh.ray.intersects_location([p + 150 * n], [-n])[0]
    if len(hits) == 0:
        return mesh.nearest.on_surface([p + 8 * n])[0][0]
    return hits[np.argmax(hits @ n)]


class Test(Hand):
    def __init__(self, tree, root, tips):
        super().__init__(tree, root, tips)
        name = self.name
        if name == "Custom":
            self.generic(tips)
            return
        L = name == "L20"
        I = name == "Inspire"
        S = name == "Shadow"
        self.out, self.radial, self.up = (
            (X, Y, Z) if L else ((-X, -Z, -Y) if I else (-Y, X, Z))
        )
        self.tips = []
        for i, pref in enumerate(self.prefix):
            l = pref + ("distal" if S else "_intermediate" if I and i else "_distal")
            axis = unit(np.array([0.82, 0.56, 0.0])) if I and not i else Y if I else Z
            pad = unit(np.cross(Z, axis)) if I else X if L else -Y
            v = self.links[l].vertices
            end = v[(v @ axis) > (v @ axis).max() - 1.5]
            seed = (end.max(0) + end.min(0)) / 2
            # Tilt the reference a little toward the pad, away from the nail.
            ref = surface(self.links[l], seed - 6 * axis + 2 * pad, axis)
            self.tips.append((l, ref, axis, pad))
        self.thumb = self.tips[0]
        self.goals = {}
        for k in range(3, 7):
            self.goals[k] = self.tips[k - 2][:3]
        idx, pinky = self.prefix[1], self.prefix[-1]
        prox = idx + ("proximal" if S else "_proximal")
        mid = idx + ("middle" if S else "_intermediate" if I else "_middle")
        little = pinky + ("proximal" if S else "_proximal")
        lm = pinky + ("middle" if S else "_intermediate" if I else "_middle")
        dl = self.tips[1][0]

        def mark(k, l, seed, n):
            if k >= 7 and k <= 9:
                tip = np.array(seed) + 9 * n
                self.goals[k] = (l, self.links[l].nearest.on_surface([tip])[0][0], n)
                return
            self.goals[k] = (l, surface(self.links[l], seed, n), n)

        if I:
            mark(0, prox, [-1, 16, -5], Z)
            mark(1, mid, [2, 11, -5], Z)
            mark(2, dl, [0, 33, -5], Z)
            mark(7, lm, [0, 19, -5], -X)
            mark(8, little, [0, 30, -6], -X)
            mark(9, self.root, [0, -132, 31], -X)
            mark(10, self.root, [0, -116, 29], -X)
        else:
            mark(0, prox, 22 * Z, self.radial)
            mark(1, mid, (16 if L else 13) * Z, self.radial)
            mark(2, dl, [-8, 0, 12] if L else [0, 0, 17], self.radial)
            mark(7, lm, (29 if L else 24) * Z, self.out)
            mark(8, little, 42 * Z, self.out) if L else mark(8, lm, 0 * Z, -Y)
            if L:
                mark(9, little, 3 * Z, X)
                mark(10, self.root, [-10, -37, 134], X)
            else:
                mark(9, "lfknuckle", 0 * Z, -Y)
                l = "lfmetacarpal"
                mark(
                    10,
                    l,
                    self.R(l).T @ ([-33, 0, 71] - self.pos(l)),
                    self.R(l).T @ (-Y),
                )

    def generic(self, tips):
        chains = [[l for l in path if l in self.links] for path in self.paths]
        base = [self.pos(path[0]) for path in self.paths]

        def direction(v):
            if np.linalg.norm(v) < 1.0e-6:
                raise ValueError("无法从张开姿态判断方向，请检查掌部和末节映射")
            return unit(v)

        centers = [self.pt(l, self.links[l].bounds.mean(0)) for l in tips]
        self.up = direction(np.mean(np.array(centers[1:]) - base[1:], 0))
        delta = centers[1] - centers[-1]
        self.radial = direction(delta - self.up * (delta @ self.up))
        out = np.cross(self.radial, self.up)
        # Infer palm side from the initial direction of finger flexion.
        probe = self.home.copy()
        for i, f in enumerate(self.fingers):
            if f > 0:
                probe[i] += 0.1 * (
                    (self.hi[i] if abs(self.hi[i]) >= abs(self.lo[i]) else self.lo[i])
                    - probe[i]
                )
        self.fk(probe)
        bend = sum(
            (self.pt(l, self.links[l].bounds.mean(0)) - centers[i]) @ out
            for i, l in enumerate(tips)
            if i
        )
        self.out = out if bend >= 0 else -out
        self.fk(self.home)
        self.tips = []
        for i, l in enumerate(tips):
            axis = direction(centers[i] - base[i])
            axis = self.R(l).T @ axis
            pad = self.R(l).T @ self.out
            mesh = self.links[l]
            ref = surface(mesh, mesh.bounds.mean(0), axis)
            self.tips.append((l, ref, axis, pad))
        self.thumb = self.tips[0]
        self.goals = {k: self.tips[k - 2][:3] for k in range(3, 7)}

        def mark(k, l, axis, fraction):
            m = self.links[l]
            c = m.bounds.mean(0)
            d = self.R(l).T @ self.up
            n = self.R(l).T @ axis
            height = m.vertices @ d
            c += d * (height.min() + fraction * np.ptp(height) - d @ c)
            self.goals[k] = (l, surface(m, c, n), n)

        idx, lf = chains[1], chains[-1]
        mark(0, idx[max(0, len(idx) - 3)], self.radial, 0.45)
        middle = idx[-2] if len(idx) >= 3 else idx[-1]
        fraction = 0.50 if len(idx) >= 3 else 0.24
        if (
            self.tree.sha in SVH_LANDMARK["urdf_sha256"]
            and self.root == SVH_LANDMARK["palm"]
            and middle == SVH_LANDMARK["index_middle"]
        ):
            # Use the distal part of the radial surface, still on the middle phalanx.
            fraction = SVH_LANDMARK["level_1_fraction"]
        mark(1, middle, self.radial, fraction)
        mark(2, idx[-1], self.radial, 0.65)
        mark(7, lf[-1], self.out, 0.14 if len(lf) >= 3 else 0.48)
        mark(8, lf[-2] if len(lf) >= 3 else lf[-1], self.out, 0.13)
        mark(9, lf[max(0, len(lf) - 3)], self.out, 0.12)
        palm = self.root if self.root in self.links else lf[0]
        seed = self.R(palm).T @ (base[-1] - self.pos(palm) - self.up * 16)
        n = self.R(palm).T @ self.out
        self.goals[10] = (palm, surface(self.links[palm], seed, n), n)

    def configure(self, points):
        for key, pt in points.items():
            l = pt["link"]
            v = np.asarray(pt["xyz"], float)
            if v.shape != (3,) or not np.isfinite(v).all():
                raise ValueError("触点坐标错误")
            if key == "thumb":
                if self.group[l] != 0:
                    raise ValueError("请在拇指上标记")
                self.thumb = (l, v, *self.thumb[2:])
            else:
                k = int(key)
                if self.group[l] != max(1, min(4, k - 2)) and not (
                    k >= 9 and self.group[l] == -1
                ):
                    raise ValueError("目标连杆与评分档位不匹配")
                self.goals[k] = (l, v, self.goals[k][2])
