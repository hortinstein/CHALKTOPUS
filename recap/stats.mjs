export const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(
  " ",
);
export const grades = ["vb", ...Array.from({ length: 7 }, (_, i) => "v" + i)];
export const metrics = {
  sends: "Total sends",
  sessions: "Sessions",
  top: "Top grade",
};

export function groupYears(rows) {
  const years = {};
  for (const row of rows) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(row.Dates)) continue;
    const year = row.Dates.slice(0, 4);
    (years[year] ??= []).push(row);
  }
  for (const entries of Object.values(years)) {
    entries.sort((a, b) => a.Dates.localeCompare(b.Dates));
  }
  return years;
}

export function summarize(
  entries,
  start = "01-01",
  end = "12-31",
  threshold = "v3",
) {
  const minGrade = grades.indexOf(threshold);
  if (minGrade < 0) throw new Error("Unknown progress grade");
  const monthly = months.map(() => ({ sends: 0, sessions: 0, hard: 0 }));
  const counts = grades.map(() => 0);
  const gyms = new Map();
  const days = new Map();
  let sessions = 0,
    sends = 0;
  for (const entry of entries) {
    const date = entry.Dates;
    if (date.slice(5) < start || date.slice(5) > end) continue;
    const gym = String(entry.Location || "UNKNOWN").replace(
      /^MOVMENT, MD$/,
      "MOVEMENT, MD",
    );
    gyms.set(gym, (gyms.get(gym) || 0) + 1);
    const month = monthly[Number(date.slice(5, 7)) - 1];
    sessions++;
    month.sessions++;
    let total = 0;
    grades.forEach((grade, i) => {
      const n = Number(entry[grade + "_completed"]) || 0;
      counts[i] += n;
      total += n;
      if (i >= minGrade) month.hard += n;
    });
    month.sends += total;
    sends += total;
    days.set(date, (days.get(date) || 0) + total);
  }
  const top = counts.findLastIndex((n) => n > 0);
  return {
    monthRange: [Number(start.slice(0, 2)) - 1, Number(end.slice(0, 2))],
    year: entries[0].Dates.slice(0, 4),
    sessions,
    sends,
    monthly,
    counts,
    days,
    threshold: threshold.toUpperCase(),
    hard: monthly.reduce((sum, m) => sum + m.hard, 0),
    top: grades[top]?.toUpperCase() ?? "—",
    topCount: counts[top] ?? 0,
    average: sessions ? (sends / sessions).toFixed(1) : "—",
    gyms: [...gyms].sort((a, b) => b[1] - a[1]),
    bestDay: [...days].sort((a, b) => b[1] - a[1])[0],
  };
}

// Compare the overlapping part of each year's recorded season, inclusive.
export function overlap(a, b) {
  const start = [a[0], b[0]].map((r) => r.Dates.slice(5)).sort()[1];
  const end = [a.at(-1), b.at(-1)].map((r) => r.Dates.slice(5)).sort()[0];
  return start <= end ? [start, end] : null;
}
