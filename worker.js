// worker.js: Cloudflare Worker for League Grind. It talks to Riot so your key never touches the website.
// Needs ONE secret named RIOT_KEY (set in Cloudflare, never in this file).
const RIOT_NAME = "AnuelAA";
const RIOT_TAG = "ROA";
const ROUTE = "americas"; // NA, BR, LAN, LAS = americas | EUW, EUNE, TR, RU = europe | KR, JP = asia | OCE, SEA = sea
const ALLOWED_ORIGIN = "https://bz4lol.github.io";

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Vary": "Origin",
      "Content-Type": "application/json"
    };
    const reply = (obj, status) => new Response(JSON.stringify(obj), { status: status || 200, headers: cors });

    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    if (origin && origin !== ALLOWED_ORIGIN) return reply({ error: "This site is not allowed." }, 403);
    if (!env.RIOT_KEY) return reply({ error: "The RIOT_KEY secret is not set in Cloudflare." }, 500);

    const riot = async (path, ttl) => {
      const r = await fetch("https://" + ROUTE + ".api.riotgames.com" + path, {
        headers: { "X-Riot-Token": env.RIOT_KEY },
        cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": ttl, "400-599": 0 } }
      });
      if (!r.ok) { const e = new Error("riot"); e.status = r.status; throw e; }
      return r.json();
    };

    try {
      const count = Math.min(Math.max(parseInt(new URL(request.url).searchParams.get("count")) || 10, 1), 15);
      const acct = await riot("/riot/account/v1/accounts/by-riot-id/" + encodeURIComponent(RIOT_NAME) + "/" + encodeURIComponent(RIOT_TAG), 86400);
      const ids = await riot("/lol/match/v5/matches/by-puuid/" + acct.puuid + "/ids?start=0&count=" + count, 120);
      const matches = await Promise.all(ids.map((id) => riot("/lol/match/v5/matches/" + id, 604800)));

      const games = [];
      matches.forEach((m, i) => {
        const info = m.info;
        const me = info.participants.find((p) => p.puuid === acct.puuid);
        if (!me || info.gameDuration < 300 || me.gameEndedInEarlySurrender) return; // skip remakes
        const team = info.participants.filter((p) => p.teamId === me.teamId);
        const teamKills = team.reduce((s, p) => s + p.kills, 0) || 1;
        const teamDmg = team.reduce((s, p) => s + p.totalDamageDealtToChampions, 0) || 1;
        const cs = (p) => p.totalMinionsKilled + p.neutralMinionsKilled;
        const foe = info.participants.find((p) => p.teamId !== me.teamId && p.teamPosition && p.teamPosition === me.teamPosition);
        games.push({
          id: ids[i],
          champ: me.championName,
          vs: foe ? foe.championName : "",
          win: !!me.win,
          cs: me.totalMinionsKilled + me.neutralMinionsKilled,
          min: Math.round(info.gameDuration / 6) / 10,
          deaths: me.deaths,
          vision: me.visionScore,
          k: me.kills,
          a: me.assists,
          kp: Math.round(100 * (me.kills + me.assists) / teamKills),
          dmgShare: Math.round(100 * me.totalDamageDealtToChampions / teamDmg),
          csDiff: foe ? cs(me) - cs(foe) : null,
          dead: me.totalTimeSpentDead,
          role: me.teamPosition,
          fb: !!me.firstBloodKill,
          t: info.gameEndTimestamp || (info.gameCreation + info.gameDuration * 1000)
        });
      });
      return reply({ games: games });
    } catch (e) {
      const s = e.status;
      if (s === 401 || s === 403) return reply({ error: "Riot rejected the key. It may have expired. Make a new one and update RIOT_KEY." }, 502);
      if (s === 404) return reply({ error: "Riot could not find " + RIOT_NAME + "#" + RIOT_TAG + "." }, 502);
      if (s === 429) return reply({ error: "Too many requests. Wait 2 minutes and try again." }, 429);
      return reply({ error: "Something went wrong talking to Riot." }, 502);
    }
  }
};
