"""Read a single hand description from an isolated upload directory."""

import hashlib
import io
import re
import zipfile
from pathlib import PurePosixPath
from urllib.parse import unquote

import numpy as np
import trimesh
from defusedxml import ElementTree as Safe
from scipy.spatial.transform import Rotation

EXT = {".urdf", ".obj", ".stl", ".glb"}
MAX = 240 * 1024 * 1024


def store(folder, files):
    total = 0

    def write(name, stream):
        nonlocal total
        path = PurePosixPath(name.replace("\\", "/"))
        if path.is_absolute() or ".." in path.parts or ":" in str(path):
            raise ValueError("不允许绝对路径或上级目录")
        if path.suffix.lower() not in EXT:
            return
        out = folder / path
        out.parent.mkdir(parents=True, exist_ok=True)
        if out.exists():
            raise ValueError("文件路径重复，请用模型根目录导入")
        with out.open("xb") as dest:
            while chunk := stream.read(1024 * 1024):
                total += len(chunk)
                if total > MAX:
                    raise ValueError("解压后模型不能超过 240 MiB")
                dest.write(chunk)

    for f in files:
        if f.filename.lower().endswith(".zip"):
            with zipfile.ZipFile(f.stream) as z:
                if len(z.infolist()) > 3000:
                    raise ValueError("ZIP 条目过多")
                for item in z.infolist():
                    if item.is_dir() or item.filename.startswith("__MACOSX/"):
                        continue
                    with z.open(item) as src:
                        write(item.filename, src)
        else:
            write(f.filename, f.stream)
    entries = sorted(
        str(p.relative_to(folder))
        for p in folder.rglob("*")
        if p.suffix.lower() == ".urdf"
    )
    if not entries:
        raise ValueError("未找到 .urdf，请先展开 Xacro 或选择包含 URDF 的目录")
    return entries


def vec(s):
    a = np.array([float(x) for x in s.split()])
    if a.shape != (3,) or not np.isfinite(a).all():
        raise ValueError("无效三维向量")
    return a


def origin(j):
    o = j.find("origin")
    if o is None:
        return np.zeros(3), Rotation.identity()
    return vec(o.get("xyz", "0 0 0")), Rotation.from_euler(
        "xyz", vec(o.get("rpy", "0 0 0"))
    )


def resolve(folder, p, name):
    s = unquote(name).replace("\\", "/")
    package = s.startswith("package://")
    s = s.removeprefix("package://").removeprefix("file://")
    if not package and not s.startswith("/"):
        local = (p.parent / s).resolve()
        if local.is_relative_to(folder.resolve()) and local.is_file():
            return local
    paths = [
        a
        for a in folder.rglob("*")
        if a.is_file() and a.suffix.lower() in EXT - {".urdf"}
    ]
    parts = [a for a in s.split("/") if a not in ("", ".", "..")]
    for i in range(len(parts)):
        found = [
            a
            for a in paths
            if a.relative_to(folder)
            .as_posix()
            .lower()
            .endswith("/".join(parts[i:]).lower())
        ]
        if len(found) == 1:
            return found[0]
        if len(found) > 1:
            break
    raise ValueError(f"缺失或歧义网格 {name}，请将 URDF 与 meshes 一起打包并保留子目录")


def geometry(folder, p, link):
    meshes = []
    for v in link.findall("visual") or link.findall("collision"):
        g = v.find("geometry")[0]
        if g.tag == "mesh":
            f = resolve(folder, p, g.get("filename"))
            typ = f.suffix[1:].lower()
            if typ not in ("obj", "stl", "glb"):
                raise ValueError("仅支持 OBJ、STL、内嵌 GLB 网格")
            a = trimesh.load(
                io.BytesIO(f.read_bytes()),
                file_type=typ,
                force="mesh",
                process=False,
                skip_materials=True,
                resolver=None,
            )
            a.vertices = a.vertices * vec(g.get("scale", "1 1 1"))
        elif g.tag == "box":
            a = trimesh.creation.box(vec(g.get("size")))
        elif g.tag == "sphere":
            a = trimesh.creation.icosphere(
                subdivisions=2, radius=float(g.get("radius"))
            )
        elif g.tag == "cylinder":
            a = trimesh.creation.cylinder(
                float(g.get("radius")), float(g.get("length"))
            )
        else:
            raise ValueError(f"不支持几何类型 {g.tag}")
        t, r = origin(v)
        a.vertices = (r.apply(a.vertices) + t) * 1000
        meshes.append(a)
    if not meshes:
        return None
    m = trimesh.util.concatenate(meshes)
    if len(m.faces) < 4 or not np.isfinite(m.vertices).all():
        raise ValueError(f"网格无效 {link.get('name')}")
    return m


