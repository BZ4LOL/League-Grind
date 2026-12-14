// champ.js: ability list, tips against each enemy, and your own notes per champ.
// Data comes from Riot's free Data Dragon. Notes are saved on this device only.
var champCache = {};

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
  });
}
function strip(h) { return (h || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(); }

function getChamp(id) {
  if (champCache[id]) return Promise.resolve(champCache[id]);
  return fetch("https://ddragon.leagueoflegends.com/cdn/" + ver + "/data/en_US/champion/" + id + ".json")
    .then(function (r) { return r.json(); })
    .then(function (d) { champCache[id] = d.data[id]; return champCache[id]; });
}

function renderSkills(me) {
  $("#skillsBox").innerHTML = '<p class="muted">Loading ' + esc(me.name) + '...</p>';
  getChamp(me.id).then(function (c) {
    var base = "https://ddragon.leagueoflegends.com/cdn/" + ver + "/img/";
    var rows = [["Passive", c.passive.name, c.passive.description, base + "passive/" + c.passive.image.full, ""]];
    ["Q", "W", "E", "R"].forEach(function (k, i) {
      var s = c.spells[i];
      rows.push([k, s.name, s.description, base + "spell/" + s.image.full, s.cooldownBurn]);
    });
    $("#skillsBox").innerHTML = rows.map(function (r) {
      return '<div class="rec"><img src="' + r[3] + '" alt=""><div><b>' + r[0] + ": " + esc(r[1]) + "</b>" +
        (r[4] ? ' <span class="badge">CD ' + esc(r[4]) + "s</span>" : "") +
        "<p>" + esc(strip(r[2])) + "</p></div></div>";
    }).join("");
  }).catch(function (e) { console.error("Ability load failed", e); $("#skillsBox").innerHTML = '<p class="muted">Couldn\'t load abilities.</p>'; });
}

function renderLane(sl) {
  var picked = [];
  sl.forEach(function (c, i) { if (i > 0 && c) picked.push({ i: i, c: c }); });
  $("#laneBox").innerHTML = '<p class="muted">Loading tips...</p>';
  Promise.all(picked.map(function (p) { return getChamp(p.c.id); })).then(function (list) {
    $("#laneBox").innerHTML = list.map(function (c, k) {
      var tips = (c.enemytips || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
      var tag = picked[k].i === 1 ? " (your lane)" : "";
      return '<h3 class="sec">Against ' + esc(c.name) + tag + "</h3><ul class='tips'>" + (tips || "<li>No tips from Riot for this champ.</li>") + "</ul>";
    }).join("");
  }).catch(function (e) { console.error("Tips load failed", e); $("#laneBox").innerHTML = '<p class="muted">Couldn\'t load tips.</p>'; });
}

function renderNotes(me) {
  var key = "lg-note-" + me.id, box = $("#noteBox");
  $("#noteTitle").textContent = "Your runes, skill order and notes for " + me.name;
  var v = "";
  try { v = localStorage.getItem(key) || ""; } catch (e) {}
  box.value = v;
  box.oninput = function () { try { localStorage.setItem(key, box.value); } catch (e) {} };
}

function renderChampTabs(sl) {
  renderSkills(sl[0]);
  renderLane(sl);
  renderNotes(sl[0]);
}
