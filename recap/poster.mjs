export async function download(r, name) {
  const canvas = document.createElement("canvas");
  canvas.width = 1500;
  canvas.height = 840;
  const ctx = canvas.getContext("2d");
  const art = new Image();
  art.src = "recap/holds.webp";
  await Promise.all([
    art.decode(),
    document.fonts.load("150px Anton"),
    document.fonts.load("90px Yellowtail"),
    document.fonts.ready,
  ]);
  ctx.fillStyle = "#161716";
  ctx.fillRect(0, 0, 1500, 840);
  ctx.drawImage(art, 0, 0, 1500, 500);
  const ink = "#f6f1e6",
    gold = "#dec49a",
    mint = "#aac2a4";
  function write(text, x, y, font, color = ink) {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.fillText(text, x, y);
  }
  write(
    name
      ? `CHALKTOPUS   /   ${name.toUpperCase()}   /   BOULDERING`
      : "CHALKTOPUS   /   YOUR YEAR IN BOULDERING",
    65,
    90,
    "800 22px DM",
    gold,
  );
  write(r.year, 60, 295, "195px Anton");
  ctx.save();
  ctx.translate(260, 363);
  ctx.rotate(-0.16);
  write("Wrapped", 0, 0, "104px Yellowtail", gold);
  ctx.restore();
  const stats = [
    [r.sessions, "Sessions"],
    [r.sends, "Sends"],
    [r.hard, `${r.threshold}+ sends`],
    [r.top, "Top grade"],
  ];
  stats.forEach(([v, label], i) => {
    write(v, 65 + i * 360, 605, "800 70px DM");
    write(label, 65 + i * 360, 650, "600 30px DM", gold);
  });
  write("MONTHLY SENDS", 65, 764, "700 24px DM", mint);
  const max = Math.max(1, ...r.monthly.map((m) => m.sends));
  r.monthly.forEach(({ sends }, i) => {
    write("JFMAMJJASOND"[i], 355 + i * 92, 819, "600 23px DM", ink);
    ctx.fillStyle = mint;
    ctx.fillRect(335 + i * 92, 785, 70, (-92 * sends) / max);
  });
  const link = document.createElement("a");
  link.href = canvas.toDataURL();
  link.download = `Chalktopus-${name ? name + "-" : ""}${r.year}.png`;
  link.click();
}
