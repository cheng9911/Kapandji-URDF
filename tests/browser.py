"""Optional browser smoke test. Start app.py first and install playwright chromium."""

import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

with TemporaryDirectory() as d, sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.getenv("CHROME_PATH"), args=["--enable-unsafe-swiftshader"]
    )
    p = browser.new_page(viewport={"width": 1440, "height": 900})
    errors = []
    p.on("pageerror", lambda e: errors.append(e))
    p.goto("http://127.0.0.1:8769/")
    expect(p.locator("#score")).to_have_text("8")
    expect(p.locator("#angles .joint")).to_have_count(22)
    p.click('[data-preset="1"]')
    expect(p.locator("#angles .joint")).to_have_count(21)
    p.click('[data-preset="2"]')
    expect(p.locator("#score")).to_have_text("5")
    p.click("#load")
    p.locator("#files").set_input_files("examples/open_five.urdf")
    p.click("#show")
    p.wait_for_selector("#imports", state="hidden")
    p.click("#start")
    p.get_by_text("评分完成", exact=False).wait_for(timeout=180000)
    p.locator(".level").nth(3).click()
    p.click("#record")
    p.wait_for_selector("#video[open]", timeout=30000)
    with p.expect_download() as f:
        p.click("#save")
    f.value.save_as(Path(d) / "clip.webm")
    assert (Path(d) / "clip.webm").stat().st_size > 1000
    p.click("#video button")
    p.click("#export")
    with p.expect_download() as f:
        p.click("#json")
    f.value.save_as(Path(d) / "joints.json")
    data = json.loads((Path(d) / "joints.json").read_text())
    assert len(data["channels"]) == 20
    assert data["samples"][0][0] == 0
    assert len(data["samples"]) >= 151
    assert not errors, errors
    browser.close()
