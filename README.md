# Touchline — American Soccer Career

A standalone, original browser football game with real-time 11v11 matches and a multi-season career. Play as any of 67 clubs: all 30 MLS clubs and 17 USL League One clubs from the 2026 season, plus 20 selected USL League Two clubs.

## Run
Serve this folder over HTTP (no build step or npm install required):
```sh
npm start
```
Open http://localhost:8000. Alternatively publish the repository root with GitHub Pages. Progress saves automatically in browser local storage.

## Controls
- WASD or arrows: move
- Shift: sprint
- Space: pass on attack or tackle on defense; X also works
- Double-tap Space: shoot; C also works
- Z: through pass
- Q: switch player
- Esc or P: pause
- Tap/click a teammate to pass or select on defense. Tap the attacking goal or swipe toward it to aim a shot. Touch controls are available on mobile devices.

Matches last four real minutes with a extra-large, horizontally and vertically scrolling pitch, with halftime, side changes, goals, keeper saves, corners, throw-ins and goal kicks. Build your starting XI, choose four formations and three team strategies, sign or sell players, and play or simulate every round. At season end, three clubs move each way between adjacent divisions. Teams play home and away in a single table per tier. Generated player names, ratings, wages (informational only), club colors, crests, budgets, fixtures, and the promotion system are fictional game data. The game is not affiliated with MLS, USL, or any clubs.

## Verification
```sh
npm test
```
Tests cover league counts, unique starting lineups, round-robin scheduling, complete seasons and promotion, financial transfers, points, match actions, goals, halftime and fulltime.

## Club-name reference
- https://www.mlssoccer.com/about/competition-guidelines
- https://www.uslsoccer.com/news_article/show/1351434-usl-league-one-announces-competition-format-for-2026-season
- https://www.uslleaguetwo.com/news_article/show/1354187

The USL League Two lineup is a playable selection, not the entire real-world 158-club field. All real-world team names are used for identification only. The simulation is deliberately arcade-oriented rather than a complete reproduction of the Laws of the Game (no offsides, cards, penalty kicks, or substitutions during a match).
