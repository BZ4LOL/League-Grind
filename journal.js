// journal.js: post-game notes. Saved on this device. Past notes for a matchup show up in Matchup.
var JKEY = "lg-journal";
var notes = [];
try { notes = JSON.parse(localStorage.getItem(JKEY) || "[]"); } catch (e) { notes = []; }
function saveNotes() { try { localStorage.setItem(JKEY, JSON.stringify(notes)); } catch (e) { console.error("Save failed", e); } }

function noteHtml(n, withDelete) {
  return '<div class="rec"><div><b>' + esc(n.champ) + (n.vs ? " vs " + esc(n.vs) : "") + " (" + (n.win ? "win" : "loss") + ")</b><p>" + esc(n.text) + "</p></div>" +
    (withDelete ? '<button class="ghost" data-t="' + n.t + '" style="margin-left:auto">Delete</button>' : "") + "</div>";
}
function renderJournal() {
  var f = $("#jFind").value.trim().toLowerCase();
  var list = notes.filter(function (n) { return !f || n.champ.toLowerCase().indexOf(f) > -1 || (n.vs || "").toLowerCase().indexOf(f) > -1; });
  $("#jList").innerHTML = list.length ? list.slice().reverse().map(function (n) { return noteHtml(n, true); }).join("") : '<p class="muted">No notes yet.</p>';
}
function addNote() {
  var n = { champ: $("#jChamp").value.trim(), vs: $("#jVs").value.trim(), win: $("#jResult").value === "win", text: $("#jText").value.trim(), t: Date.now() };
  if (!n.champ || !n.text) { $("#jMsg").textContent = "Add your champion and a note."; return; }
  notes.push(n); saveNotes(); $("#jText").value = ""; $("#jMsg").textContent = "Saved."; renderJournal();
}
// Shown in Matchup: notes for this exact matchup, or else your latest notes on this champ
function renderPastNotes(sl) {
  var me = sl[0], vs = sl[1], box = $("#pastNotes");
  var exact = notes.filter(function (n) { return me && n.champ === me.name && vs && n.vs === vs.name; });
  var any = notes.filter(function (n) { return me && n.champ === me.name; });
  var list = exact.length ? exact : any.slice(-3);
  box.innerHTML = list.length
    ? (exact.length ? "" : '<p class="muted">No notes for this exact matchup. Your latest on ' + esc(me.name) + ":</p>") + list.slice().reverse().map(function (n) { return noteHtml(n, false); }).join("")
    : '<p class="muted">Nothing yet. Write a note in the Journal after your next game.</p>';
}
$("#jAdd").onclick = addNote;
$("#jFind").oninput = renderJournal;
$("#jChamp").onfocus = $("#jVs").onfocus = function () { fillChampList(); };
$("#jList").onclick = function (e) { var b = e.target.closest("button"); if (b) { notes = notes.filter(function (n) { return n.t !== +b.dataset.t; }); saveNotes(); renderJournal(); } };
renderJournal();
