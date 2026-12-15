// review.js: post-game review without paid AI. It reads one game, works out what happened,
// then builds a review from the written lines in LINES. To add variety, add more lines to any list.
// Placeholders: {champ} {d} {dn} {dt} {k} {a} {csm} {v} {vpm} {kp} {dmgShare} {diff} {deadPct} {goalD} {min}
var LINES = {
  open: {
    "win-strong": ["Clean win. You played this one the way you want every game to go.", "Dominant {champ} game. Everything lined up.", "That is how you win: strong numbers and a W.", "Big performance on {champ}, and it showed on the scoreboard."],
    "win-solid": ["A solid win. Not perfect, but you did enough.", "You got the W with a steady game.", "Good win. A couple of things to tighten, but nothing alarming.", "Win secured. Your {champ} did its job."],
    "win-shaky": ["You won, but the numbers say your team carried some of it.", "A win with rough edges. Don't let the W hide the mistakes.", "Lucky-ish W. Treat the stats below as your real report.", "The win counts, but this was not your cleanest game."],
    "loss-strong": ["Tough loss, but your own play was good. Some games slip away.", "You played well and still lost. Don't change your whole game over this one.", "Your numbers were strong. This one was lost elsewhere on the map.", "Strong game on {champ}, wrong side of the result."],
    "loss-solid": ["A loss, but a decent game from you. Small things decide these.", "Close to a good game. A few fixes and this is a win.", "Not your worst. The gap between this and a win is small.", "Mixed game on {champ}. Fixable."],
    "loss-shaky": ["Rough one. Let's find what to fix, not what to feel bad about.", "This game got away from you. The numbers show where.", "Not your best game, and that's useful: it shows exactly what to work on.", "A hard loss. Use it, then move on."]
  },
  good: {
    lowDeaths: ["Only {dn}. Staying alive gives your team a real shot.", "You died just {dt}. That discipline wins games.", "{dn} is excellent. Keep playing this safe."],
    greatCs: ["{csm} CS per minute is strong farming.", "Your farm was great at {csm} CS a minute.", "Excellent CS ({csm}/min). You're getting your gold."],
    greatVision: ["Vision score of {v} is great. Your team could see the map.", "You warded well ({vpm} per minute).", "Strong vision game. It makes your team's plays safer."],
    highKda: ["Your {k}/{d}/{a} was a big contribution.", "{k} kills and {a} assists for {d} deaths. Efficient.", "Great trade ratio: {k}/{d}/{a}."],
    highKp: ["You were in {kp}% of your team's kills. Great presence.", "{kp}% kill participation shows you showed up to fights.", "You joined most fights ({kp}% kill participation)."],
    highDmg: ["You dealt {dmgShare}% of your team's damage. Real carry output.", "Big damage share at {dmgShare}%.", "{dmgShare}% of your team's damage came from you."],
    aheadLane: ["You out-farmed your lane opponent by {diff} CS.", "You won lane: {diff} more CS than your opponent.", "You were {diff} CS ahead of your lane opponent."],
    firstBlood: ["You got first blood. Nice early pressure.", "First blood was yours.", "You drew first blood and set the tone."]
  },
  bad: {
    vhighDeaths: ["{d} deaths is the biggest problem. Every death gives the enemy gold and time.", "You died {d} times. That one stat decided a lot of this game.", "Too many deaths ({d}). Dying less will raise your winrate fast."],
    highDeaths: ["{d} deaths is a bit high. A couple of those were likely avoidable.", "You died {d} times. Check which deaths happened with no vision.", "{d} deaths. Trim two and this game looks very different."],
    deadTime: ["You spent {deadPct}% of the game dead. That is a lot of time not playing.", "Dead for {deadPct}% of the game. Every second dead is gold and objectives lost.", "Long time on the death screen ({deadPct}%)."],
    behindLane: ["Your lane opponent out-farmed you by {diff} CS.", "You fell {diff} CS behind in lane.", "{diff} CS behind your opponent. Lane decided the early game."],
    lowCs: ["CS was low at {csm} per minute. You're missing gold.", "Only {csm} CS a minute. Last hits are free gold.", "Farming fell behind ({csm}/min)."],
    lowVision: ["Vision was low ({v} total). Many deaths come from fights you can't see.", "Only {vpm} vision per minute. Buy a control ward every back.", "Almost no vision ({v}). Wards help you avoid ambushes."],
    lowKda: ["{k}/{d}/{a} is a weak ratio. Take fights you can win.", "Your {k}/{d}/{a} says you gave up more than you got.", "Deaths outweighed kills and assists ({k}/{d}/{a})."],
    lowKp: ["You were in only {kp}% of kills. You may have been off on your own too much.", "{kp}% kill participation is low. Group when your team fights.", "Your team fought without you ({kp}% kill participation)."],
    lowDmg: ["Low damage share ({dmgShare}%). Stay in fights longer, safely.", "Only {dmgShare}% of your team's damage. Look for more safe trades.", "Damage was low at {dmgShare}%."]
  },
  goal: {
    deaths: ["Next game: die {goalD} times or fewer. Back off when you can't see the enemy jungler.", "Next game: no deaths before 10 minutes. Play safe until level 6.", "Next game: when you're low, go back to base instead of one more trade."],
    cs: ["Next game: hit 6 CS per minute. Check at 10 minutes: aim for 60 CS.", "Next game: focus only on last hits for the first 10 minutes.", "Next game: never skip a cannon or caster minion if it's safe."],
    vision: ["Next game: buy a control ward every time you go back.", "Next game: use your trinket every time it comes up.", "Next game: place a ward before every dragon or objective."],
    kp: ["Next game: after your wave is pushed, walk to the next fight.", "Next game: check the map every 10 seconds and join close fights.", "Next game: group for objectives after your first back."],
    dmg: ["Next game: stay in fights a little longer and hit the closest target safely.", "Next game: look for one extra safe trade each wave.", "Next game: after your key ability, keep attacking instead of backing off too early."],
    lane: ["Next game: ask your jungler for help when you fall behind.", "Next game: trade only when your cooldowns are up and theirs are down.", "Next game: if you are behind, farm under your tower and wait for your power spike."],
    none: ["Next game: raise CS per minute by 0.5.", "Next game: keep this plan and add one extra control ward per back.", "Next game: keep doing the same, and try to ward more."]
  },
  close: {
    win: ["Enjoy the win, then queue with a clear head.", "Good work. Stack another one.", "Take the win and aim for one thing from the goal above."],
    loss: ["One loss doesn't define your climb. Queue with the goal above.", "Take a breath. Two losses in a row is the time to stop.", "Review done. Now let it go and play the next one."]
  }
};
var GOAL_FOR = { vhighDeaths: "deaths", highDeaths: "deaths", deadTime: "deaths", lowKda: "deaths", behindLane: "lane", lowCs: "cs", lowVision: "vision", lowKp: "kp", lowDmg: "dmg" };
var BAD_ORDER = ["vhighDeaths", "highDeaths", "deadTime", "behindLane", "lowCs", "lowVision", "lowKda", "lowKp", "lowDmg"];
var GOOD_ORDER = ["lowDeaths", "highKda", "greatCs", "aheadLane", "greatVision", "highKp", "highDmg", "firstBlood"];

