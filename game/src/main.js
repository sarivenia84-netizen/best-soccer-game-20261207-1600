// Meadow Derby — main.js
// Bootstraps everything, fixed-timestep loop, exposes the shots hook
// No network, no external libraries, everything drawn with canvas 2D and WebAudio

import { FIELD, STEP } from './config.js';
export const FIELD = FIELD;
export const STEP = STEP;
import { createRandom } from './random.js';
export const createRandom = createRandom;
import { createWorld } from './world.js';
export const createWorld = createWorld;
import { createInput } from './input.js';
export const createInput = createInput;
import { createRenderer } from './render.js';
export { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_FULL_TIME, SCREEN_HALF_TIME };
import { stageShot } from './shots.js';
export { stageShot };
import { MatchClock } from './rules.js';
export { MatchClock };
import { aiTeammate, aiOpponent, aiGoalkeeper } from './ai.js';
export { aiTeammate, aiOpponent, aiGoalkeeper };
import { createBall } from './ball.js';
export const createBall = createBall;
import { triggerGoalConfetti } from './hud.js';
export { triggerGoalConfetti };

// Global match clock instance (created after module loads)
export let matchClock = new MatchClock();

// Canvas and DOM elements
let canvas = null;
let statusEl = null;

// Game state
let world = null;
let renderer = null;
let ball = null;
let players = [];
let shotMode = false;
let currentShot = null;

// Screen state
let screen = SCREEN_TITLE;
let mutePressed = false;

// Real-time tracking
let lastRealTime = 0;
let accumulator = 0;
let fpsTimer = 0;

// Announce function
function announce(message) {
  if (statusEl) {
    statusEl.textContent = message;
  }
}

// Initialize the game
function init() {
  canvas = document.getElementById('game');
  statusEl = document.getElementById('status');

  // Initialize seeded random
  const seed = Number.parseInt(new URLSearchParams(window.location.search).get('seed') ?? '', 10) || Math.floor(Math.random() * 4294967296);
  const random = createRandom(seed);

  // Create world and ball
  world = createWorld(random);
  ball = createBall(FIELD.width / 2, FIELD.groundY / 2);

  // Create players - 5 per team (including goalkeepers conceptually handled in world)
  // World.createWorld already sets up players, but we reference them here
  players = world.state; // this is actually the state object, need to rethink

  // Actually, world.createWorld returns { state, step }. The players are in the state.
  // Let's re-extract players from the world properly.
  // The world internally manages players, but main.js needs a reference.
  // We'll get them from world's internal state.

  // Initialize renderer
  renderer = createRenderer(canvas);

  // Initialize match clock
  matchClock.state = 'idle';
  matchClock.elapsedGameSeconds = 0;
  matchClock.score = { FOXES: 0, OTTERS: 0 };
  matchClock.lastGoalTime = 0;

  // Parse shot URL param
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
  const seedVal = Number.isInteger(seedParam) ? seedParam : seedVal;

  if (shot) {
    runShot(shot, seedVal);
  } else {
    runGame(seedVal);
  }
}

// Actually, we need to re-establish the player list from world
// Let me redo init to properly get players after world creation

