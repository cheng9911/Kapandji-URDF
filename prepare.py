"""Pre-compute a private local model for the model selector."""

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

from assets import Tree, resolve


def prepare(path, name, mode):
    if not re.fullmatch("[A-Za-z0-9_-]+", name):
        raise ValueError("Use letters, numbers, underscore or dash for the library key")
    root = Path(__file__).resolve().parent / ".local" / "library" / name
    root.mkdir(exist_ok=False, parents=True)
    try:
        tree = Tree(path.parent, path.name)
        suggestion = tree.suggest()
        tree.mapping(suggestion["root"], suggestion["tips"])
        files = [path]
        for mesh in tree.xml.findall("link/visual/geometry/mesh") + tree.xml.findall(
            "link/collision/geometry/mesh"
        ):
            files.append(resolve(path.parent, path, mesh.get("filename")))
        for f in set(files):
            out = root / f.relative_to(path.parent)
            out.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(f, out)
        cfg = dict(
            file=path.name, root=suggestion["root"], tips=suggestion["tips"], mode=mode
        )
        env = dict(os.environ, OPENBLAS_NUM_THREADS="1", OMP_NUM_THREADS="1")
        res = subprocess.run(
            [sys.executable, str(Path(__file__).with_name("engine.py")), str(root)],
            env=env,
            input=json.dumps(cfg),
            text=True,
            stdout=subprocess.PIPE,
            check=True,
        )
        data = dict(
            name=name, cfg=cfg, result=json.loads(res.stdout.strip().splitlines()[-1])
        )
        (root / "session.json").write_text(json.dumps(data))
        print(name, data["result"]["score"], flush=True)
    except BaseException:
        shutil.rmtree(root)
        raise


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("urdf", type=Path)
    a.add_argument("name")
    a.add_argument("--mode", choices=["quick", "standard", "deep"], default="standard")
    args = a.parse_args()
    prepare(args.urdf.resolve(), args.name, args.mode)
