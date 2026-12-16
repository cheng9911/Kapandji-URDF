import base64
import json
import os
import sys
from multiprocessing import get_context
from pathlib import Path

import numpy as np

from assets import Tree
from solver import Audit, evaluate, score


def encode(a, dtype):
    return base64.b64encode(np.asarray(a, dtype=dtype).tobytes()).decode()


def preview(h):
    h.update(h.home)
    links = {}
    for l, m in h.links.items():
        v, i = np.unique(m.vertices.round(4), axis=0, return_inverse=True)
        links[l] = dict(v=encode(v, "<f4"), i=encode(i.reshape(-1)[m.faces], "<u4"))
    points = {str(k): dict(link=l, xyz=p.tolist()) for k, (l, p, n) in h.goals.items()}
    points["thumb"] = dict(link=h.thumb[0], xyz=h.thumb[1].tolist())
    joints = [
        dict(
            name=k,
            lower=float(lo),
            upper=float(hi),
            velocity=h.velocity[k],
            mimic=h.mimic.get(k),
        )
        for k, (lo, hi) in zip(h.keys, h.m.jnt_range)
    ]
    return dict(
        nodes=h.nodes,
        links=links,
        joints=joints,
        home=h.d.qpos.tolist(),
        points=points,
        up=h.up.tolist(),
        out=h.out.tolist(),
        sha=h.tree.sha,
        profile=h.name,
        clashes=h.clashes()[:6],
    )


def make(folder, cfg):
    h = Audit(Tree(folder, cfg["file"]), cfg["root"], cfg["tips"])
    h.configure(cfg.get("points", {}))
    return h


def level(k):
    return evaluate(hand, k, mode)


def dump(data):
    print(json.dumps(data, allow_nan=False), flush=True)


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    cfg = json.load(sys.stdin)
    hand = make(folder, cfg)
    mode = cfg["mode"]
    hand.update(hand.home)
    if hand.clashes():
        raise ValueError("初始姿态有非邻接部件相交，请检查模型或零位")
    rows = []
    if sys.platform.startswith("linux"):
        with get_context("fork").Pool(min(6, os.cpu_count() or 1)) as pool:
            for row in pool.imap_unordered(level, range(11)):
                rows.append(row)
                dump(dict(completed=len(rows)))
    else:
        for k in range(11):
            rows.append(level(k))
            dump(dict(completed=len(rows)))
    rows.sort(key=lambda row: row["k"])
    dump(dict(rows=rows, score=score(rows, 1.0)))