PATTERNS = [
    "thumb|pollex|^th|_th",
    "index|forefinger|first|^ff|_ff",
    "middle_finger|middlefinger|^middle|_middle_|^mf|_mf",
    "ring|^rf|_rf",
    "pinky|pinkie|little|small|^lf|_lf",
]


TIP_FRAMES = ("thtip", "fftip", "mftip", "rftip", "lftip")


class Tree:
    def __init__(self, folder, file):
        self.folder = folder
        self.p = p = folder / file
        if (
            not p.resolve().is_relative_to(folder.resolve())
            or p.suffix.lower() != ".urdf"
        ):
            raise ValueError("请选择导入的 URDF")
        self.sha = hashlib.sha256(p.read_bytes()).hexdigest()
        self.xml = r = Safe.parse(p).getroot()
        self.links = {x.get("name"): x for x in r.findall("link")}
        self.joints = {x.find("child").get("link"): x for x in r.findall("joint")}
        self.parent = {l: j.find("parent").get("link") for l, j in self.joints.items()}
        if len(self.links) != len(r.findall("link")) or len(self.joints) != len(
            r.findall("joint")
        ):
            raise ValueError("重复的连杆或父节点")
        self.visible = [
            l
            for l, v in self.links.items()
            if v.find("visual") is not None or v.find("collision") is not None
        ]
        if len(self.links) > 400 or len(self.visible) < 5:
            raise ValueError("需要一只含有五指几何的手，最多 400 个连杆")
        self.chains = {l: self.chain(l) for l in self.links}

    def chain(self, l):
        path = []
        while l:
            if l in path or l not in self.links:
                raise ValueError("URDF 存在环或缺失连杆")
            path.insert(0, l)
            l = self.parent.get(l)
        return path

    def suggest(self):
        roots = [l for l in self.links if list(self.parent.values()).count(l) >= 5]
        root = max(
            roots,
            key=lambda l: (
                bool(re.search("palm|hand|base", l, re.I)),
                len(self.chains[l]),
            ),
            default=next(iter(self.links)),
        )
        tips = []
        for pattern in PATTERNS:
            names = [
                l
                for l in self.visible
                if root in self.chains[l][:-1]
                and re.search(
                    pattern, self.chains[l][self.chains[l].index(root) + 1], re.I
                )
            ]
            tips.append(max(names, key=lambda l: len(self.chains[l]), default=""))
        # Some hands name only the fixed tip frames. Use the closest visible
        # ancestor of each frame if the branch names do not identify five tips.
        if not all(tips) or len(set(tips)) != 5:
            by_name = {link.casefold(): link for link in self.links}
            marked = [
                next(
                    (
                        l
                        for l in reversed(self.chains.get(by_name.get(frame), []))
                        if l in self.visible
                    ),
                    "",
                )
                for frame in TIP_FRAMES
            ]
            if all(marked) and len(set(marked)) == 5:
                common = set.intersection(*(set(self.chains[l][:-1]) for l in marked))
                if common:
                    palm = max(common, key=lambda l: len(self.chains[l]))
                    try:
                        self.mapping(palm, marked)
                    except ValueError:
                        pass
                    else:
                        root, tips = palm, marked
        return dict(
            root=root,
            tips=tips,
            links=list(self.links),
            visible=self.visible,
            sha=self.sha,
        )

    def mapping(self, root, tips):
        if len(tips) != 5 or any(
            l not in self.visible or root not in self.chains[l][:-1] for l in tips
        ):
            raise ValueError("请指定掌部基座及五个有几何的末节连杆")
        paths = [self.chains[l][self.chains[l].index(root) + 1 :] for l in tips]
        if any(
            p[-1] in other
            for i, p in enumerate(paths)
            for j, other in enumerate(paths)
            if i != j
        ):
            raise ValueError("五指末节应各自位于不同分支")
        return paths


def finger_branches(paths):
    """Return the first exclusive link on each path below a shared ancestor."""
    owners = {}
    for path in paths:
        for link in path:
            owners[link] = owners.get(link, 0) + 1
    return [
        path[next(i for i, link in enumerate(path) if owners[link] == 1) :]
        for path in paths
    ]
