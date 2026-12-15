// stats.js: game log + dashboard. Games are saved on this device (localStorage).
// Later, the Riot API can fill this log automatically.
var GKEY = "lg-games";
var games = [];
try { games = JSON.parse(localStorage.getItem(GKEY) || "[]"); } catch (e) { games = []; }

function persist() { try { localStorage.setItem(GKEY, JSON.stringify(games)); } catch (e) { console.error("Save failed", e); } }
function avg(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; }
function num(id) { return parseFloat($(id).value); }

function fillChampList() {
  var dl = $("#champList");
  if (!dl.children.length && champs.length) dl.innerHTML = champs.map(function (c) { return '<option value="' + esc(c.name) + '">'; }).join("");
}

function addGame() {
  var g = { champ: $("#gChamp").value.trim(), win: $("#gResult").value === "win", cs: num("#gCs"), min: num("#gMin"), deaths: num("#gDeaths"), vision: num("#gVision"), t: Date.now() };
  var msg = $("#gMsg");
  if (!g.champ) { msg.textContent = "Pick a champion first."; return; }
  if (!(g.min > 0)) { msg.textContent = "Game length in minutes must be more than 0."; return; }
  if ([g.cs, g.deaths, g.vision].some(function (x) { return isNaN(x) || x < 0; })) { msg.textContent = "Fill in CS, deaths and vision score."; return; }
  games.push(g); persist(); msg.textContent = "Saved.";
  ["#gCs", "#gMin", "#gDeaths", "#gVision"].forEach(function (id) { $(id).value = ""; });
  renderStats();
}

// Auto-import from your Cloudflare Worker. Paste your Worker URL here after you deploy it (the URL is not secret).
var WORKER_URL = "https://league-grind.brauliozelaya4.workers.dev";
function dispName(id) { var c = champs.filter(function (x) { return x.id === id; })[0]; return c ? c.name : id; }
async function importGames() {
  var msg = $("#impMsg"), btn = $("#impBtn");
  if (WORKER_URL.indexOf("http") !== 0) { msg.textContent = "Paste your Worker URL into WORKER_URL at the top of stats.js first."; return; }
  if (!champs.length) { msg.textContent = "Champions are still loading. Try again in a few seconds."; return; }
  btn.disabled = true; msg.textContent = "Importing...";
  try {
    var r = await fetch(WORKER_URL + "?count=15");
    var d = await r.json();
    if (!r.ok || d.error) throw new Error(d.error || "Request failed (" + r.status + ")");
    var have = {}; games.forEach(function (g) { if (g.id) have[g.id] = g; });
    var added = 0;
    d.games.forEach(function (g) {
      if (have[g.id]) { for (var key in g) { if (have[g.id][key] == null) have[g.id][key] = g[key]; } return; } // fill in new stats on old games
      g.champ = dispName(g.champ); g.vs = g.vs ? dispName(g.vs) : "";
      games.push(g); added++;
    });
    persist(); renderStats();
    msg.textContent = "Imported " + added + " new game" + (added === 1 ? "" : "s") + ". " + (d.games.length - added) + " were already saved.";
  } catch (e) { console.error("Import failed", e); msg.textContent = "Import failed: " + e.message; }
  btn.disabled = false;
}

function removeGame(t) { games = games.filter(function (g) { return g.t !== t; }); persist(); renderStats(); }

function chartSvg(rows) {
  var h = rows.length * 30 + 6;
  var out = '<svg viewBox="0 0 320 ' + h + '" width="100%" role="img" aria-label="Winrate per champion">';
  rows.forEach(function (r, i) {
    var y = i * 30 + 4, w = Math.round(r.wr * 1.6);
    out += '<text x="0" y="' + (y + 16) + '" fill="currentColor" font-size="12">' + esc(r.name) + '</text>' +
      '<rect x="95" y="' + y + '" width="160" height="20" rx="10" fill="rgba(255,255,255,.12)"/>' +
      '<rect x="95" y="' + y + '" width="' + Math.max(w, 2) + '" height="20" rx="10" fill="' + (r.wr >= 50 ? "#ff4fa3" : "#9d6bff") + '"/>' +
      '<text x="262" y="' + (y + 15) + '" fill="currentColor" font-size="11">' + Math.round(r.wr) + "% (" + r.n + ")</text>";
  });
  return out + "</svg>";
}

