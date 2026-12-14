# League Grind: project notes

Paste this whole file into a new chat to continue the project. Update the "Progress log" and "Next step" sections after every change.

## Goal
A personal tool to help Braulio climb in League of Legends. Only for him, not shared.
1. **Matchup/build helper:** enter your champ + the 5 enemy champs, get item suggestions. Auto-detecting champ select is a later "maybe," not v1.
2. **Personal stats dashboard:** his own match history (winrate per champ, CS/min, deaths, vision score) to show weak spots.

## Setup
- Repo: `League-Grind` on GitHub account `bz4lol`
- Live site: https://bz4lol.github.io/League-Grind/
- Plain HTML/CSS/JS. No framework. No chart library (charts are hand-built inline SVG).
- Hosted on GitHub Pages. Code is copy/pasted into VS Code, which syncs to GitHub.
- Braulio cannot run code locally. Test on the live site and check the browser console (F12).
- Blue color theme with a light/dark toggle. No green as a main color.
- Braulio is a beginner coder: give short, step-by-step instructions, not long lists of rules.
- If something looks broken: first check the change was pushed to GitHub, then hard-refresh (cache).

## Decisions
- Site is separate from the football site (Beyond 90 Minutes). GitHub Pages links are public, so the link is simply not shared. Can move behind a Cloudflare login later.
- Part 1 is built first. It is rule-based and uses Riot's free Data Dragon (static champion and item data). No API key needed. Idea: count enemy AP vs AD damage, then suggest armor/MR, anti-heal, etc.
- Part 2 uses the Riot API (match-v5). The API key must NEVER go in front-end code. A private repo does not help because GitHub Pages is public.
- Ways to hide the key (not decided yet): a Cloudflare Worker (he already has `cloudflare-worker.js` on the football site) or a scheduled GitHub Action that saves a JSON file the site reads.
- Riot limits: dev keys expire every 24 hours. Personal keys: 20 requests/second and 100 per 2 minutes. Applying for a personal key is the better route. Riot doesn't want tools that "solve the game." "Best build from win data" isn't realistic at these limits, which is why Part 1 is rule-based.

## Still to find out
- Braulio's Riot ID and region (needed for Part 2)
- Worker or GitHub Action for hiding the key

## Progress log
- 2026-12-13: Repo and GitHub Pages created. Starter `index.html` (blue theme, light/dark toggle, two placeholder panels) and this notes file added.

## Next step
Load the champion list from Data Dragon and show champion pickers (your champ + 5 enemies).
