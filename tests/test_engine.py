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