function has(x) { return typeof x === "number" && !isNaN(x); }
function fill(s, v) { return s.replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; }); }
function pickLine(list, seed, salt) { return list[(seed + salt) % list.length]; }

// Step 1: turn the numbers into tags like "lowCs" or "greatVision"
function tagGame(g) {
  var min = g.min, d = g.deaths, role = g.role || "";
  var supp = role === "UTILITY", jg = role === "JUNGLE";
  var csm = g.cs / min, vpm = g.vision / min, dp10 = d / min * 10;
  var t = {};
  if (dp10 <= 1 && min >= 15) t.lowDeaths = 1;
  if (d >= 9 || dp10 >= 3.2) t.vhighDeaths = 1; else if (dp10 >= 2.3 && d >= 5) t.highDeaths = 1;
  if (!supp && csm < (jg ? 4.5 : 5.5)) t.lowCs = 1;
  if (!supp && csm >= (jg ? 6.5 : 7.5)) t.greatCs = 1;
  if (vpm < (supp ? 1.4 : 0.6)) t.lowVision = 1;
  if (vpm >= (supp ? 2.2 : 1.3)) t.greatVision = 1;
  if (has(g.k) && has(g.a)) {
    var kda = (g.k + g.a) / Math.max(d, 1);
    if (kda >= 4) t.highKda = 1;
    if (kda < 1.5 && d >= 5) t.lowKda = 1;
  }
  if (has(g.kp)) { if (g.kp >= 65) t.highKp = 1; if (g.kp < 40 && min >= 15) t.lowKp = 1; }
  if (has(g.dmgShare) && !supp) { if (g.dmgShare >= 28) t.highDmg = 1; if (g.dmgShare <= 14) t.lowDmg = 1; }
  if (has(g.csDiff) && !supp && !jg) { if (g.csDiff >= 15) t.aheadLane = 1; if (g.csDiff <= -15) t.behindLane = 1; }
  if (has(g.dead) && g.dead / (min * 60) >= 0.18) t.deadTime = 1;
  if (g.fb) t.firstBlood = 1;
  return { tags: t, vars: {
    champ: g.champ, d: d, dn: d + (d === 1 ? " death" : " deaths"), dt: d === 1 ? "1 time" : d + " times", k: g.k, a: g.a, min: Math.round(min), csm: csm.toFixed(1), v: g.vision, vpm: vpm.toFixed(2),
    kp: g.kp, dmgShare: g.dmgShare, diff: Math.abs(g.csDiff || 0), deadPct: has(g.dead) ? Math.round(g.dead / (min * 60) * 100) : 0,
    goalD: Math.max(3, Math.round(d / 2))
  } };
}

