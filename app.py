"""Local-only hand evaluation studio. No controller connection."""

import os

os.environ["OPENBLAS_NUM_THREADS"] = "1"
os.environ["OMP_NUM_THREADS"] = "1"
import json
import secrets
import shutil
import signal
import subprocess
import sys
import tempfile
import threading
from pathlib import Path

from flask import Flask, Response, request, send_from_directory
from werkzeug.exceptions import HTTPException

from assets import MAX, Tree, store
from engine import make, preview

BASE = Path(__file__).resolve().parent
scratch = tempfile.TemporaryDirectory(prefix="kapandji-")
app = Flask(__name__)
app.config.update(
    MAX_CONTENT_LENGTH=MAX,
    MAX_FORM_PARTS=3000,
    TRUSTED_HOSTS=["localhost", "127.0.0.1"],
)
busy = threading.Lock()
library = {
    secrets.token_hex(16): path
    for path in sorted((BASE / ".local/library").glob("*/session.json"))
}


@app.get("/library")
def saved_list():
    return [dict(id=key, name=path.parent.name) for key, path in library.items()]


@app.get("/library/<key>")
def saved(key):
    path = library[key]
    data = json.loads(path.read_text())
    cfg = data["cfg"]
    cfg["id"] = key
    data.update(
        model=preview(make(path.parent, cfg)),
        description=Tree(path.parent, cfg["file"]).suggest(),
        mode=cfg["mode"],
    )
    return data


@app.before_request
def local_only():
    if request.method == "POST" and request.headers.get("X-Kapandji") != "local":
        return {"error": "请从本机工具页面操作"}, 403


@app.after_request
def headers(resp):
    resp.headers["X-Content-Type-Options"] = "nosniff"
    resp.headers["X-Frame-Options"] = "DENY"
    resp.headers["Content-Security-Policy"] = (
        "default-src 'self'; style-src 'self' 'unsafe-inline'; media-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
    )
    return resp


@app.errorhandler(Exception)
def problem(exc):
    if isinstance(exc, HTTPException):
        return {"error": exc.description}, exc.code
    return {"error": str(exc) or "请检查 URDF 结构和网格格式"}, 400


@app.get("/")
def index():
    return app.send_static_file("index.html")


@app.get("/example")
def example():
    return send_from_directory(BASE / "examples", "open_five.urdf", as_attachment=True)


@app.post("/import")
def upload():
    key = secrets.token_hex(16)
    folder = Path(scratch.name) / key
    folder.mkdir()
    try:
        return dict(id=key, files=store(folder, request.files.getlist("files")))
    except Exception:
        shutil.rmtree(folder)
        raise


def directory(cfg):
    key = cfg["id"]
    if key == "demo":
        return BASE / "examples"
    if key in library:
        return library[key].parent
    if (
        not isinstance(key, str)
        or len(key) != 32
        or not all(c in "0123456789abcdef" for c in key)
    ):
        raise ValueError("模型编号无效")
    folder = Path(scratch.name) / key
    if not folder.is_dir():
        raise ValueError("模型过期，请重新导入")
    return folder


@app.post("/inspect")
def inspect():
    cfg = request.get_json()
    return Tree(directory(cfg), cfg["file"]).suggest()


@app.post("/preview")
def model():
    cfg = request.get_json()
    return preview(make(directory(cfg), cfg))


@app.get("/demo")
def demo():
    folder = BASE / "examples"
    filename = "open_five.urdf"
    data = Tree(folder, filename).suggest()
    cfg = dict(id="demo", file=filename, root=data["root"], tips=data["tips"])
    return dict(
        cfg=cfg,
        description=data,
        model=preview(make(folder, cfg)),
        result=json.loads((folder / "results.json").read_text()),
    )


@app.post("/solve")
def run():
    cfg = request.get_json()
    folder = directory(cfg)
    if cfg["mode"] not in ("quick", "standard", "deep"):
        raise ValueError("未知求解模式")
    if not busy.acquire(False):
        return {"error": "已有求解任务在运行，请稍候"}, 409

    def events():
        try:
            with tempfile.TemporaryFile() as log:
                p = subprocess.Popen(
                    [sys.executable, str(BASE / "engine.py"), str(folder)],
                    stdin=subprocess.PIPE,
                    stdout=subprocess.PIPE,
                    stderr=log,
                    text=True,
                    start_new_session=True,
                )
                try:
                    p.stdin.write(json.dumps(cfg))
                    p.stdin.close()
                    for line in p.stdout:
                        if line.startswith("{"):
                            yield line
                    if p.wait():
                        log.seek(0)
                        err = log.read().decode(errors="replace").strip().splitlines()
                        yield (
                            json.dumps(
                                dict(
                                    error=err[-1]
                                    if err
                                    else "求解失败，请检查网格和关节限位"
                                )
                            )
                            + "\n"
                        )
                finally:
                    if p.poll() is None:
                        if os.name == "posix":
                            os.killpg(p.pid, signal.SIGTERM)
                        else:
                            p.terminate()
                        p.wait()
        finally:
            busy.release()

    return Response(events(), mimetype="application/x-ndjson")


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8769)
    app.run(host="127.0.0.1", port=parser.parse_args().port, threaded=True)
