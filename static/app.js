import { pose, score, trajectory, toCSV } from "./motion.js";
import { viewport } from "./view.js";
const $ = (s) => document.querySelector(s),
  el = (tag, text) => {
    const e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    return e;
  };
const names = [
  "食指近节桡侧",
  "食指中节桡侧",
  "食指远节桡侧",
  "食指尖",
  "中指尖",
  "无名指尖",
  "小指尖",
  "小指 DIP",
  "小指 PIP",
  "小指根部",
  "远侧掌横纹",
];
const fields = [
  "手掌基座",
  "拇指末节",
  "食指末节",
  "中指末节",
  "无名指末节",
  "小指末节",
];
let data,
  model,
  rows,
  k = 3,
  t = 1,
  playing = false,
  picking = false,
  uploads,
  desc,
  raf,
  recording,
  videoUrl;
const hands = [],
  view = viewport($("canvas"), mark);
const gapText = (g) =>
  g === null || g === undefined ? "—" : g < 0.01 ? "<0.01" : g.toFixed(2);
const tol = () => Number($("#tol").value);
const passed = (r) => r?.gap != null && r.gap <= tol();
const row = () => rows?.[k];
const val = (id) => $(id).value;
const keys = () => model.joints.filter((j) => !j.mimic);
const status = (s, err = false) => {
  const o = $("#status");
  o.textContent = s;
  o.classList.toggle("error", err);
};
function fail(err) {
  const o = $("dialog[open] .error");
  if (o) o.textContent = err.message;
  else status(err.message, true);
}
function act(f) {
  return async (e) => {
    try {
      await f(e);
    } catch (err) {
      fail(err);
    }
  };
}
function download(contents, name, type = "application/json") {
  const a = el("a");
  a.download = name;
  a.href = URL.createObjectURL(new Blob([contents], { type }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function post(path, body, stream = false) {
  if (window.kapandjiBrowser)
    return window.kapandjiBrowser.post(path, body, model);
  const form = body instanceof FormData;
  const res = await fetch(path, {
    method: "POST",
    headers: {
      "X-Kapandji": "local",
      ...(!form ? { "Content-Type": "application/json" } : {}),
    },
    body: form ? body : JSON.stringify(body),
  });
  if (!res.ok) throw Error((await res.json()).error || res.statusText);
  return stream ? res : res.json();
}
function load(item) {
  const name =
    item.cfg.id === "demo"
      ? "Open Five · 示例"
      : item.cfg.file
          .split("/")
          .pop()
          .replace(/\.urdf$/i, "");
  item.name = name;
  hands.push(item);
  $("#hands").add(new Option(name, hands.length - 1, true, true));
  select(item);
}
function select(item) {
  stop();
  data = item;
  model = data.model;
  $("#hands").value = hands.indexOf(item);
  if (model.replay) {
    const anchor = "#" + item.name.toLowerCase();
    if (location.hash !== anchor) history.replaceState(null, "", anchor);
  } else if (/^#(shadow|l20)$/i.test(location.hash)) {
    history.replaceState(null, "", location.pathname + location.search);
  }
  $("#search").hidden = !!model.replay;
  $("#presets").hidden = !model.replay;
  $("#pick").hidden = $("#point").hidden = !!model.replay;
  if (model.replay) $("#point").value = "target";
  if (data.mode) $("#mode").value = data.mode;
  rows = data.result?.rows;
  k = rows ? 3 : 1;
  t = rows ? 1 : 0;
  picking = false;
  $("#pick").textContent = "重标触点";
  $("#meta").textContent =
    keys().length +
    " 个独立关节 · " +
    (model.profile === "Custom" ? "自动定位" : model.profile + " 标定");
  $("#jointInfo").textContent =
    model.joints.length +
    " 个关节，其中 " +
    (model.joints.length - keys().length) +
    " 个联动";
  $("#angles").replaceChildren(
    ...model.joints.map((j) => {
      const box = el("div");
      box.className = "joint";
      const title = el("div"),
        label = el("span", j.name);
      label.title = j.name;
      title.append(label, el("b"));
      const track = el("div");
      track.className = "track";
      track.append(el("i"));
      box.append(title, el("small"), track);
      return box;
    }),
  );
  $("#offsets").replaceChildren(
    ...keys().map((j, i) => {
      const lab = el("label");
      const order = el("input");
      order.type = "number";
      order.min = 1;
      order.value = i + 1;
      order.title = "通道顺序";
      const sign = el("select");
      sign.add(new Option("正向", 1));
      sign.add(new Option("反向", -1));
      const off = el("input");
      off.type = "number";
      off.step = "any";
      off.value = 0;
      off.title = "零位偏移 °";
      lab.append(el("span", j.name), order, sign, off);
      return lab;
    }),
  );
  view.open(model);
  refresh();
  if (model.replay)
    status("Python 标准搜索 · 简化外观回放。导入原模型可重新评分。");
  else if (model.clashes.length)
    status("初始网格相交，请检查 " + model.clashes[0].join(" / "), true);
  else
    status(
      rows
        ? "已载入计算结果，可选档回放或重新评分。"
        : "请核对各档蓝色触点，再开始评分。",
    );
}
function refresh() {
  const ready = !!rows;
  for (const btn of document.querySelectorAll("[data-preset]")) {
    const entry = hands[Number(btn.dataset.preset)];
    btn.setAttribute("aria-pressed", String(data === entry));
    const badge = btn.querySelector("b");
    if (badge && entry.result)
      badge.textContent = score(entry.result.rows, tol()) + "/10";
  }
  $("#score").textContent = ready ? score(rows, tol()) : "—";
  const total = ready ? score(rows, tol()) : 0;
  $("#finding").textContent = !ready
    ? "等待计算"
    : total === 10
      ? "十档连续通过"
      : "首个未通过目标为" +
        names[total + 1] +
        (rows[total + 1].gap === null
          ? "，未找到路径"
          : "，相距 " + gapText(rows[total + 1].gap) + " mm");
  $("#levels").replaceChildren(
    ...names.map((name, i) => {
      const r = rows?.[i],
        btn = el("button");
      btn.className = "level" + (i === k ? " active" : "");
      const b = el("b", gapText(r?.gap));
      if (ready && i) b.className = passed(r) ? "good" : "bad";
      btn.append(el("i", i), el("span", name), b);
      btn.onclick = () => {
        if (recording) return;
        stop();
        k = i;
        t = rows ? 1 : 0;
        refresh();
      };
      btn.title =
        r?.error ||
        (!ready
          ? "查看触点"
          : i === 0
            ? "参考位"
            : passed(r)
              ? i > total
                ? "跳档可达"
                : "通过"
              : "未通过");
      return btn;
    }),
  );
  $("#target").textContent = "第 " + k + " 档 · " + names[k];
  $("#link").textContent = model.replay
    ? "3D 示意图 · 末态间隙 " + gapText(row().gap) + " mm"
    : model.points[val("#point") === "thumb" ? "thumb" : k].link;
  $("#report").disabled = !ready;
  for (const id of ["#play", "#time", "#record", "#export"])
    $(id).disabled = !row()?.end;
  if ($("#sequence").checked && rows?.some((r) => r.end))
    $("#play").disabled = $("#record").disabled = false;
  $("#legend").textContent = picking
    ? "请点击指定连杆表面"
    : row()?.error || "拖动旋转　滚轮缩放";
  paint();
}
function paint() {
  const q = pose(model, row(), t);
  view.update(q, k, row(), t);
  $("#time").value = Math.round(t * 1000);
  $("#seconds").textContent = (t * 3).toFixed(2) + " / 3 s";
  const degree = val("#unit") === "deg",
    format = (x) =>
      degree ? ((x * 180) / Math.PI).toFixed(1) + "°" : x.toFixed(3);
  [...$("#angles").children].forEach((box, i) => {
    const j = model.joints[i];
    box.querySelector("b").textContent = format(q[i]);
    box.querySelector("small").textContent =
      format(j.lower) +
      " 至 " +
      format(j.upper) +
      (j.mimic ? " · 跟随 " + j.mimic[0] : "");
    box.querySelector("i").style.width =
      (100 * (q[i] - j.lower)) / (j.upper - j.lower || 1) + "%";
  });
}
function mark(link, id, xyz) {
  if (!picking || recording) return;
  const key = val("#point") === "thumb" ? "thumb" : k;
  if (
    key === "thumb"
      ? id !== 0
      : id !== Math.max(1, Math.min(4, k - 2)) && !(k >= 9 && id === -1)
  )
    return status("请点击对应的手指或掌面。", true);
  model.points[key] = { link, xyz };
  picking = false;
  $("#pick").textContent = "重标触点";
  data.result = rows = null;
  t = 0;
  refresh();
  status("标记已更新，请重新评分。");
}
function stop() {
  playing = false;
  cancelAnimationFrame(raf);
  $("#play").textContent = "播放";
  if (recording) {
    recording.stop();
    recording = null;
    lock(false);
    $("#record").textContent = "录制视频";
  }
}
function play() {
  if (playing) {
    stop();
    return;
  }
  const all = $("#sequence").checked;
  const queue = all ? rows.filter((r) => r.end).map((r) => r.k) : [k];
  if (!queue.length) return;
  playing = true;
  $("#play").textContent = "暂停";
  let n = 0,
    from = all || t >= 1 ? 0 : t,
    started = performance.now(),
    back = false;
  if (all) {
    k = queue[0];
    t = 0;
    refresh();
  }
  function step(now) {
    if (!playing) return;
    const u =
      from + (Math.max(0, now - started) * Number(val("#speed"))) / 3000;
    t = back ? 1 - Math.min(u, 1) : Math.min(u, 1);
    paint();
    if (recording) compose();
    if (u >= 1) {
      if (!all) {
        stop();
        return;
      }
      if (back) {
        if (++n >= queue.length) {
          stop();
          return;
        }
        k = queue[n];
        refresh();
      }
      back = !back;
      from = 0;
      started = now;
    }
    raf = requestAnimationFrame(step);
  }
  raf = requestAnimationFrame(step);
}
const film = el("canvas");
film.width = 960;
film.height = 720;
function compose() {
  const ctx = film.getContext("2d"),
    c = $("canvas"),
    scale = Math.min(960 / c.width, 615 / c.height);
  ctx.fillStyle = "#f0f3f6";
  ctx.fillRect(0, 0, 960, 720);
  ctx.drawImage(
    c,
    (960 - scale * c.width) / 2,
    50,
    scale * c.width,
    scale * c.height,
  );
  ctx.fillStyle = "#15191f";
  ctx.font = "600 24px Geist, sans-serif";
  ctx.fillText(
    data.name +
      (model.replay ? " · 3D 示意" : "") +
      "   /   Kapandji " +
      score(rows, tol()) +
      " / 10",
    32,
    40,
    885,
  );
  ctx.font = "22px Geist, sans-serif";
  ctx.fillText(
    $("#target").textContent +
      "     末态间隙 " +
      gapText(row().gap) +
      " mm     容差 " +
      tol() +
      " mm",
    32,
    686,
  );
  ctx.fillStyle = "#1d5fbf";
  ctx.fillRect(0, 713, 960 * t, 7);
}
function capture() {
  if (recording) {
    stop();
    return;
  }
  stop();
  if (!window.MediaRecorder || !film.captureStream)
    throw Error("当前浏览器不支持录制，请使用桌面 Chrome");
  const stream = film.captureStream(30),
    chunks = [];
  const mimeType = ["video/webm;codecs=vp9", "video/webm", "video/mp4"].find(
    (s) => MediaRecorder.isTypeSupported(s),
  );
  const rec = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 4000000,
  });
  rec.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data);
  };
  rec.onstop = () => {
    stream.getTracks().forEach((tr) => tr.stop());
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    videoUrl = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType }));
    $("#save").href = $("video").src = videoUrl;
    $("#save").download =
      "kapandji-" +
      val("#hands") +
      (rec.mimeType.includes("mp4") ? ".mp4" : ".webm");
    $("#video").showModal();
  };
  rec.start();
  recording = rec;
  lock(true);
  $("#record").disabled = false;
  $("#record").textContent = "停止录制";
  t = 0;
  play();
}
function lock(flag) {
  for (const node of document.querySelectorAll(
    "header button,main button, main input,main select",
  ))
    node.disabled = flag;
  if (!flag && model) refresh();
}
$("#video").onclose = () => $("video").pause();
$("#play").onclick = play;
$("#record").onclick = act(capture);
$("#time").oninput = () => {
  stop();
  t = Number(val("#time")) / 1000;
  paint();
};
$("#reset").onclick = view.reset;
$("#near").onclick = view.near;
$("#unit").onchange = paint;
$("#tol").onchange = refresh;
$("#sequence").onchange = () => {
  stop();
  refresh();
};
async function choose(i) {
  stop();
  if (!hands[i].model) {
    lock(true);
    status("正在载入模型…");
    try {
      const item = await readHand(hands[i]);
      if (item.error) throw Error(item.error);
      hands[i] = item;
    } catch (err) {
      $("#hands").value = data ? hands.indexOf(data) : 2;
      throw err;
    } finally {
      lock(false);
    }
  }
  select(hands[i]);
}
$("#hands").onchange = act(() => choose(Number(val("#hands"))));
for (const btn of document.querySelectorAll("[data-preset]"))
  btn.onclick = act(() => choose(Number(btn.dataset.preset)));
