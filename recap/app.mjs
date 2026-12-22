import {
  months,
  metrics,
  groupYears,
  summarize as summarizeLog,
  overlap,
} from "./stats.mjs";
import { drawCharts, calendar } from "./charts.mjs";
import { download } from "./poster.mjs";

const paths = {
  calendar:
    "M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18M7 14h1m3 0h1m3 0h1M7 17h1m3 0h1",
  holds:
    "M3 14q-2-2 0-4l4-5q3-3 4 1l1 4q1 3-2 4t-7 0ZM8 9h.1M17 4q5-2 5 3t-4 2q-4-3-1-5ZM10 20q-1-2 2-3l6-4q3-1 3 3l-1 3q-1 2-3 2h-5Z",
  compare: "M3 20h18M5 16v-4m6 4V5m6 11V9",
  down: "m6 9 6 6 6-6",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4",
  bolt: "m14 2-11 12h8l-1 8 11-12h-8z",
  trophy:
    "M6 3h12v6a6 6 0 0 1-12 0ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7M12 15v5m-4 1h8",
  up: "M5 19 19 5M6 5h13v13",
  drop: "m5 5 14 14M6 19h13V6",
  trend: "m2 17 7-7 4 4 9-9m-7 0h7v7",
};
const icon = (name) =>
  `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
const $ = (selector) => document.querySelector(selector);
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
const escapeText = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const dateLabel = (md) =>
  months[Number(md.slice(0, 2)) - 1] + " " + Number(md.slice(3));
const rangeLabel = (rows) =>
  [rows[0], rows.at(-1)].map((r) => dateLabel(r.Dates.slice(5))).join(" – ");
const alexis = new URLSearchParams(location.search).get("climber") === "alexis";
const feed = alexis
  ? "alexis/sessions.json"
  : "static_cleaner/extended_exponential.json";
const threshold = alexis ? "V1" : "V3";
const summarize = (rows, start, end) =>
  summarizeLog(rows, start, end, threshold.toLowerCase());
$(alexis ? "#alexis" : "#main-log").setAttribute("aria-current", "page");
if (alexis) document.title = "Chalktopus • Alexis’s year in bouldering";

const colors = ["#dec49a", "#aac2a4", "#d4a48b", "#a6b8c6"];
const keys = ["sessions", "sends", "hard", "top"];
const symbols = ["calendar", "holds", "bolt", "trophy"];
const countLabel = (n, noun) => n + " " + noun + (n === 1 ? "" : "s");
let years,
  ids,
  reports,
  metric = "sends";

function hero(r, other, range) {
  const title = other
    ? `${r.year} <em>vs</em> ${other.year}`
    : `${r.year} <span class="script">Wrapped<svg viewBox="0 0 280 24" aria-hidden="true"><path d="M0 15Q130 -12 279 15Q150 2 14 22L23 17Z"/></svg></span>`;
  return `<div class="hero"><div class="wrap">
    <p class="eyebrow">${other ? (alexis ? "Alexis · Compare years" : "Compare years") : alexis ? "Alexis’s year in bouldering" : "Your year in bouldering"}</p>
    <h1>${title}</h1>
    <p class="range">${icon("calendar")} ${other ? (range ? range.map(dateLabel).join(" – ") + " · Both years" : "All logged sessions") : rangeLabel(years[r.year]) + ", " + r.year}</p>
  </div></div>`;
}

function change(r, prev, key, comparing) {
  if (key === "top") {
    if (comparing) return `${prev.top} in ${prev.year}`;
    return r.topCount
      ? countLabel(r.topCount, "send") + " at " + r.top
      : "No sends";
  }
  if (!prev) return "First year logged";
  const delta = r[key] - prev[key];
  const pct = Math.round((Math.abs(delta) * 100) / prev[key]);
  const unit = prev[key] ? (pct || "&lt;1") + "%" : "+" + delta;
  const diff = delta
    ? `<strong class="${delta > 0 ? "up" : "down"}">${icon(delta > 0 ? "up" : "drop")}${unit}</strong>`
    : "Even";
  return `${diff} vs ${comparing ? prev[key] + " in " : ""}${prev.year}`;
}

function stats(r, prev, controls) {
  return `<section class="panel stats">${controls}<div class="stat-row">
    ${keys
      .map(
        (key, i) => `<div class="stat">
      <div class="label" style="--accent:${colors[i]}">${icon(symbols[i])}${key === "hard" ? threshold + "+ sends" : metrics[key]}</div>
      <div class="value">${r[key]}</div>
      <div class="change">${change(r, prev, key, !!controls)}</div></div>`,
      )
      .join("")}</div>${controls ? progress(r, prev) : ""}</section>`;
}

function charts(r, other) {
  const best = Math.max(...r.counts);
  const bestGrade = r.counts.indexOf(best);
  const grade = bestGrade === 0 ? "VB" : "V" + (bestGrade - 1);
  const legend = other
    ? `<div class="legend" style="margin-bottom:10px"><i style="background:var(--gold)"></i>${r.year}<i style="background:var(--mint)"></i>${other.year}</div>`
    : "";
  return `<div class="pair">
    <section class="panel">
      ${legend}
      <div class="row"><h2>Monthly activity</h2>
        <div class="tabs">${["sends", "sessions"].map((m) => `<button data-metric="${m}" aria-pressed="${metric === m}">${m === "sends" ? "Sends" : "Sessions"}</button>`).join("")}</div>
      </div>
      <div class="chart" id="months"></div>
      <div class="note" id="peak"></div>
    </section>
    <section class="panel">
      ${legend}<div class="row chart-heading"><h2>Sends by grade</h2></div>
      <div class="chart" id="grades"></div>
      <div class="note">${icon("holds")}${best ? `<b>${grade}</b> was your most climbed grade · <b>${countLabel(best, "send")}</b>` : "No sends in this period"}</div>
    </section></div>`;
}

function updateCharts() {
  drawCharts(reports, metric);
  const r = reports[0];
  const counts = r.monthly.map((m) => m[metric]);
  const peak = Math.max(...counts);
  const best = months.filter((m, i) => counts[i] === peak).join(", ");
  $("#peak").innerHTML =
    icon("trend") +
    (peak
      ? `Peak ${reports.length > 1 ? r.year + " " : ""}month${best.includes(",") ? "s" : ""} · <b>${best}</b> with <b>${countLabel(peak, metric.slice(0, -1))}</b>`
      : "No activity in this period");
}

function highlights(r) {
  const [day, n] = r.bestDay;
  const weeks = new Set(
    [...r.days.keys()].map((date) => {
      const d = new Date(date);
      return d.getTime() / 86400000 - ((d.getUTCDay() + 6) % 7);
    }),
  );
  let longest = 0,
    streak = 0;
  for (const week of weeks) {
    streak = weeks.has(week - 7) ? streak + 1 : 1;
    longest = Math.max(longest, streak);
  }
  const badges = [
    [
      "trophy",
      dateLabel(day.slice(5)) + " · " + countLabel(n, "send"),
      "Most sends in a day",
    ],
    ["bolt", r.average + " sends per session", "Average session volume"],
    [
      "calendar",
      countLabel(longest, "week") + " in a row",
      "Longest streak with at least one session a week",
    ],
  ];
  return `<div class="pair"><section class="panel"><h2>Personal highlights</h2>
     ${badges.map(([symbol, value, desc], i) => `<div class="badge" style="--accent:${colors[i]}">${icon(symbol)}<div><b>${value}</b><small>${desc}</small></div></div>`).join("")}
    </section><section class="panel"><div class="row"><h2>Gym visits</h2><small>Sessions</small></div>
    ${r.gyms
      .map(
        ([
          name,
          total,
        ]) => `<div class="gym"><div class="row"><span>${escapeText(
          name
            .toLowerCase()
            .replace(/\b\w/g, (c) => c.toUpperCase())
            .replace(/, (Md|Va|Wa)\b/g, (c) => c.toUpperCase()),
        )}</span><b>${total}</b></div>
      <div class="track"><i style="width:${(100 * total) / r.sessions}%"></i></div></div>`,
      )
      .join("")}</section></div>`;
}

function options(selected, exclude) {
  return ids
    .filter((y) => y !== exclude)
    .map((y) => `<option ${y === selected ? "selected" : ""}>${y}</option>`)
    .join("");
}

function compareControls(year, base, dates, matched) {
  return `<div class="match">
    <label>Compare with <span class="picker">${icon("calendar")}<select id="base">${options(base, year)}</select><span>${icon("down")}</span></span></label>
    <label><input id="match" type="checkbox" ${dates ? "" : "disabled"} ${matched ? "checked" : ""}>Match dates</label>
    <small>${dates ? "Shared window · " + dates.map(dateLabel).join(" – ") : "No overlapping dates"}</small>
  </div>`;
}

function progress(r, other) {
  if (!r.sends || !other.sends) return "";
  const share = (year) => ((year.hard * 100) / year.sends).toFixed(1);
  return `<p class="mix">${threshold} and harder made up <b>${share(r)}%</b> of your sends in ${r.year}, compared with <b>${share(other)}%</b> in ${other.year}.</p>`;
}

function history(year) {
  return `<section class="panel"><div class="row"><h2>Year by year</h2><small>All logged sessions</small></div>
    <div class="table-wrap"><table><thead><tr><th>Year</th><th>First – last session</th><th>Sessions</th><th>Sends</th><th>Sends / session</th><th>${threshold}+ sends</th><th>Top grade</th></tr></thead>
    <tbody>${ids
      .map((id) => {
        const r = summarize(years[id]);
        return `<tr class="${year === id ? "selected" : ""}"><td><a href="#review/${id}">${id}</a></td><td>${rangeLabel(years[id])}</td><td>${r.sessions}</td><td>${r.sends}</td><td>${r.average}</td><td>${r.hard}</td><td>${r.top}</td></tr>`;
      })
      .join("")}</tbody></table></div></section>`;
}

function render() {
  const [mode, selected, baseline, match] = location.hash.slice(1).split("/");
  const year = ids.includes(selected) ? selected : ids[0];
  const prev = ids[ids.indexOf(year) + 1];
  const comparing = mode === "compare" && ids.length > 1;
  const base =
    ids.includes(baseline) && baseline !== year ? baseline : prev || ids[1];
  const dates = comparing && overlap(years[year], years[base]);
  const range = dates && match === "matched" ? dates : null;
  const r = summarize(years[year], ...(range || []));
  const other = comparing ? summarize(years[base], ...(range || [])) : null;
  reports = other ? [r, other] : [r];
  document.body.classList.toggle("comparing", comparing);
  $("#year").innerHTML = options(year);
  $("#review").href = "#review/" + year;
  $("#compare").href = "#compare/" + year + "/" + base;
  $("#compare").hidden = ids.length === 1;
  document.querySelectorAll("nav a").forEach((a) => {
    if (a.id === (comparing ? "compare" : "review"))
      a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  $("#save").title = "Download " + year + " recap image";
  $("#save").disabled = false;
  $("#save").onclick = () =>
    download(summarize(years[year]), alexis ? "Alexis" : "");
  const controls = comparing ? compareControls(year, base, dates, range) : "";
  $("main").innerHTML =
    hero(r, other, range) +
    `<div class="wrap dashboard">
    ${stats(r, other || (prev && summarize(years[prev])), controls)}
    ${charts(r, other)}
    ${comparing ? history(year) : calendar(r) + highlights(r)}
    <footer>Chalktopus · ${rangeLabel(years[year])}, ${year} · ${countLabel(years[year].length, "session")} logged<br>
    Sends count completed climbs only. ${threshold}+ includes all sends at ${threshold} or harder.${alexis ? " VB is V Intro in Alexis’s log." : ""}</footer></div>`;
  updateCharts();
  $("#year").onchange = (e) => {
    const next = e.target.value;
    location.hash = comparing
      ? `compare/${next}/${next === base ? year : base}/${range ? "matched" : ""}`
      : "review/" + next;
  };
  if (comparing) {
    $("#base").onchange = $("#match").onchange = () => {
      location.hash = `compare/${year}/${$("#base").value}/${$("#match").checked ? "matched" : ""}`;
    };
  }
  if (!comparing) window.scrollTo(0, 0);
}

$("main").addEventListener("click", (e) => {
  if (!e.target.dataset.metric) return;
  metric = e.target.dataset.metric;
  document
    .querySelectorAll("[data-metric]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", b.dataset.metric === metric),
    );
  updateCharts();
});

const tooltip = $("[role=tooltip]");
function showTip(e) {
  const target = e.target.closest("[data-tip]");
  tooltip.hidden = !target;
  if (!target) return;
  tooltip.textContent = target.dataset.tip;
  const box = target.getBoundingClientRect();
  const x = e.clientX ?? box.x + box.width / 2;
  const y = e.clientY ?? box.y;
  tooltip.style.left =
    Math.max(
      6,
      Math.min(
        innerWidth - tooltip.offsetWidth - 6,
        x - tooltip.offsetWidth / 2,
      ),
    ) + "px";
  tooltip.style.top =
    (y < tooltip.offsetHeight + 16 ? y + 14 : y - tooltip.offsetHeight - 12) +
    "px";
}
for (const event of ["pointermove", "pointerdown", "focusin"])
  document.addEventListener(event, showTip);
for (const event of ["scroll", "focusout", "pointerleave"])
  document.addEventListener(event, () => (tooltip.hidden = true));
try {
  const response = await fetch(feed);
  if (!response.ok) throw Error("Climbing export unavailable");
  years = groupYears((await response.json()).sessions);
  ids = Object.keys(years).sort().reverse();
  if (!ids.length) throw Error("No dated sessions");
  render();
  window.addEventListener("hashchange", render);
  new ResizeObserver(updateCharts).observe($("main"));
} catch (error) {
  console.error(error);
  $("main").innerHTML =
    '<p class="wrap">Unable to load your climbing log. Check the static export and <a href="">try again</a>.</p>';
}
