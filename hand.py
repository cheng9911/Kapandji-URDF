"""URDF kinematics, FK in palm frame. Contact calculations in mm."""

import xml.etree.ElementTree as E
from itertools import combinations

import mujoco as mj
import numpy as np
from scipy.spatial import ConvexHull

from assets import finger_branches, geometry, origin, vec

PROFILES = {
    "171c28116fe6f1e7b885fd5cf046044c4367c7d0b8036ab4743946cc8e619b9a": "L20",
    "bfc377800d1913a36d4bf4693ffce0003f8a2555bf2a803b9a02c1f24b055769": "Inspire",
    "29a50063cced2fba81dfe3d208ba54499fc12635c9189d0822f7caa2771c36de": "Shadow",
}


def fmt(v):
    return " ".join(map(str, v))


def unit(v):
    return v / np.linalg.norm(v)


class Hand:
    def __init__(self, tree, root, tips):
        paths = tree.mapping(root, tips)
        self.paths = finger_branches(paths)
        mapping = tree.suggest()
        self.root = root
        self.name = name = (
            PROFILES.get(tree.sha, "Custom")
            if root == mapping["root"] and tips == mapping["tips"]
            else "Custom"
        )
        self.prefix = (
            ["th", "ff", "mf", "rf", "lf"]
            if name == "Shadow"
            else ["thumb", "index", "middle", "ring", "pinky"]
        )
        self.tree = tree
        self.velocity = {}
        self.nodes = []
        urdf = tree.xml
        self.links = {}
        self.parent = {}
        self.group = {}
        xml = E.Element("mujoco")
        sub = E.SubElement
        sub(xml, "compiler", angle="radian", boundmass=".001", boundinertia=".000001")
        sub(xml, "option", ccd_tolerance="1e-9", ccd_iterations="100")
        assets = sub(xml, "asset")
        bodies = sub(xml, "worldbody")
        contact = sub(xml, "contact")
        mimic = {}
        limits = {}

        def build(l, parent, j=None):
            b = sub(parent, "body", name=l)
            self.group[l] = next(
                (i for i, n in enumerate(self.paths) if n[0] in tree.chains[l]), -1
            )
            node = dict(name=l, parent=self.parent.get(l), group=self.group[l])
            self.nodes.append(node)
            if j is not None:
                node.update(
                    t=(origin(j)[0] * 1000).tolist(), r=origin(j)[1].as_quat().tolist()
                )
                t, r = origin(j)
                b.set("pos", fmt(t))
                b.set("quat", fmt(r.as_quat(scalar_first=True)))
                if j.get("type") != "fixed":
                    k = j.get("name")
                    lim = j.find("limit")
                    if (
                        j.get("type") != "revolute"
                        or lim is None
                        or lim.get("lower") is None
                        or lim.get("upper") is None
                    ):
                        raise ValueError(f"{k} 需要带上下限的 revolute 关节")
                    axis = (
                        vec(j.find("axis").get("xyz"))
                        if j.find("axis") is not None
                        else np.array([1.0, 0.0, 0.0])
                    )
                    if k in limits or not np.linalg.norm(axis):
                        raise ValueError("重复关节名或零转轴")
                    node.update(joint=k, axis=unit(axis).tolist())
                    self.velocity[k] = float(lim.get("velocity", 0))
                    limits[k] = [float(lim.get(key)) for key in ("lower", "upper")]
                    sub(
                        b,
                        "joint",
                        type="hinge",
                        name=k,
                        axis=fmt(axis),
                        range=fmt(limits[k]),
                    )
                    m = j.find("mimic")
                    if m is not None:
                        mimic[k] = (
                            m.get("joint"),
                            float(m.get("multiplier", "1")),
                            float(m.get("offset", "0")),
                        )
            a = geometry(tree.folder, tree.p, tree.links[l])
            if a is not None:
                self.links[l] = a
                verts = a.vertices[ConvexHull(a.vertices).vertices]
                sub(assets, "mesh", name=l, vertex=fmt((verts / 1000).flatten()))
                sub(b, "geom", name=l, type="mesh", mesh=l, margin="0.0003")
            for child in urdf.findall("joint"):
                if child.find("parent").get("link") == l:
                    c = child.find("child").get("link")
                    self.parent[c] = l
                    build(c, b, child)

        build(self.root, bodies)
        # Ignore integrated knuckles and nearby parts of the same mechanism.
        self.pairs = []
        for a, b in combinations(self.links, 2):
            near = self.parent.get(b) == a or self.parent.get(self.parent.get(b)) == a
            if name == "L20" and a == "base_link" and b == "thumb_metacarpals":
                near = True
            if name == "Shadow" and a == "palm" and b == "lfproximal":
                near = True
            if near:
                sub(contact, "exclude", body1=a, body2=b)
            else:
                self.pairs.append((a, b))
        self.m = m = mj.MjModel.from_xml_string(E.tostring(xml, encoding="unicode"))
        self.d = mj.MjData(m)
        self.ids = {n["name"]: m.body(n["name"]).id for n in self.nodes}
        self.gids = {l: m.geom(l).id for l in self.links}
        self.keys = [m.joint(i).name for i in range(m.njnt)]
        if not limits:
            raise ValueError("手掌下没有可动关节")
        self.mimic = mimic
        self.free = [k for k in self.keys if k not in mimic]
        self.A = np.zeros((len(self.keys), len(self.free)))
        self.bias = np.zeros(len(self.keys))
        if not self.free:
            raise ValueError("找不到独立关节")
        self.lo, self.hi = np.array([limits[k] for k in self.free]).T
        for i, k in enumerate(self.keys):
            master, w, off = mimic.get(k, (k, 1, 0))
            seen = {k}
            while master in mimic:
                if master in seen:
                    raise ValueError("mimic 循环引用")
                seen.add(master)
                master, f, b = mimic[master]
                off += w * b
                w *= f
            if master not in self.free:
                raise ValueError("未找到 mimic 主关节 " + master)
            idx = self.free.index(master)
            self.A[i, idx] = w
            self.bias[i] = off
            if not w:
                if not limits[k][0] <= off <= limits[k][1]:
                    raise ValueError("mimic 常量超限")
                continue
            bounds = (np.array(limits[k]) - off) / w
            self.lo[idx] = max(self.lo[idx], min(bounds))
            self.hi[idx] = min(self.hi[idx], max(bounds))
        joint_links = [m.body(m.jnt_bodyid[i]).name for i in range(len(self.keys))]
        joint_fingers = np.array([self.group[l] for l in joint_links])
        self.fingers = joint_fingers[[self.keys.index(k) for k in self.free]]
        # A shared palm joint or a drive joint on a different finger can still
        # affect a selected finger through an ancestor or a mimic relationship.
        self.drives = []
        for i, path in enumerate(paths):
            on_finger = [
                (group == i or l in path)
                for l, group in zip(joint_links, joint_fingers)
            ]
            self.drives.append(np.any(self.A[on_finger] != 0, axis=0))
        if not np.isfinite(self.A).all() or not np.all(self.lo <= self.hi):
            raise ValueError("关节限位冲突")
        self.home = np.clip(np.zeros(len(self.free)), self.lo, self.hi)
        self.fk(self.home)

    def active_joints(self, level):
        target = max(1, min(level - 2, 4))
        return np.flatnonzero(self.drives[0] | self.drives[target])

    def fk(self, q):
        m, d = self.m, self.d
        d.qpos[:] = self.A @ q + self.bias
        mj.mj_fwdPosition(m, d)

    def R(self, l):
        return self.d.xmat[self.ids[l]].reshape(3, 3)

    def pos(self, l):
        return self.d.xpos[self.ids[l]] * 1000

    def pt(self, l, x):
        return self.pos(l) + self.R(l) @ x

    def contacts(self):
        return [
            (
                self.m.geom(c.geom1).name,
                self.m.geom(c.geom2).name,
                round(c.dist * 1000, 3),
            )
            for c in self.d.contact
        ]

    def gap(self, a, b):
        p = np.zeros(6)
        g = mj.mj_geomDistance(self.m, self.d, self.gids[a], self.gids[b], 1.0, p)
        return g * 1000, p[:3] * 1000, p[3:] * 1000