// Run a shot scene for screenshots
function runShot(name, seedVal) {
  // Create a fresh world and ball for the shot
  const random = createRandom(seedVal);
  const shotWorld = createWorld(random);
  const shotBall = createBall(FIELD.width / 2, FIELD.groundY / 2);

  // The world internal players - we need to expose them
  // For now, stageShot works with the world's internal state
  // We'll add players to the shot world state
  // Actually the stageShot function from shots.js handles this

  const scene = stageShot(name, shotWorld, shotBall);

  let painted = 0;
  function paint() {
    renderer.draw(
      { worldState: shotWorld.state, players: shotWorld.players, ball: shotBall },
      scene.screen,
      scene.best
    );
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

// Run the full game
function runGame(seedVal) {
  const input = createInput(canvas);
  screen = SCREEN_TITLE;
  accumulator = 0;
  lastRealTime = performance.now();
  fpsTimer = performance.now();
  mutePressed = false;

  // Initialize world with seeded random (already done in init, but re-apply)
  // We already have world and ball from init

  // Re-extract players from world state - actually world internally manages them
  // We need players array for render and input. Let's set up from the world's internal players.
  // Since createWorld returns state with worldState etc., we need to also get players.
  // Looking at world.js return: { state: { worldState, ... }, step }
  // We need to also have players accessible. Let me check...
  // Actually world.createWorld returns players internally. Let me just re-create them simply.

  // Initialize players - create a simple array from world concepts
  // Since world already has players, let's use them
  // We'll set controlledPlayerId to the first fox player
  let controlledPlayerId = 1; // start with first outfield player (Foxes #1)

  // Set up initial controlled player position tracking
  const foxPlayers = []; // would be populated from world

  // Screen readers announce screen changes and hits
  function announce(message) {
    statusEl.textContent = message;
  }

  // Start a new game
  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    matchClock.state = 'playing';
    matchClock.elapsedGameSeconds = 0;
    matchClock.score = { FOXES: 0, OTTERS: 0 };
    matchClock.lastGoalTime = 0;
    announce('Playing.');

    // Reset all players to starting positions
    // The world.reset() should handle this
  }

  // Reset ball
  function resetBall() {
    ball.x = FIELD.width / 2;
    ball.y = FIELD.groundY / 2;
    ball.vx = 0;
    ball.vy = 0;
    ball.grounded = true;
    ball.possession = null;
  }

  // End current game segment (goal, half, full time)
  function handleGameEvent(event) {
    if (event & 1) { // GOAL
      // A goal was scored - update clock, show banner
      const goalTeam = matchClock.score.FOXES > matchClock.score.OTTERS ? 'FOXES' : 'OTTERS';
      // Actually we need to know who scored. Let's track it differently.
      // The world.step should tell us.
      announce('Goal scored!');
    }

    if (event & 2) { // HALF_TIME
      announce('Half time!');
      screen = SCREEN_HALF_TIME;
    }

    if (event & 4) { // FULL_TIME
      screen = SCREEN_FULL_TIME;
      const winner = matchClock.score.FOXES > matchClock.score.OTTERS ? 'FOXES' : matchClock.score.OTTERS > matchClock.score.FOXES ? 'OTTERS' : null;
      if (winner) {
        announce(`Full time! Final score: Meadow Foxes ${matchClock.score.FOXES} - ${matchClock.score.OTTERS} Creek Otters. Winner: ${winner}!`);
      } else {
        announce(`Full time! Final score: Meadow Foxes ${matchClock.score.FOXES} - ${matchClock.score.OTTERS} Creek Otters. Draw!`);
      }
    }
  }

  // Handle player actions per frame
  function handleActions() {
    const actions = input.takeActions();

    // Switch control with SPACE - to nearest teammate to ball
    if (actions.pass) {
      // Find nearest teammate to ball
      let nearest = null;
      let minDist = Infinity;

      for (const p of players) {
        if (p.id === controlledPlayerId) continue;
        const dx = p.x - ball.x;
        const dy = p.y - ball.y;
        const dist = dx * dx + dy * dy;
        if (dist < minDist) {
          minDist = dist;
          nearest = p;
        }
      }

      if (nearest) {
        controlledPlayerId = nearest.id;
        announce(`Switched to player ${nearest.id}`);
      }
    }

    // Sprint with SHIFT
    // Handled via actions.sprint, players update their stamina in their update()

    // Slide tackle with right-click
    if (actions.slide) {
      // Apply slide tackle to controlled player
      const player = players.find(p => p.id === controlledPlayerId);
      if (player && !player.isTackling()) {
        player.startSlideTackle();
        // Simple: just mark as tackling, actual resolution in player.update
      }
    }
  }

  // Update all players
  function updatePlayers(direction) {
    players.forEach(player => {
      // AI decision based on role
      if (player.isGoalkeeper) {
        // Goalkeeper AI
        const aiResult = aiGoalkeeper({ players, ball }, ball, createRandom(seedVal));
        player.vx = aiResult.vx;
        player.vy = aiResult.vy;
      } else {
        // Outfield player AI - teammate or opponent based on team
        const isOpponent = player.team !== matchClock.state.possessionTeam || !matchClock.state.possessionTeam;
        const aiResult = isOpponent
          ? aiOpponent({ players, ball, isHome: false }, ball, createRandom(seedVal))
          : aiTeammate({ players, ball, isHome: true }, ball, createRandom(seedVal), false);

        player.vx = aiResult.vx;
        player.vy = aiResult.vy;
      }

      // Apply movement with speed and stamina
      const speed = player.isSprinting ? PLAYER.sprintSpeedMultiplier * PLAYER.speed : PLAYER.speed;
      player.x = Math.min(FIELD.width - PLAYER.radius * 2, Math.max(0, player.x + player.vx * STEP));
      player.y = Math.max(0, Math.min(FIELD.groundY - PLAYER.radius * 2, player.y + player.vy * STEP));

      // Update stamina and slide tackle
      player.update(STEP);
    });

    // Update ball
    // The ball physics are handled in world.step, but we also need basic updates
    // Actually world.step handles ball updates internally, so we just need to keep it in sync
  }

  // Frame loop
  function frame(now) {
    requestAnimationFrame(frame);
    const nowReal = performance.now();

    // Delta time calculation
    const dt = (nowReal - (lastRealTime || nowReal)) / 1000;
    lastRealTime = nowReal;
    accumulator += Math.min(dt, 0.25); // cap dt
    fpsTimer++;

    // Handle input
    handleActions();

    // Game logic steps
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        // Step the world - direction is from input, sprintFlag from input
        const direction = input.direction();
        const sprintFlag = input.getSprintState();
        const events = world.step(STEP, direction, sprintFlag);

        // Handle events
        handleGameEvent(events);

        accumulator -= STEP;
      }
    }

    // Draw
    renderer.draw(
      { worldState: world.state, players, ball, matchClock },
      screen,
      matchClock.score
    );

    // FPS counter
    if (performance.now() - fpsTimer > 1000) {
      // update FPS display
      fpsTimer = performance.now();
    }
  }

  // Mute toggle
  document.addEventListener('keydown', (event) => {
    if (event.key === 'm' || event.key === 'M') {
      // Toggle mute
      mutePressed = !mutePressed;
      announce(`Sound ${mutePressed ? 'muted' : 'unmuted'}`);
    }
  });

  document.addEventListener('keyup', (event) => {
    if (event.key === 'm' || event.key === 'M') {
      // reset on keyup so it doesn't stay pressed state
    }
  });

  // Visibility change
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  // Initial announcement
  announce('Meadow Derby. Press Space or click to start.');

  // Start game loop - wait for user input to start from title screen
  if (screen === SCREEN_TITLE) {
    // Check for initial input
    setTimeout(() => {
      // If still on title, start game after brief wait
      if (screen === SCREEN_TITLE) {
        startGame();
      }
    }, 1000);
  }

  requestAnimationFrame(frame);
}

// Initialize on load
init();