$("#point").onchange = refresh;
$("#pick").onclick = () => {
  stop();
  picking = !picking;
  t = 0;
  $("#pick").textContent = picking ? "取消标记" : "重标触点";
  refresh();
};
$("#report").onclick = () =>
  download(
    JSON.stringify(
      {
        model: data.name,
        sha: model.sha,
        config: data.cfg,
        mode: data.mode || "standard",
        solver: model.replay || !window.kapandjiBrowser ? "python" : "browser",
        precomputed: !!model.replay,
        points: model.points,
        joints: model.joints,
        home: model.home,
        tolerance_mm: tol(),
        score: score(rows, tol()),
        rows,
      },
      null,
      2,
    ),
    "kapandji-report.json",
  );
$("#help").onclick = () => $("#guide").showModal();
$("#load").onclick = () => {
  stop();
  $("#map").hidden = true;
  $("#imports .error").textContent = "";
  $("#imports").showModal();
};
$("#choose").onclick = () => $("#files").click();
$("#dir").onclick = () => $("#folder").click();
for (const id of ["#files", "#folder"])
  $(id).onchange = act(async (e) => {
    const files = [...e.target.files];
    e.target.value = "";
    if (files.length) await upload(files);
  });
$("#drop").ondragover = (e) => e.preventDefault();
$("#drop").ondrop = act(async (e) => {
  e.preventDefault();
  await upload([...e.dataTransfer.files]);
});
async function upload(files) {
  const form = new FormData();
  for (const f of files)
    if (/\.(urdf|obj|stl|glb|zip)$/i.test(f.name))
      form.append("files", f, f.webkitRelativePath || f.name);
  $("#map").hidden = true;
  $("#imports .error").textContent = "读取中…";
  uploads = await post("/import", form);
  $("#entry").replaceChildren(...uploads.files.map((s) => new Option(s, s)));
  await inspect();
}
async function inspect() {
  $("#map").hidden = false;
  $("#fields").replaceChildren();
  $("#show").disabled = true;
  desc = await post("/inspect", { id: uploads.id, file: val("#entry") });
  populate(desc);
}
function populate(info) {
  $("#imports .error").textContent = "";
  $("#show").disabled = false;
  $("#map").hidden = false;
  $("#fields").replaceChildren(
    ...fields.map((s, i) => {
      const lab = el("label", s),
        select = el("select");
      select.add(new Option("请选择", ""));
      for (const n of i === 0 ? info.links : info.visible)
        select.add(new Option(n, n));
      select.value = i === 0 ? info.root : info.tips[i - 1];
      lab.append(select);
      return lab;
    }),
  );
}
$("#mapping").onclick = () => {
  stop();
  uploads = { id: data.cfg.id };
  desc = data.description;
  $("#entry").replaceChildren(new Option(data.cfg.file, data.cfg.file));
  populate({ ...desc, ...data.cfg });
  $("#imports").showModal();
};
$("#entry").onchange = act(inspect);
$("#show").onclick = act(async () => {
  const [root, ...tips] = [...document.querySelectorAll("#fields select")].map(
    (o) => o.value,
  );
  const cfg = { id: uploads.id, file: val("#entry"), root, tips };
  $("#imports .error").textContent = "正在解析网格…";
  $("#show").disabled = true;
  try {
    const model = await post("/preview", cfg);
    load({ cfg, model, description: desc });
    $("#imports").close();
  } finally {
    $("#show").disabled = false;
  }
});
$("#start").onclick = act(async () => {
  stop();
  picking = false;
  $("#pick").textContent = "重标触点";
  lock(true);
  const progress = $("#progress");
  progress.hidden = false;
  progress.value = 0;
  status("正在求解 11 个目标…");
  try {
    const response = await post(
      "/solve",
      { ...data.cfg, mode: val("#mode"), points: model.points },
      true,
    );
    const reader = response.body
      .pipeThrough(new TextDecoderStream())
      .getReader();
    let buffer = "",
      result;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += value;
      const lines = buffer.split("\n");
      buffer = lines.pop();
      for (const line of lines) {
        const msg = JSON.parse(line);
        if (msg.error) throw Error(msg.error);
        if (msg.rows) result = msg;
        if (msg.completed) {
          progress.value = msg.completed;
          status("已计算 " + msg.completed + " / 11 档");
        }
      }
    }
    if (!result) throw Error("计算中断，请检查模型");
    data.result = result;
    rows = result.rows;
    data.mode = val("#mode");
    t = 1;
    k = Math.max(1, score(rows, tol()));
    status("评分完成，点击任一档位可查看对应姿态。");
  } finally {
    progress.hidden = true;
    lock(false);
  }
});
function build() {
  const cycle = val("#scope") === "all",
    free = val("#subset") === "free";
  const channels = free
    ? [...$("#offsets").children].map((l, i) => ({
        order: l.children[1].valueAsNumber,
        sign: Number(l.children[2].value),
        offset: l.children[3].valueAsNumber,
        index: model.joints.indexOf(keys()[i]),
      }))
    : model.joints.map((j, i) => ({
        index: i,
        order: i + 1,
        sign: 1,
        offset: 0,
      }));
  const selected = cycle ? rows.filter((r) => r.k > 0 && passed(r)) : [row()];
  const d = trajectory(model, selected, {
    cycle,
    channels,
    unit: val("#units"),
    hz: $("#hz").valueAsNumber,
    duration: $("#duration").valueAsNumber,
  });
  d.tolerance_mm = tol();
  d.levels = selected.map((r) => ({
    k: r.k,
    gap_mm: r.gap,
    passed: passed(r),
  }));
  return d;
}
function estimate() {
  $("#calib").hidden = val("#subset") !== "free";
  $("#download .error").textContent = "";
  try {
    const d = build();
    $("#estimate").textContent =
      d.samples.length +
      " 帧 · 计入速度上限后单程 " +
      d.one_way_s.toFixed(3) +
      " s" +
      (d.missing_velocity.length
        ? " · 未知速度上限 " + d.missing_velocity.join(", ")
        : "") +
      (d.levels.some((a) => !a.passed) ? " · 包含未通过的接近姿态" : "");
  } catch (e) {
    $("#estimate").textContent = "";
    $("#download .error").textContent = e.message;
  }
}
$("#download").onchange = estimate;
$("#export").onclick = () => {
  stop();
  $("#units").value = "rad";
  estimate();
  $("#download").showModal();
};
for (const ext of ["csv", "json"])
  $("#" + ext).onclick = act(() => {
    const d = build();
    download(
      ext === "csv" ? toCSV(d) : JSON.stringify(d),
      data.name +
        "-" +
        (d.round_trip ? "sequence" : "level" + k) +
        "-" +
        val("#subset") +
        "-" +
        d.unit +
        "." +
        ext,
      ext === "csv" ? "text/csv" : "application/json",
    );
  });
