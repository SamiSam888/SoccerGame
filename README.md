# Touchline — American Soccer Career

A standalone, original browser football game with real-time 11v11 matches and a multi-season career. Play as any of 67 clubs: all 30 MLS clubs and 17 USL League One clubs from the 2026 season, plus 20 selected USL League Two clubs.

## Run
Serve this folder over HTTP (no build step or npm install required):
```sh
npm start
```
Open http://localhost:8000. Alternatively publish the repository root with GitHub Pages. Progress saves automatically in browser local storage.

## Controls

Both desktop and mobile have an on-pitch joystick and compact two-row Pass, Shoot, Through and Cross/Clear buttons. Tap a teammate directly to aim at that exact player, even near the goal. Automatic passes, through balls and crosses follow a strict 100° cone (50° either side of moving or last-facing direction). If nobody is in the cone the player keeps possession. Swipe an action button to aim independently of the movement stick; the pitch arc and receiver highlight show the actual aim. On PC, drag the joystick with the mouse or use WASD/arrow keys and click the action buttons. Defenders must approach the ball from the side or front; a player cannot steal it through the carrier’s back.
- WASD or arrows: move
- Shift: sprint
- F / X: immediate pass on attack or tackle on defense; Space also works (with double-tap detection)
- E / C: start or finish a timed shot; double-tap Space also works. Right-click on the pitch to shoot.
- Z: through pass; V: lofted cross (or clearance from deep); B: clearance
- Q: switch player
- Esc or P: pause
- Tap/click a teammate to pass. Use Switch to change selected players on defense. Tap the attacking goal or swipe toward it to aim a shot; the Shoot button uses movement/facing to aim within the goal mouth. Clear sends the ball along your movement/facing or explicit swipe direction. Touch controls are available on mobile devices.

Matches last five real minutes with an extra-large, horizontally and vertically scrolling pitch, with halftime, side changes, goals, keeper saves, corners, throw-ins and goal kicks. Build your starting XI, choose four formations and seven team strategies, sign or sell players, and play or simulate every round. At season end, three clubs move each way between adjacent divisions. Teams play home and away in a single table per tier. Generated player names, ratings, wages (informational only), club colors, crests, budgets, fixtures, and the promotion system are fictional game data. The game is not affiliated with MLS, USL, or any clubs.

## Verification
```sh
npm test
```
Tests cover league counts, unique starting lineups, round-robin scheduling, complete seasons and promotion, financial transfers, points, match actions, goals, halftime and fulltime.

## Club-name reference
- https://www.mlssoccer.com/about/competition-guidelines
- https://www.uslsoccer.com/news_article/show/1351434-usl-league-one-announces-competition-format-for-2026-season
- https://www.uslleaguetwo.com/news_article/show/1354187

The USL League Two lineup is a playable selection, not the entire real-world 158-club field. All real-world team names are used for identification only. The simulation is deliberately arcade-oriented rather than a complete reproduction of the Laws of the Game (no offsides or cards).


## Dream Squad
Select **Dream Squad** from the mode switcher. Its separate browser-local save starts with a generated squad of 20 players. Play full matches to earn scout credits (3 for a win, 2 for a draw, 1 for a loss), coins and match XP for players who appeared. Three credits let you choose one of three recruits. Earned coins can be spent on training. Select formations, starting XI, tactics and substitutions like career mode. There are no purchases or paid packs.

## Online rooms
Select **Online rooms**, choose your Dream Squad, career club or exhibition team, and create a private 8-character room code. A friend joins using that code; the host then starts the match. Each player controls one side in the same real-time game. The host simulates the match, while the guest sends control inputs and receives snapshots. Half time resumes automatically and pausing is disabled in online play. Completed Dream Squad matches earn normal rewards; leaving early does not award rewards.

Rooms use PeerJS (pinned client 1.5.5) and its public cloud signaling service; the game otherwise remains static and works on GitHub Pages. Both browsers must be online and able to establish WebRTC. Restrictive networks may require a TURN relay, which is not provisioned. This is casual peer-to-peer play, not an authenticated or anti-cheat competitive service. Saves are per-browser, and a host closing the tab ends the room. No online leaderboard or account synchronization is included.

## Mobile controls
On a phone or touch device, matches use a full-viewport pitch, a compact score/clock, an analog left-thumb joystick, and four context-sensitive buttons. Drag the left joystick to its outer edge to sprint. Tap Pass for smart targeting, or swipe from Pass toward a receiver while continuing to move. Through leads a runner; Cross plays an aerial delivery and becomes Clear in your defensive third. Without the ball, the buttons become Tackle, Switch, Press (hold to chase), and Clear for a nearby loose ball. Tap Shoot a second time in the green timing zone. Rotate your phone to landscape for a wider view of the field. Keyboard controls are unchanged on desktop; append `?touch=1` to the game URL to use the touch HUD on a computer.

