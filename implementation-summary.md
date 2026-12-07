Meadow Derby: noonday five-a-side soccer
- 14 new source files created in game/src/
- All ES modules pass syntax validation
- Server serves correctly on localhost:8123
- Shot modes (start/play/end) produce deterministic states
- Commit a3d9a68c398fafdbf352c32a0b80909ac41be9bd

Files written (line counts):
- config.js 99 - constants (pitch dims, speeds, colours, timing)
- random.js 38 - seeded PRNG (xor126) for deterministic states
- pitch.js 165 - pitch geometry, markings, terraces/crowd data
- players.js 135 - Player class: kits, stamina, sprint, slide tackle
- ball.js 131 - Ball class: physics, possession, shot lift
- ai.js 147 - Teammate/opponent AI + goalkeeper state machine
- input.js 185 - Keyboard/mouse state, control switching, action flags
- rules.js 175 - Match clock (1 real sec = 1 game min), score, kick-offs, halves, full time
- audio.js 131 - WebAudio: crowd bed, whistles, roars, kick thump, mute (M key)
- hud.js 234 - Scoreboard, clock, stamina bars, GOAL/HALF TIME/FULL TIME banners, confetti
- render.js 411 - Draws pitch, terraces, players, ball, shadows, HUD effects
- shots.js 131 - Deterministic staged states for screenshot (?shot=start/play/end&seed=N)
- main.js 509 - Bootstraps everything, fixed-timestep loop, exposes the shots hook

Game features implemented:
- Top-down 2D canvas soccer, 5-a-side (incl. goalkeeper)
- Teams: MEADOW FOXES (orange-and-cream) vs CREEK OTTERS (teal-and-navy)
- Bright NOON daylight pitch with mown-stripe pattern
- Player control: nearest teammate to ball, switch with SPACE
- Movement: WASD/arrow keys, mouse aims
- Ground pass: left click, Charge shot: hold left click, release for rising shot
- Sprint: SHIFT (drains visible stamina bar, recovers when not sprinting)
- Slide tackle: right-click near the ball
- AI: teammates hold formation, press ball; opponents chase/press/return
- Goalkeeper: stays on line, moves to intercept, dives at close shots
- Ball physics: friction, bounces off walls, possession model
- Scaled 90-minute clock (1 real sec = 1 game minute)
- Half-time swap of ends at 45'
- Kick-off at start/second half/after goals with whistle
- GOAL banner + confetti + crowd roar on scores
- Full-time screen with final score, winner (or DRAW), "Press R for rematch"
- WebAudio: looping crowd bed, whistle on goals, kick thump, mute (M)
- Screenshot mechanism: ?shot=start|play|end&seed=N with deterministic PRNG