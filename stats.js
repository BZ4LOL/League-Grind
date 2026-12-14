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

function removeGame(t) { games = games.filter(function (g) { return g.t !== t; }); persist(); renderStats(); }

function chartSvg(rows) {
  var h = rows.length * 30 + 6;
  var out = '<svg viewBox="0 0 320 ' + h + '" width="100%" role="img" aria-label="Winrate per champion">';
  rows.forEach(function (r, i) {
    var y = i * 30 + 4, w = Math.round(r.wr * 1.6);
    out += '<text x="0" y="' + (y + 16) + '" fill="currentColor" font-size="12">' + esc(r.name) + '</text>' +
      '<rect x="95" y="' + y + '" width="160" height="20" rx="10" fill="rgba(255,255,255,.12)"/>' +
      '<rect x="95" y="' + y + '" width="' + Math.max(w, 2) + '" height="20" rx="10" fill="' + (r.wr >= 50 ? "#ff3ea5" : "#9b5cff") + '"/>' +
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

  var by = {};
  games.forEach(function (g) { var b = by[g.champ] = by[g.champ] || { w: 0, n: 0 }; b.n++; if (g.win) b.w++; });
  var rows = Object.keys(by).map(function (k) { return { name: k, n: by[k].n, wr: by[k].w / by[k].n * 100 }; })
    .sort(function (a, b) { return b.n - a.n; }).slice(0, 8);
  $("#chart").innerHTML = chartSvg(rows);

  $("#recent").innerHTML = games.slice(-10).reverse().map(function (g) {
    return '<div class="rec"><div><b>' + esc(g.champ) + " " + (g.win ? "(win)" : "(loss)") + "</b><p>" +
      g.cs + " CS in " + g.min + " min, " + g.deaths + " deaths, vision " + g.vision +
      '</p></div><button class="ghost" data-t="' + g.t + '" style="margin-left:auto">Delete</button></div>';
  }).join("");
}

$("#recent").onclick = function (e) { var b = e.target.closest("button"); if (b) removeGame(+b.dataset.t); };
$("#gAdd").onclick = addGame;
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
