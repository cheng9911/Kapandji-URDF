"""Export a saved right-hand test as scores, angles and sampled display landmarks."""

import json
import sys
from pathlib import Path

import mujoco
import numpy as np

from engine import make, preview


def export(folder):
    session = json.loads((folder / "session.json").read_text())
    cfg = session["cfg"]
    hand = make(folder, cfg)
    full = preview(hand)
    model = {k: full[k] for k in ("joints", "sha", "home", "points")}
    points = model["points"]
    # Store only the display paths needed for these motions. No source URDF,
    # link meshes, inertias, joint axes or uploaded filenames are serialized.
    chains = []
    for finger, tip in enumerate(cfg["tips"]):
        chain = []
        link = tip
        while link != cfg["root"]:
            chain.append(link)
            link = next(n["parent"] for n in hand.nodes if n["name"] == link)
        chain.reverse()
        if finger:
            chain = chain[-3:]
        elif folder.name == "Shadow":
            chain = ["thproximal", "thmiddle", "thdistal"]
        chains.append(chain)
    basis = np.array([np.cross(hand.up, hand.out), -hand.out, hand.up])

    def position(link, local=(0, 0, 0)):
        body = hand.d.body(link)
        return basis @ (1000 * body.xpos + body.xmat.reshape(3, 3) @ local)

    def sample(q, row):
        hand.d.qpos[:] = q
        mujoco.mj_kinematics(hand.m, hand.d)
        xyz = []
        for finger, chain in enumerate(chains):
            xyz.extend(position(link) for link in chain)
            tip = points["thumb" if not finger else str(finger + 2)]
            xyz.append(position(tip["link"], tip["xyz"]))
        for i, key in enumerate(("thumb", str(row["k"]))):
            xyz.append(position(points[key]["link"], row["points"][i]))
        gap = np.linalg.norm(xyz[-1] - xyz[-2])
        return np.array(xyz).round(3).flatten().tolist(), gap

    tracks = []
    for row in session["result"]["rows"]:
        frames = []
        for t in np.linspace(0, 1, 41):
            a, b = (model["home"], row["via"]) if t < 0.5 else (row["via"], row["end"])
            x = 2 * t if t < 0.5 else 2 * t - 1
            frame, gap = sample(a + (np.array(b) - a) * x**2 * (3 - 2 * x), row)
            frames.append(frame)
        if abs(gap - row["gap"]) > 0.001:
            raise ValueError("Saved contact points do not match this model")
        tracks.append(frames)
    model.update(
        up=[0, 0, 1],
        out=[0, -1, 0],
        clashes=[],
        profile=folder.name,
        replay={"lengths": [len(c) + 1 for c in chains], "tracks": tracks},
    )
    return {
        "name": folder.name,
        "mode": cfg["mode"],
        "model": model,
        "cfg": {k: cfg[k] for k in ("root", "tips")},
        "result": session["result"],
    }


if __name__ == "__main__":
    name = sys.argv[1]
    if name not in ("Shadow", "L20"):
        raise ValueError("Expected Shadow or L20")
    data = export(Path(".local/library") / name)
    Path(f"static/reviews/{name}.json").write_text(
        json.dumps(data, allow_nan=False, separators=(",", ":")) + "\n"
    )