## Match tempo and selection
Player movement, ball travel and AI decisions run at 84% of the original simulation speed (about 17% faster than the prior 72% setting); the five-minute match clock is unchanged. A player stays selected until your team receives possession with another player or you tap Switch (Q). A pass in flight does not change control; if it is intercepted, your current player stays selected. The camera follows the ball using a dead zone, velocity look-ahead and bounded smooth panning. On mobile, the camera zooms 12% closer and centers the dribbling player even at field boundaries, then follows the ball during passes or opponent possession. Switching players does not snap the camera; a direction marker indicates the selected player if they leave the screen. The timed shot meter now gives 0.94 seconds before it automatically completes.

Opposing goalkeepers now have less reach, later reactions and slower dives, and one chance to save a shot within reach rather than a guaranteed save. Your offline goalkeeper retains the previous protection; online both sides use the same reduced capability. Shots now have finite rolling resistance and a maximum possible travel of about 46 metres, with distance-dependent timing windows and aim error. The shot meter shows charge percentage and distance; tap in green for a full-powered, well-timed shot, or release early for a weaker one. Long shots are less accurate, and exhausted shots become loose balls. Corner crosses can be contested and headed clear; first-time headers have less power and accuracy, keepers can parry into play, and repeated AI corners use a short routine.

Matches open with an animated preview of lineup-based win probabilities, estimated goals, shots and possession. Actual goal moments are replayed from a rolling match-state buffer; offline players may skip the replay. Goal kicks reset both teams into formation, with opponents outside the penalty area and center backs available as outlets.

## Team tactics
Off-ball attackers look for open pockets and clear passing lanes, with staggered forward runs, a nearby midfield outlet, and an overlapping fullback in balanced and high-press tactics. Center backs and a holding midfielder remain behind the ball. Defending teams use a zonal shape with one presser, one cover player and limited close marking; after a turnover, teammates sprint back into defensive shape. Both sides use the same AI challenge rules. Computer-controlled attackers need time to settle the ball after winning possession, shot quality depends on angle, distance and pressure, and defenders can block shots immediately after the kick.


## Squad management and tactical identities
Career and Dream Squad share a formation board and filterable roster. Select a position and tap another starter to swap, or choose a reserve to start. Overall ratings appear beneath names, with natural and related position indicators. Changing formation retains your selected eleven; Best XI reselects automatically. Any outfield player may be placed out of position, but goalkeepers remain separate.

Pause an offline match to open Team management: make position swaps, change the formation and playing style, or select a starter and a reserve, compare their rating and fitness, then confirm a substitution. Five substitutions are allowed, and replaced players cannot return. Player changes during a match do not overwrite a career's saved starting XI. Both players choose their own lineup before online matches; live online substitutions remain unavailable.

AI clubs receive one of seven stable, fictional play styles: Balanced, Possession, High press, Defensive, Wing play, Central attack, Counterattack. Styles affect pressing, defensive line depth, passing preferences, attacking width, overlapping runs and dribbling decisions, rather than simply changing a difficulty number. They are displayed in the fixture preview; older saves acquire AI tactical identities automatically without changing the user's own tactic.

## Match difficulty
Choose **Easy**, **Medium**, or **Hard** beside the Play match button in Career or Dream Squad. Easy is the default and provides more space in attack, weaker CPU challenges and interceptions, greater possession protection, more forgiving passing and shot timing, and reduced CPU finishing. Medium (normal difficulty) combines stronger, rating-based pressing with safer passing lanes, short receiving runs and purposeful dribbling. Computer defenders close down idle carriers even when playing a low block, but must still approach the ball legally from the side or front. Possession teams look for safe outlets and periodically push forward rather than endlessly recycling. The possession statistic includes targeted passes in flight for both sides. Hard tightens defensive pressure and finishing while retaining some control assistance. Player pace, passing, shooting, defending and stamina have stronger effects. Tactical identities remain distinct at every difficulty. New fictional players draw from 210 given names and 237 surnames (49,770 combinations); existing career players retain their names. You can also change difficulty in the offline pause menu; your preference is remembered in this browser. Difficulty affects played offline matches only, not player ratings, simulated fixtures, rewards, or peer-to-peer online matches.

## Weekly transfer auctions
Every career week, each of the three divisions independently receives one to three generated prospects, with varied overall ratings and ages. Rare elite players can appear; opening prices are approximately 30–43% of their estimated fee, and competition determines the final price. The user's club may bid in its current league; other divisions' auctions, results, and club budgets are visible.