function renderStats() {
  fillChampList();
  var n = games.length;
  $("#sEmpty").hidden = n > 0;
  $("#sBody").hidden = n === 0;
  if (!n) return;
  var wins = games.filter(function (g) { return g.win; }).length;
  var csm = avg(games.map(function (g) { return g.cs / g.min; }));
  var dth = avg(games.map(function (g) { return g.deaths; }));
  var vpm = avg(games.map(function (g) { return g.vision / g.min; }));
  $("#tGames").textContent = n;
  $("#tWr").textContent = Math.round(wins / n * 100) + "%";
  $("#tCs").textContent = csm.toFixed(1);
  $("#tDeaths").textContent = dth.toFixed(1);
  $("#tVis").textContent = vpm.toFixed(2);

  // Simple weak-spot rules (rough benchmarks, not Riot data)
  var w = [];
  if (csm < 6) w.push("CS/min is " + csm.toFixed(1) + ". Aim for 6+ by focusing on last hits before fighting.");
  if (dth > 6) w.push("You average " + dth.toFixed(1) + " deaths. Dying less usually raises winrate more than anything else.");
  if (vpm < 0.8) w.push("Vision score per minute is " + vpm.toFixed(2) + ". Buy a control ward every back and place trinket wards.");
  $("#weak").innerHTML = w.length ? w.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") : "<li>No obvious weak spot yet. Keep logging games.</li>";

  // One goal: the stat furthest below a simple benchmark
  var cands = [
    { score: csm / 6, text: "Hit 6 CS per minute. Check yourself at 10 minutes: aim for 60 CS." },
    { score: 6 / Math.max(dth, 0.1), text: "Die 4 times or fewer. When you are not winning your lane, farm safely and wait for your jungler." },
    { score: vpm / 0.8, text: "Buy a control ward every time you go back to base and use your trinket." }
  ].sort(function (a, b) { return a.score - b.score; });
  $("#goal").textContent = cands[0].score >= 1 ? "Your basics look solid. Pick one: raise CS per minute by 0.5." : cands[0].text;

  // Tilt check: winrate right after a loss or two losses in a row
  var seq = games.slice().sort(function (a, b) { return a.t - b.t; }), a1 = [], a2 = [];
  for (var i = 1; i < seq.length; i++) {
    if (!seq[i - 1].win) a1.push(seq[i].win ? 1 : 0);
    if (i > 1 && !seq[i - 1].win && !seq[i - 2].win) a2.push(seq[i].win ? 1 : 0);
  }
  var overall = Math.round(wins / n * 100), pct1 = function (a) { return Math.round(avg(a) * 100); };
  var tilt = "Not enough games yet. Log at least 10 to see this.";
  if (n >= 10 && a1.length >= 3) {
    tilt = "After 1 loss you win " + pct1(a1) + "% (" + a1.length + " games), compared with " + overall + "% overall.";
    if (a2.length >= 3) tilt += " After 2 losses in a row: " + pct1(a2) + "% (" + a2.length + " games).";
    if (a2.length >= 3 && pct1(a2) <= overall - 10) tilt += " Your winrate drops. Stop after 2 losses and take a break.";
  }
  $("#tilt").textContent = tilt;

  var by = {};
  games.forEach(function (g) { var b = by[g.champ] = by[g.champ] || { w: 0, n: 0 }; b.n++; if (g.win) b.w++; });
  var rows = Object.keys(by).map(function (k) { return { name: k, n: by[k].n, wr: by[k].w / by[k].n * 100 }; })
    .sort(function (a, b) { return b.n - a.n; }).slice(0, 8);
  $("#chart").innerHTML = chartSvg(rows);

  $("#recent").innerHTML = games.slice(-10).reverse().map(function (g) {
    return '<div class="rec"><div><b>' + esc(g.champ) + " " + (g.win ? "(win)" : "(loss)") + "</b><p>" +
      g.cs + " CS in " + g.min + " min, " + (g.k != null ? g.k + "/" + g.deaths + "/" + g.a : g.deaths + " deaths") + ", vision " + g.vision +
      '</p></div><div style="margin-left:auto;display:flex;gap:6px"><button class="ghost" data-r="' + g.t + '">Review</button><button class="ghost" data-t="' + g.t + '">Delete</button></div></div>';
  }).join("");
}

$("#recent").onclick = function (e) {
  var b = e.target.closest("button"); if (!b) return;
  if (b.dataset.r) showReview(+b.dataset.r); else removeGame(+b.dataset.t);
};
$("#gAdd").onclick = addGame;
$("#impBtn").onclick = importGames;
$("#gChamp").onfocus = fillChampList;
$("#bkCopy").onclick = function () { var b = $("#bk"); b.value = JSON.stringify(games); b.select(); try { document.execCommand("copy"); } catch (e) {} $("#bkMsg").textContent = "Backup is in the box. Copy it somewhere safe."; };
$("#bkRestore").onclick = function () {
  try {
    var d = JSON.parse($("#bk").value);
    if (!Array.isArray(d)) throw new Error("not a list");
    games = d; persist(); renderStats(); $("#bkMsg").textContent = "Restored " + d.length + " games.";
  } catch (e) { $("#bkMsg").textContent = "That backup text isn't valid."; }
};
renderStats();
