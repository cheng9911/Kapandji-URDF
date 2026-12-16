// Both the viewport and the sampled controller reference use this interpolation.
export function pose(model, row, t) {
  if (!row?.end) return model.home.slice();
  const u = Math.min(1, Math.max(0, t));
  const x = u < 0.5 ? u * 2 : u * 2 - 1;
  const w = x * x * (3 - 2 * x);
  const a = u < 0.5 ? model.home : row.via,
    b = u < 0.5 ? row.via : row.end;
  return a.map((v, i) => v + w * (b[i] - v));
}

export function score(rows, tolerance) {
  const missed = rows.slice(1).find((r) => r.gap === null || r.gap > tolerance);
  return missed ? missed.k - 1 : 10;
}

export function trajectory(model, rows, settings) {
  const { hz, duration, unit, channels, cycle } = settings;
  if (
    !Number.isInteger(hz) ||
    hz < 1 ||
    hz > 500 ||
    !Number.isFinite(duration) ||
    duration < 0.5 ||
    duration > 60
  )
    throw Error("采样率需为 1–500 的整数，单程时长需在 0.5–60 秒之间");
  if (!rows.length || rows.some((r) => !r?.end))
    throw Error("所选范围没有可用轨迹");
  if (
    channels.length === 0 ||
    new Set(channels.map((c) => c.order)).size !== channels.length ||
    channels.some(
      (c) =>
        !Number.isInteger(c.order) ||
        c.order < 1 ||
        c.order > channels.length ||
        !Number.isFinite(c.offset) ||
        ![-1, 1].includes(c.sign),
    )
  )
    throw Error("请检查顺序、方向和偏移，通道序号必须连续且不重复");
  const sorted = channels.slice().sort((a, b) => a.order - b.order);
  const ratio = unit === "rad" ? 1 : 180 / Math.PI;
  let minimum = duration;
  const unknown = [];
  for (const row of rows)
    model.joints.forEach((j, i) => {
      const span = Math.max(
        Math.abs(row.via[i] - model.home[i]),
        Math.abs(row.end[i] - row.via[i]),
      );
      if (j.velocity > 0) minimum = Math.max(minimum, (3 * span) / j.velocity);
      else if (span > 1e-8 && !unknown.includes(j.name)) unknown.push(j.name);
    });
  // Make the mid-point a sample. Smoothstep peak slope is 1.5 per segment.
  const n = 2 * Math.ceil((minimum * hz) / 2);
  const count = n * (cycle ? 2 : 1) * rows.length + 1;
  if (!Number.isFinite(count) || count > 150000)
    throw Error("导出超过 15 万帧，请降低采样率并检查 URDF 速度限制");
  const samples = [];
  for (const r of rows) {
    for (let j = samples.length ? 1 : 0; j <= n * (cycle ? 2 : 1); j++) {
      const q = pose(model, r, 1 - Math.abs(1 - j / n));
      if (
        q.some(
          (x, i) =>
            !Number.isFinite(x) ||
            x < model.joints[i].lower - 1e-7 ||
            x > model.joints[i].upper + 1e-7,
        )
      )
        throw Error("关节超出 URDF 限位");
      const commands = sorted.map(
        (c) => (c.sign * q[c.index] + (c.offset * Math.PI) / 180) * ratio,
      );
      samples.push([samples.length / hz, r.k, ...commands]);
    }
  }
  return {
    schema: "kapandji.joints.v1",
    urdf_sha256: model.sha,
    unit,
    sample_rate_hz: hz,
    one_way_s: n / hz,
    round_trip: cycle,
    missing_velocity: unknown,
    columns: [
      "time_s",
      "level",
      ...sorted.map((c) => model.joints[c.index].name),
    ],
    channels: sorted.map((c) => ({
      joint: model.joints[c.index].name,
      order: c.order,
      direction: c.sign,
      offset_deg: c.offset,
    })),
    samples,
  };
}
export function toCSV(data) {
  const quoted = (s) => '"' + s.replace(/"/g, '""') + '"';
  return (
    data.columns
      .map((s, i) => quoted(i < 2 ? s : s + "_" + data.unit))
      .join(",") +
    "\n" +
    data.samples
      .map((row) => row.map((x) => Number(x.toFixed(9))).join(","))
      .join("\n") +
    "\n"
  );
}