Enter a maximum bid in thousands of dollars ($k). Each AI manager evaluates the available players, squad needs, age, estimated value and its own transfer budget, then commits to its preferred affordable target. Proxy bidding increases the current bid only enough to lead, up to the highest bidder's maximum; the earlier bidder wins a tie. Your winning maximum is reserved until the week ends, but only the closing price is deducted. If another club outbids you, no funds are reserved or deducted and you may increase your bid. Winning bids are binding. Every auction settles when the calendar advances (after a played or simulated match, or a rest week). Winners receive their signings for next week; unsold prospects leave the market. Results are recorded for all divisions.

All 67 clubs now have persistent transfer budgets. New careers start with fictional, tier-scaled budgets with modest club variation, not real club financial records. Both human and AI clubs earn tier-adjusted matchday income and performance-based season allocations under the same rules, pay auction fees, and retain unspent money; AI clubs replace surplus reserves when upgrading a full squad. Wages remain informational rather than a recurring operating-expense simulation. Selling a player from your squad still uses the direct sale mechanism. Existing career saves retain their players, records, and user balance; AI clubs are credited once for their missed current-season match earnings and the old market is replaced by the current week's auctions.

## Install on a phone (standalone web app)
On iPhone, open the GitHub Pages game in Safari, use Share → Add to Home Screen, enable **Open as Web App** if shown, and tap Add. Launch Touchline from the home-screen icon to remove the browser address/search bar. On Android, use the browser's Install app or Add to Home Screen menu. It remains a web application, not an App Store download. Desktop controls and menus continue to work as before.

Mobile career pages have a fixed five-item bottom navigation, with standings, youth academy, history, and save management under More. The header offers an Install app / App & saves menu. The playfield uses the phone's current visual viewport, safe areas, and compact touch controls in both orientations. Rotation re-fits the camera; toolbar height changes preserve its previous center. A small developer preview at `mobile-preview.html` can render the same game at narrow portrait and short landscape viewport sizes.

The operating system or browser may give an installed app its own local storage. Before installing, select **Install app → Export saves** and save the JSON file in Files. If the new app does not show your progress, open **App & saves → Import saves**, choose that backup, and confirm restoration. The backup includes the career, Dream Squad and difficulty. It is local and does not synchronize changes between browsers or devices. Importing replaces only saved modes included in the backup.

A service worker caches the local game shell and scripts after one successful online visit. Previously loaded solo modes can open when offline; updates are fetched from the network when available. Online rooms still require internet access and their signaling service.

## Match gameplay polish

The original procedural pitch has cached textured turf, dimensional nets, crowd terraces, corner flags and more detailed kits, athlete poses and ball trails. Active players show a stamina strip and readable name; the suggested pass recipient and a **THROUGH** target are visible when a viable forward lane exists. Tap a teammate for a normal pass, or tap the through-ball marker (open space ahead of a midfielder or forward) to lead the runner. Outfield midfielders and forwards sprint forward briefly after a deliberate pass to enable give-and-go moves; completed pass chains receive feedback. The Through and Cross buttons also allow direct action without tapping the pitch. Animation state is included in online snapshots and goal replays.

Offline possession teams still recycle the ball when appropriate, but after a difficulty-dependent number of sideways/backward passes or several seconds without real progress they seek a forward pass or dribble toward goal. Receivers hold the ball briefly before cycling another pass, leaving an opportunity for a challenge; the budget resets after real forward progress, turnovers or restarts.


## Career contracts and free agency

Every senior player has a contract expiry year (inclusive of that season). New and migrated saves receive stable one-to-four-season initial deals; auction signings and academy promotions receive three-season deals. Open **Squad → Contracts** to review contracts that expire this season or next, and offer a one-to-four-season extension. A signing bonus comes from available transfer funds; displayed salaries remain informational rather than weekly payroll deductions. The final-season prompt warns which players will leave if not renewed.

Unrenewed players retain their attributes and identities and join the league-wide **Transfer market → Free agents** tab at season rollover. Search by name or former club, filter by position, and sort by OVR, age, or release recency. Free transfers have no purchase fee, just the negotiated signing bonus; squad capacity and reserved auction funds still apply. AI clubs renew contracts based on need and available funds, and periodically recruit from the same market. Older listings retire or move outside the modeled league to limit save growth. If an entire squad expires, low-rated emergency academy call-ups keep the starting XI playable. Career backup imports and current browser saves retain all signed deals.

Sprint fatigue is now scaled to five-minute matches, with recovery at halftime and an enduring stamina-rating difference. Match visuals include larger shaded athletes, cleat marks and impact effects, higher-detail turf, and a more legible ball trail.
