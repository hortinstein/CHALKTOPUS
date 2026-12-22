import { months, grades, metrics } from "./stats.mjs";

const gold = "#dec49a",
  teal = "#aac2a4";
const palette = [
  "#879ca8",
  "#9bafaa",
  "#b4bd98",
  "#e2cda6",
  "#cca786",
  "#b48e80",
  "#aba0ad",
  "#9a978e",
];
const heat = ["#363834", "#475446", "#71846e", "#9faf91", "#d1daba"];

function scale(max) {
  const step = [
    1, 2, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200, 250, 500,
  ].find((v) => v * 4 >= max);
  return step || Math.ceil(max / 400) * 100;
}

function plot(el, labels, series, bars, unit) {
  const w = el.clientWidth,
    h = el.clientHeight;
  if (w < 100) return;
  const left = 33,
    bottom = h - 25;
  const available = w - left - 10;
  const step = scale(Math.max(...series.flatMap((s) => s.values)));
  const y = (value) => bottom - ((bottom - 12) * value) / (step * 4);
  const slot = available / Math.max(1, labels.length - (bars ? 0 : 1));
  const x = (i) => left + (i + (bars || labels.length === 1 ? 0.5 : 0)) * slot;
  const tick = (x, y, text, anchor = "middle") =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`;
  let svg = "";
  for (let i = 0; i <= 4; i++) {
    const pos = y(i * step);
    svg +=
      tick(left - 12, pos + 4, i * step, "end") +
      `<path d="M${left} ${pos} H${w - 8}" stroke="#42433f" stroke-dasharray="${i ? "4 5" : "none"}"/>`;
  }
  if (!bars) {
    svg += `<defs><linearGradient id="fill" x2="0" y2="1">
      <stop stop-color="${gold}" stop-opacity=".35"/><stop offset="1" stop-color="${gold}" stop-opacity=".015"/>
    </linearGradient></defs>`;
    series.forEach(({ values }, j) => {
      // Horizontal tangents round the corners without overshooting the data points.
      let path = "M" + x(0) + " " + y(values[0]);
      for (let i = 1; i < values.length; i++) {
        const control = (x(i) + x(i - 1)) / 2;
        path += ` C${control} ${y(values[i - 1])} ${control} ${y(values[i])} ${x(i)} ${y(values[i])}`;
      }
      if (!j)
        svg += `<path d="${path} V${bottom} H${left} Z" fill="url(#fill)"/>`;
      svg += `<path d="${path}" fill="none" stroke="${j ? teal : gold}" stroke-width="3"/>`;
    });
  }
  labels.forEach((label, i) => {
    const cx = x(i);
    const tip =
      label +
      series.map((s) => `&#10;${s.year} · ${s.values[i]} ${unit}`).join("");
    const start = Math.max(0, cx - slot / 2);
    svg += `<g class="point" tabindex="0" role="img" aria-label="${tip}" data-tip="${tip}">
      <rect x="${start}" width="${Math.min(w, cx + slot / 2) - start}" height="${h}" fill="transparent"/>`;
    svg += tick(cx, h - 2, !bars && slot < 27 ? label[0] : label);
    series.forEach(({ values }, j) => {
      const v = values[i],
        top = y(v);
      if (bars) {
        const bw = Math.min(46, slot * 0.67) / series.length;
        const bx = cx + (j - series.length / 2) * bw;
        const color = series.length === 1 ? palette[i] : j ? teal : gold;
        svg += `<rect x="${bx + 1}" y="${top}" width="${bw - 2}" height="${bottom - top}" rx="${Math.min(6, bw / 4)}" fill="${color}" data-bar=""/>`;
        if (series.length === 1 || bw > 24)
          svg += `<g style="fill:white;font-weight:700;color:#f6f5ed">${tick(bx + bw / 2, top - 8, v)}</g>`;
      } else {
        svg += `<circle cx="${cx}" cy="${top}" r="4.5" fill="${j ? teal : gold}" stroke="#222321" stroke-width="2"/>`;
      }
    });
    svg += "</g>";
  });
  el.innerHTML = "<svg>" + svg + "</svg>";
}

export function drawCharts(reports, metric) {
  const series = (get) =>
    reports.map((r) => ({ year: r.year, values: get(r) }));
  const [first, last] = reports[0].monthRange;
  plot(
    document.querySelector("#months"),
    months.slice(first, last),
    series((r) => r.monthly.slice(first, last).map((m) => m[metric])),
    false,
    metric === "sends" ? "sends" : metrics[metric].toLowerCase(),
  );
  const length = Math.max(
    1,
    ...reports.map((r) => r.counts.findLastIndex((n) => n > 0) + 1),
  );
  plot(
    document.querySelector("#grades"),
    grades.slice(0, length).map((g) => g.toUpperCase()),
    series((r) => r.counts.slice(0, length)),
    true,
    "sends",
  );
}

export function calendar(report) {
  let i = 0;
  const peak = Math.max(1, ...report.days.values());
  const d = new Date(report.year + "-01-01T00:00:00Z");
  const offset = (d.getUTCDay() + 6) % 7;
  const col = (i) => Math.floor((i + offset) / 7) + 2;
  let cells = ["Mon", "Wed", "Fri"]
    .map(
      (day, i) =>
        `<span class="weekday" style="--row:${2 + i * 2};--col:1">${day}</span><span class="weekday second" style="--row:${10 + i * 2};--col:1">${day}</span>`,
    )
    .join("");
  while (d.getUTCFullYear() === Number(report.year)) {
    const date = d.toISOString().slice(0, 10);
    const half = col(i) > 27 ? "later" : "";
    if (d.getUTCDate() === 1)
      cells += `<span class="${half}" style="--row:1;--col:${col(i)}">${months[d.getUTCMonth()]}</span>`;
    const sends = report.days.get(date);
    const color =
      sends === undefined
        ? heat[0]
        : heat[Math.max(1, Math.ceil((sends / peak) * (heat.length - 1)))];
    const tip =
      date + " · " + (sends === undefined ? "No session" : sends + " sends");
    cells += `<div class="day ${half}" data-tip="${tip}" style="--row:${((i + offset) % 7) + 2};--col:${col(i)};--tint:${color}"></div>`;
    i++;
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return `<section class="panel"><div class="row"><h2>Days on the wall</h2>
    <div class="legend">Less ${heat.map((color) => `<i class="key" style="--tint:${color}"></i>`).join("")} More</div></div>
    <div class="calendar-wrapper"><div class="calendar" style="--weeks:${col(i - 1) - 1}">${cells}</div></div>
    <div class="note"><b>${report.days.size} active days</b> · Color shows daily sends relative to the busiest day that year.</div></section>`;
}
