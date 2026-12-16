"""Run against a served dist/ build or the published static application."""

import csv
import json
import os
import sys
import tempfile
import zipfile
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8874/"
fixture = Path("examples/open_five.urdf")
with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
    root = Path(tmp)
    with zipfile.ZipFile(root / "sample.zip", "w") as z:
        z.write(fixture, "hand/model.urdf")
    nested = root / "folder" / "subdir"
    nested.mkdir(parents=True)
    (nested / "model.urdf").write_bytes(fixture.read_bytes())
    browser = pw.chromium.launch(
        executable_path=os.getenv("CHROME_PATH"),
        args=["--enable-unsafe-swiftshader", "--headless=new"],
    )
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    page.set_default_timeout(30000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("requestfailed", lambda r: print(r.url[:150], r.failure, flush=True))
    page.goto(url)
    expect(page.locator("#score")).to_have_text("8", timeout=30000)
    for i, (name, total, independent) in enumerate(
        [("Shadow", 22, 22), ("L20", 21, 16)]
    ):
        if i:
            page.click('[data-preset="1"]')
        expect(page.locator("#hands")).to_have_value(str(i))
        expect(page.locator("#angles .joint")).to_have_count(total)
        expect(page.locator("#levels .level")).to_have_count(11)
        expect(page.locator("#start")).to_be_hidden()
        expect(page.locator("#score")).to_have_text("8")
        assert page.url.endswith("#" + name.lower())
        page.locator(".level").nth(8).click()
        angles = page.locator("#angles b").all_text_contents()
        page.locator("#time").fill("0")
        assert page.locator("#angles b").all_text_contents() != angles
        page.locator("#time").fill("1000")
        with page.expect_download() as report:
            page.click("#report")
        report.value.save_as(root / "preset.json")
        saved = json.loads((root / "preset.json").read_text())
        assert (
            saved["model"] == name
            and saved["precomputed"]
            and saved["solver"] == "python"
        )
        assert saved["score"] == 8 and len(saved["rows"]) == 11
        reference = json.loads(Path(f"static/reviews/{name}.json").read_text())
        assert saved["rows"] == reference["result"]["rows"]
        page.click("#export")
        for subset, n in [("free", independent), ("full", total)]:
            page.select_option("#subset", subset)
            with page.expect_download() as trajectory:
                page.click("#json")
            trajectory.value.save_as(root / "trajectory.json")
            motion = json.loads((root / "trajectory.json").read_text())
            assert len(motion["channels"]) == n
            if subset == "full":
                assert all(
                    abs(a - b) < 1e-9
                    for a, b in zip(
                        motion["samples"][-1][2:], saved["rows"][8]["end"], strict=True
                    )
                )
        page.click("#download form button")
        print("review", name, "verified", flush=True)
    page.click("#record")
    page.wait_for_selector("#video[open]")
    assert page.locator("video").evaluate("v => !!v.src")
    page.click("#video button")
    page.click('[data-preset="2"]')
    expect(page.locator("#score")).to_have_text("5", timeout=30000)
    print(url, "ready", flush=True)
    requests = []
    page.on("request", lambda r: requests.append((r.method, r.url)))
    for f in [fixture, root / "sample.zip", root / "folder"]:
        page.click("#load")
        page.locator("#folder" if f.is_dir() else "#files").set_input_files(f)
        page.click("#show")
        page.wait_for_selector("#imports", state="hidden")
        page.click("#start")
        page.get_by_text("评分完成", exact=False).wait_for()
        expect(page.locator("#score")).to_have_text("5")
        expect(page.locator("#angles .joint")).to_have_count(20)
        page.locator(".level").nth(3).click()
        print("scored", f.name, flush=True)
    for button in ["#report", "#export"]:
        if button == "#export":
            page.click(button)
        with page.expect_download() as data:
            page.click("#json" if button == "#export" else button)
        data.value.save_as(root / "result.json")
        result = json.loads((root / "result.json").read_text())
        if button == "#report":
            assert result["solver"] == "browser" and result["score"] == 5
        else:
            assert len(result["channels"]) == 20 and len(result["samples"]) >= 151
            with page.expect_download() as csv_file:
                page.click("#csv")
            csv_file.value.save_as(root / "angles.csv")
            with (root / "angles.csv").open(encoding="utf-8-sig") as stream:
                rows = list(csv.reader(stream))
            assert len(rows) == len(result["samples"]) + 1
            assert all(len(row) == 22 for row in rows)
            page.click("#download form button")
    page.click("#record")
    page.wait_for_selector("#video[open]")
    with page.expect_download() as dl:
        page.click("#save")
    dl.value.save_as(root / "video.webm")
    assert (root / "video.webm").stat().st_size > 1000
    assert not errors, errors
    assert all(
        method == "GET" and (resource.startswith((url, "blob:")))
        for method, resource in requests
    ), [(method, resource[:120]) for method, resource in requests]
    print("Report, angles, video and GET-only traffic verified.", flush=True)
    browser.close()
