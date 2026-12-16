import { replayHand } from "./replay.js";
const T = window.THREE;
const vec = (a) => new T.Vector3(...a);
const decode = (s, Type) =>
  typeof s === "string"
    ? new Type(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer)
    : s;
export function viewport(canvas, pick) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-125, 125, 125, -125, 0.01, 30000);
  const sun = new T.DirectionalLight(0xffffff, 2.1),
    rim = new T.DirectionalLight(0xdce6ff, 1.4);
  scene.add(new T.HemisphereLight(0xf4f7ff, 0xaaaaaa, 1.6), sun, rim);
  let links = new Map(),
    items = [],
    joints = [],
    model,
    markers = [],
    line,
    group,
    replay,
    handCenter,
    diameter;
  let zoom = 1,
    yaw = 0.42,
    pitch = 0.23,
    close = false,
    drag;
  function dispose(o) {
    if (o.geometry) o.geometry.dispose();
    if (o.material) o.material.dispose();
  }
  function open(data) {
    if (group) {
      group.traverse(dispose);
      scene.remove(group);
    }
    links.clear();
    items = [];
    joints = [];
    model = data;
    group = new T.Group();
    scene.add(group);
    replay = model.replay ? replayHand(T, group, model) : null;
    if (replay) replay(3, 0);
    for (const n of model.nodes || []) {
      const o = new T.Group();
      links.set(n.name, o);
      if (n.t) o.position.fromArray(n.t);
      if (n.r) o.quaternion.fromArray(n.r);
      if (n.joint)
        joints.push({
          obj: o,
          index: model.joints.findIndex((j) => j.name === n.joint),
          base: o.quaternion.clone(),
          axis: vec(n.axis),
        });
      const raw = Object.hasOwn(data.links, n.name) ? data.links[n.name] : null;
      if (raw) {
        const g = new T.BufferGeometry();
        g.setAttribute(
          "position",
          new T.BufferAttribute(decode(raw.v, Float32Array), 3),
        );
        g.setIndex(new T.BufferAttribute(decode(raw.i, Uint32Array), 1));
        g.computeVertexNormals();
        const mesh = new T.Mesh(
          g,
          new T.MeshStandardMaterial({
            side: T.DoubleSide,
            metalness: 0.22,
            roughness: 0.62,
          }),
        );
        mesh.name = n.name;
        mesh.userData.id = n.group;
        items.push(mesh);
        o.add(mesh);
      }
      (links.get(n.parent) || group).add(o);
    }
    move(model.home);
    const bounds = new T.Box3().setFromObject(group, true);
    handCenter = bounds.getCenter(new T.Vector3());
    diameter = Math.max(...bounds.getSize(new T.Vector3()).toArray());
    markers = [0, 1].map((i) => {
      const o = new T.Mesh(
        new T.SphereGeometry(diameter * 0.012, 18, 12),
        new T.MeshBasicMaterial({
          color: i ? 0x125ec8 : 0x202b39,
          depthTest: false,
        }),
      );
      group.add(o);
      o.renderOrder = 3;
      return o;
    });
    line = new T.Line(
      new T.BufferGeometry(),
      new T.LineBasicMaterial({ color: 0x205fb4, depthTest: false }),
    );
    line.renderOrder = 2;
    line.frustumCulled = false;
    group.add(line);
    reset();
  }
  function move(q) {
    for (const j of joints)
      j.obj.quaternion
        .copy(j.base)
        .multiply(new T.Quaternion().setFromAxisAngle(j.axis, q[j.index]));
    group.updateMatrixWorld(true);
  }
  function update(q, k, row, t) {
    if (replay) {
      replay(k, t, markers);
      line.geometry.setFromPoints(markers.map((o) => o.position));
      draw();
      return;
    }
    move(q);
    for (const mesh of items)
      mesh.material.color.set(
        mesh.name === model.points[k].link
          ? 0x497fc6
          : mesh.userData.id === 0
            ? 0x546c88
            : 0xb5c1cc,
      );
    [model.points.thumb, model.points[k]].forEach((pt, i) => {
      markers[i].position.copy(
        links.get(pt.link).localToWorld(vec(row?.points?.[i] || pt.xyz)),
      );
    });
    line.geometry.setFromPoints(markers.map((o) => o.position));
    draw();
  }
  function draw() {
    if (!model) return;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    if (
      Math.abs(canvas.width - w * renderer.getPixelRatio()) > 1 ||
      Math.abs(canvas.height - h * renderer.getPixelRatio()) > 1
    )
      renderer.setSize(w, h, false);
    const up = vec(model.up),
      front = vec(model.out),
      right = up.clone().cross(front).normalize();
    const center = close
      ? markers[0].position.clone().lerp(markers[1].position, 0.5)
      : handCenter;
    const half =
      ((close
        ? Math.max(
            diameter * 0.18,
            markers[0].position.distanceTo(markers[1].position) * 0.65,
          )
        : diameter * 0.64) *
        Math.max(1, (h / w) * 0.95)) /
      zoom;
    camera.left = (-half * w) / h;
    camera.right = -camera.left;
    camera.top = half;
    camera.bottom = -half;
    camera.updateProjectionMatrix();
    camera.up.copy(up);
    const dir = front
      .clone()
      .multiplyScalar(Math.cos(yaw) * Math.cos(pitch))
      .addScaledVector(right, Math.sin(yaw) * Math.cos(pitch))
      .addScaledVector(up, Math.sin(pitch));
    camera.position.copy(center).addScaledVector(dir, diameter * 4);
    camera.far = diameter * 12;
    camera.updateProjectionMatrix();
    camera.lookAt(center);
    sun.position.copy(dir).addScaledVector(up, 0.5).addScaledVector(right, 0.7);
    rim.position.copy(dir).negate().addScaledVector(up, 0.6);
    renderer.render(scene, camera);
  }
  function reset() {
    zoom = 1;
    yaw = 0.42;
    pitch = 0.23;
    close = false;
    draw();
  }
  canvas.onpointerdown = (e) => {
    drag = { x: e.clientX, y: e.clientY, moved: false };
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    let x = e.clientX - drag.x,
      y = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(x, y) < 4) return;
    yaw -= x * 0.012;
    pitch = Math.max(-1.48, Math.min(1.48, pitch + y * 0.012));
    drag = { x: e.clientX, y: e.clientY, moved: true };
    draw();
  };
  canvas.onpointerup = (e) => {
    if (drag && !drag.moved) {
      const rect = canvas.getBoundingClientRect(),
        ray = new T.Raycaster();
      ray.setFromCamera(
        {
          x: (2 * (e.clientX - rect.left)) / rect.width - 1,
          y: 1 - (2 * (e.clientY - rect.top)) / rect.height,
        },
        camera,
      );
      const hit = ray.intersectObjects(items)[0];
      if (hit)
        pick(
          hit.object.name,
          hit.object.userData.id,
          hit.object.worldToLocal(hit.point).toArray(),
        );
    }
    drag = null;
  };
  canvas.onpointercancel = () => (drag = null);
  canvas.onwheel = (e) => {
    e.preventDefault();
    zoom = Math.max(0.5, Math.min(5, zoom * Math.exp(-e.deltaY * 0.001)));
    draw();
  };
  new ResizeObserver(draw).observe(canvas);
  return {
    open,
    update,
    reset,
    near: () => {
      close = !close;
      zoom = 1;
      draw();
    },
  };
}