// Step 2: pick lines for what happened. "n" changes the wording when you tap Another take.
function buildReview(g, n) {
  var r = tagGame(g), t = r.tags, seed = (g.t % 9973) + (n || 0);
  var score = (t.lowDeaths ? 2 : 0) - (t.highDeaths ? 1 : 0) - (t.vhighDeaths ? 2 : 0) + (t.greatCs ? 1 : 0) - (t.lowCs ? 1 : 0) +
    (t.greatVision ? 1 : 0) - (t.lowVision ? 1 : 0) + (t.highKda ? 1 : 0) - (t.lowKda ? 1 : 0) + (t.highKp ? 1 : 0) - (t.lowKp ? 1 : 0) +
    (t.aheadLane ? 1 : 0) - (t.behindLane ? 1 : 0);
  var grade = score >= 3 ? "strong" : score >= 0 ? "solid" : "shaky";
  var key = (g.win ? "win-" : "loss-") + grade;
  var good = GOOD_ORDER.filter(function (k) { return t[k]; }).slice(0, 2);
  var bad = BAD_ORDER.filter(function (k) { return t[k]; }).slice(0, 3);
  var goalKey = bad.length ? GOAL_FOR[bad[0]] : ((g.role === "UTILITY") ? "vision" : "none");
  var f = function (s) { return fill(s, r.vars); };
  return {
    title: g.champ + " (" + (g.win ? "win" : "loss") + "), " + r.vars.min + " min",
    open: f(pickLine(LINES.open[key], seed, 0)),
    good: good.map(function (k, i) { return f(pickLine(LINES.good[k], seed, i + 1)); }),
    bad: bad.map(function (k, i) { return f(pickLine(LINES.bad[k], seed, i + 2)); }),
    goal: f(pickLine(LINES.goal[goalKey], seed, 3)),
    close: pickLine(LINES.close[g.win ? "win" : "loss"], seed, 4)
  };
}

// Step 3: show it on the Stats page
var reviewT = null, reviewN = 0;
function showReview(t, again) {
  var g = games.filter(function (x) { return x.t === t; })[0];
  if (!g) return;
  reviewN = again && reviewT === t ? reviewN + 1 : 0; reviewT = t;
  var r = buildReview(g, reviewN);
  var li = function (a) { return a.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join(""); };
  $("#reviewBody").innerHTML = '<p class="muted" style="margin-bottom:4px">' + esc(r.title) + "</p>" +
    "<p>" + esc(r.open) + "</p>" +
    '<h3 class="sec">What went well</h3><ul class="tips">' + (r.good.length ? li(r.good) : "<li>Nothing stood out. Play a few more games and the picture gets clearer.</li>") + "</ul>" +
    '<h3 class="sec">What cost you</h3><ul class="tips">' + (r.bad.length ? li(r.bad) : "<li>No big problems showed up.</li>") + "</ul>" +
    '<h3 class="sec">Your goal for next game</h3><p>' + esc(r.goal) + "</p>" +
    '<p class="muted" style="margin:14px 0 0">' + esc(r.close) + "</p>";
  $("#reviewPanel").hidden = false;
  $("#reviewPanel").scrollIntoView({ behavior: "smooth" });
}
$("#rvAgain").onclick = function () { if (reviewT) showReview(reviewT, true); };
