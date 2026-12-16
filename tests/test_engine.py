import io
import zipfile
from pathlib import Path

import numpy as np
import pytest
import trimesh

from app import app
from assets import Tree, resolve
from engine import make
from solver import Audit, evaluate, score

EXAMPLE = Path(__file__).resolve().parents[1] / "examples"
HEAD = {"X-Kapandji": "local"}


def test_no_skip():
    rows = [{"k": k, "gap": 0.04} for k in range(11)]
    rows[0]["gap"] = None
    assert score(rows, 1) == 10
    rows[4]["gap"] = 1.6
    assert score(rows, 1) == 3 and score(rows, 2) == 10
    rows[9]["gap"] = None
    assert score(rows, 2) == 8


def test_urdf():
    cfg = Tree(EXAMPLE, "open_five.urdf").suggest()
    h = make(EXAMPLE, dict(file="open_five.urdf", **cfg))
    assert len(h.free) == 20 and not h.mimic
    h.update(h.home)
    assert not h.clashes()
    row = evaluate(h, 3, "quick")
    assert row["gap"] < 1 and len(row["end"]) == 20


def test_mimic_and_limit(tmp_path):
    import xml.etree.ElementTree as E

    root = E.parse(EXAMPLE / "open_five.urdf")
    joint = root.find("joint[@name='index_distal_joint']")
    E.SubElement(
        joint, "mimic", joint="index_middle_joint", multiplier="2", offset=".1"
    )
    root.write(tmp_path / "m.urdf")
    tr = Tree(tmp_path, "m.urdf")
    cfg = tr.suggest()
    h = Audit(tr, cfg["root"], cfg["tips"])
    assert len(h.free) == 19
    assert h.hi[h.free.index("index_middle_joint")] == pytest.approx(0.725)
    h.fk(h.hi)
    assert h.d.qpos[h.keys.index("index_distal_joint")] == pytest.approx(1.55)
    assert np.all(h.d.qpos >= h.m.jnt_range[:, 0] - 1e-8)


def bundle(files):
    stream = io.BytesIO()
    with zipfile.ZipFile(stream, "w") as z:
        for path, content in files.items():
            z.writestr(path, content)
    stream.seek(0)
    return dict(files=(stream, "test.zip"))


def test_zip_api():
    client = app.test_client()
    mesh = trimesh.creation.box([0.082, 0.026, 0.086]).export(file_type="stl")
    text = (
        (EXAMPLE / "open_five.urdf")
        .read_text()
        .replace(
            '<box size="0.082 0.026 0.086" />',
            '<mesh filename="package://sample/meshes/palm.stl" />',
        )
    )
    assert "package://" in text
    data = bundle({"hand/robot.urdf": text, "hand/meshes/palm.stl": mesh})
    body = client.post("/import", headers=HEAD, data=data).get_json()
    cfg = dict(id=body["id"], file=body["files"][0])
    info = client.post("/inspect", json=cfg, headers=HEAD).get_json()
    cfg.update(root=info["root"], tips=info["tips"])
    response = client.post("/preview", json=cfg, headers=HEAD)
    assert response.status_code == 200, response.get_json().get("error")
    assert len(response.get_json()["points"]) == 12


def test_bad_input(tmp_path):
    c = app.test_client()
    assert c.post("/import").status_code == 403
    assert (
        c.post("/import", headers=HEAD, data=bundle({"../bad.urdf": "x"})).status_code
        == 400
    )
    with pytest.raises(ValueError):
        resolve(tmp_path, tmp_path / "hand.urdf", "missing.obj")
    assert (
        c.post(
            "/inspect", headers=HEAD, json=dict(id="demo", file="../hidden.urdf")
        ).status_code
        == 400
    )


def test_shared_palm_branch(tmp_path):
    import xml.etree.ElementTree as E

    robot = E.parse(EXAMPLE / "open_five.urdf")
    E.SubElement(robot.getroot(), "link", name="palm_arch")
    arch = E.SubElement(
        robot.getroot(), "joint", name="palm_arch_joint", type="revolute"
    )
    E.SubElement(arch, "parent", link="palm")
    E.SubElement(arch, "child", link="palm_arch")
    E.SubElement(arch, "axis", xyz="0 0 1")
    E.SubElement(arch, "limit", lower="-0.25", upper="0.25")
    for finger in ("ring", "little"):
        robot.find(f"joint[@name='{finger}_spread_joint']/parent").set(
            "link", "palm_arch"
        )
    distal = [
        "thumb_distal",
        "index_distal",
        "middle_distal",
        "ring_distal",
        "little_distal",
    ]
    for frame, link in zip(("thtip", "fftip", "mftip", "rftip", "lftip"), distal):
        E.SubElement(robot.getroot(), "link", name=frame)
        fixed = E.SubElement(
            robot.getroot(), "joint", name=f"{frame}_joint", type="fixed"
        )
        E.SubElement(fixed, "parent", link=link)
        E.SubElement(fixed, "child", link=frame)
    index_spread = robot.find("joint[@name='index_spread_joint']")
    E.SubElement(index_spread, "mimic", joint="little_spread_joint", multiplier="0.5")
    robot.write(tmp_path / "arch.urdf")
    tree = Tree(tmp_path, "arch.urdf")
    mapping = tree.suggest()
    assert mapping["root"] == "palm"
    assert mapping["tips"] == distal
    h = Audit(tree, mapping["root"], mapping["tips"])
    assert (
        h.group["palm_arch"] == -1 and h.group["rftip"] == 3 and h.group["lftip"] == 4
    )
    index, ring, little = ({h.free[i] for i in h.active_joints(k)} for k in (1, 5, 6))
    assert {"little_spread_joint", "index_distal_joint"} <= index
    assert "palm_arch_joint" not in index
    assert {"ring_distal_joint", "palm_arch_joint"} <= ring
    assert {"little_distal_joint", "palm_arch_joint"} <= little
    assert "little_distal_joint" not in ring and "ring_distal_joint" not in little
    q = h.home.copy()
    q[h.free.index("palm_arch_joint")] = 0.1
    q[h.free.index("little_spread_joint")] = 0.2
    h.fk(q)
    assert h.d.qpos[h.keys.index("palm_arch_joint")] == pytest.approx(0.1)
    assert h.d.qpos[h.keys.index("index_spread_joint")] == pytest.approx(0.1)
    with pytest.raises(ValueError, match="末节"):
        tree.mapping("palm", [*distal[:-1], "ring_proximal"])