function register(item, label) {
  $("#hands").add(new Option(label, hands.length));
  hands.push(item);
}
async function readHand(entry) {
  if (entry.demo && window.kapandjiBrowser) {
    const item = await window.kapandjiBrowser.demo();
    item.name = entry.name;
    return item;
  }
  const path = entry.preset
    ? (window.kapandjiBrowser ? "./" : "/static/") +
      "reviews/" +
      entry.name +
      ".json"
    : entry.demo
      ? "/demo"
      : "/library/" + entry.id;
  const res = await fetch(path);
  if (!res.ok) throw Error("未能加载 " + entry.name + "，请重试。");
  const item = await res.json();
  item.name = entry.name;
  return item;
}
async function init() {
  register({ name: "Shadow", preset: true }, "Shadow · 测评");
  register({ name: "L20", preset: true }, "L20 · 测评");
  register({ name: "Open Five", demo: true }, "Open Five · 示例");
  const preferred = location.hash.toLowerCase() === "#l20" ? 1 : 0;
  const other = 1 - preferred;
  const preload = readHand(hands[other]).catch(() => null);
  try {
    await choose(preferred);
  } catch {
    await choose(2);
  }
  if (!window.kapandjiBrowser) {
    fetch("/library")
      .then((r) => r.json())
      .then((list) => {
        list.forEach((saved) => register(saved, saved.name + " · 本机"));
      })
      .catch(() => {});
  }
  const second = await preload;
  if (second && !hands[other].model) {
    hands[other] = second;
    if (model.replay) refresh();
  }
}
window.addEventListener(
  "hashchange",
  act(() => {
    if (!$("#hands").disabled && /^#(shadow|l20)$/i.test(location.hash))
      return choose(location.hash.toLowerCase() === "#l20" ? 1 : 0);
  }),
);
init().catch((e) => {
  fail(e);
  lock(false);
});
