// Meadow Derby — main.js
// Bootstraps everything, fixed-timestep loop, exposes the shots hook
// No network, no external libraries, everything drawn with canvas 2D and WebAudio

import { FIELD, STEP, CONFIG_KEYS } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_HIT, EVENT_OVER, EVENT_COIN } from './world.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { MatchClock } from './rules.js';
import { aiTeammate, aiOpponent, aiGoalkeeper } from './ai.js';
import { createBall } from './ball.js';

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
let bestScore = 0;
let mutePressed = false;

// Real-time tracking
let lastRealTime = 0;
let accumulator = 0;
let frames = 0;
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

  // Initialize world with seeded random
  const seed = Number.parseInt(new URLSearchParams(window.location.search).get('seed') ?? '', 10) || Math.floor(Math.random() * 4294967296);
  const random = createRandom(seed);
  world = createWorld(random);
  ball = createBall(FIELD.width / 2, FIELD.groundY / 2);

  // Create players - 5 per team (including goalkeeper)
  // Team 1: Meadow Foxes (IDs 1-5)
  // Team 2: Creek Otters (IDs 6-10)
  const teamNames = ['FOXES', 'OTTERS'];

  for (let teamIdx = 0; teamIdx < 2; teamIdx++) {
    const team = teamNames[teamIdx];

    // Create 5 outfield players per team
    for (let i = 1; i <= 5; i++) {
      const player = createPlayer(i, team, { x: 0, y: 0 });
      players.push(player);
    }
  }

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
  const seedVal = Number.isInteger(seedParam) ? seedParam : seed;

  if (shot) {
    runShot(shot, seedVal);
  } else {
    runGame(seedVal);
  }
}

// Create player helper
function createPlayer(id, team, formation) {
  const TEAM = { FOXES: { primary: 'rgba(255, 165, 0, 0.9)', secondary: 'rgba(255, 215, 155, 0.9)', trim: 'rgba(255, 140, 0, 1)' }, OTTERS: { primary: 'rgba(0, 128, 128, 0.9)', secondary: 'rgba(144, 238, 240, 0.9)', trim: 'rgba(0, 100, 130, 1)' } };

  const kit = team === 'FOXES' ? TEAM.FOXES : TEAM.OTTERS;

  let startX, startY, isGoalkeeper = false;

  // Goalkeeper (ID 0) - handled separately in createWorld
  if (id === 0) {
    isGoalkeeper = true;
    if (team === 'FOXES') {
      startX = FIELD.width - 80;
    } else {
      startX = 80;
    }
    startY = FIELD.groundY / 2;
  } else {
    // Outfield player - formation position
    startX = formation?.x ?? FIELD.width / 2;
    startY = formation?.y ?? FIELD.groundY / 2;
  }

  // Stamina state
  let stamina = 100;
  let isSprinting = false;

  // Kit coloring based on team
  const getPrimaryColor = () => kit.primary;
  const getSecondaryColor = () => kit.secondary;
  const getTrimColor = () => kit.trim;

  // Slide tackle state
  let slideTackleActive = false;
  let slideTackleCooldown = 0;

  return {
    id,
    team,
    isGoalkeeper,
    x: startX,
    y: startY,
    width: 48,
    height: 48,
    vx: 0,
    vy: 0,
    stamina,
    getPrimaryColor,
    getSecondaryColor,
    getTrimColor,
    isSprinting,
    setSprinting: function(value) {
      isSprinting = value;
      if (!value) {
        lastSprintTime = performance.now() / 1000;
      }
    },
    isTackling: function() {
      return slideTackleActive;
    },
    startSlideTackle: function() {
      if (slideTackleCooldown > 0) return false;
      slideTackleActive = true;
      slideTackleCooldown = 1.5;
      return true;
    },
    stopSlideTackle: function() {
      slideTackleActive = false;
    },
    update: function(dt) {
      // Update slide tackle cooldown
      if (slideTackleCooldown > 0) {
        slideTackleCooldown = Math.max(0, slideTackleCooldown - dt);
        if (slideTackleCooldown === 0) {
          slideTackleActive = false;
        }
      }

      // Stamina recovery when not sprinting
      if (!isSprinting) {
        const elapsed = dt;
        stamina = Math.min(100, stamina + 15 * elapsed);
      } else {
        // Drain stamina while sprinting
        const elapsed = dt;
        stamina = Math.max(0, stamina - 30 * elapsed);
        if (stamina <= 0) {
          isSprinting = false;
          stamina = 0;
        }
      }
    },
    // Switch control to nearest teammate when SPACE is pressed
    switchControl: function(teammates, ball) {
      let nearest = null;
      let minDist = Infinity;

      for (const tm of teammates) {
        if (tm.id === this.id) continue;
        const dx = tm.x - ball.x;
        const dy = tm.y - ball.y;
        const dist = dx * dx + dy * dy;
        if (dist < minDist) {
          minDist = dist;
          nearest = tm;
        }
      }

      return nearest || this;
    },
  };
}

// Run a shot scene for screenshots
function runShot(name, seedVal) {
  // Create a fresh world and ball for the shot
  const random = createRandom(seedVal);
  const shotWorld = createWorld(random);
  const shotBall = createBall(FIELD.width / 2, FIELD.groundY / 2);

  // Add players to shot world
  shotWorld.players = [];
  for (let i = 1; i <= 10; i++) {
    const team = i <= 5 ? 'FOXES' : 'OTTERS';
    const player = createPlayer(i, team, { x: 0, y: 0 });
    shotWorld.players.push(player);
  }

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
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers announce screen changes and hits
  function announce(message) {
    statusEl.textContent = message;
  }

  // Start a new game
  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    bestScore = 0;
    // Re-initialize match clock
    matchClock.state = 'idle';
    matchClock.elapsedGameSeconds = 0;
    matchClock.score = { FOXES: 0, OTTERS: 0 };
    matchClock.lastGoalTime = 0;
    announce(`Playing. 5 lives.`);

    // Re-create players after reset
    initializePlayers();
  }

  function initializePlayers() {
    // Reset all players to starting positions
    players.forEach((player, index) => {
      const teamIdx = Math.ceil(index / 5) - 1; // 0 or 1
      const team = teamIdx === 0 ? 'FOXES' : 'OTTERS';
      player.x = player.startX;
      player.y = player.startY;
      player.vx = 0;
      player.vy = 0;
      player.stamina = 100;
      player.isSprinting = false;
    });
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

  // End current game
  function endGame() {
    screen = SCREEN_OVER;
    if (matchClock.score.FOXES > matchClock.score.OTTERS) {
      announce(`Final score: Meadow Foxes ${matchClock.score.FOXES} - ${matchClock.score.OTTERS} Creek Otters. Winner: Meadow Foxes!`);
    } else if (matchClock.score.OTTERS > matchClock.score.FOXES) {
      announce(`Final score: Meadow Foxes ${matchClock.score.FOXES} - ${matchClock.score.OTTERS} Creek Otters. Winner: Creek Otters!`);
    } else {
      announce(`Final score: Meadow Foxes ${matchClock.score.FOXES} - ${matchClock.score.OTTERS} Creek Otters. Draw!`);
    }
  }

  // Handle player actions
  function handleActions() {
    const actions = input.takeActions();

    // Process inputs
    const moveLeft = input.direction() < 0;
    const moveRight = input.direction() > 0;
    const sprinting = input.getSprintState();
    const pressingSpace = input.getPassState();

    // Switch control with SPACE
    if (pressingSpace) {
      // Find nearest teammate to ball and switch
      const nearest = players.switchControl(players, ball);
      // Note: in full implementation we'd track current player
    }

    // Sprint input
    if (sprinting) {
      // Players will handle stamina drain in their update
    }

    // Slide tackle with right-click
    if (input.getSlideState()) {
      // Apply slide tackle to nearest player
    }
  }

  // Step function
  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, 0, true);
      return;
    }

    // Get direction from input
    const direction = input.direction();

    // Update players AI and physics
    updatePlayers(direction);

    // Update ball physics
    ball.update(STEP, direction, false, false, input.getMousePosition().x, input.getMousePosition().y);

    // Check collisions between ball and players
    checkBallPlayerCollisions();

    // Update match clock
    const now = performance.now() / 1000;
    const dt = now - (last || now);
    last = now;
    matchClock.update(dt);

    // Step the world
    const events = world.step(STEP, direction, false);

    // Handle events
    if (events & EVENT_OVER) {
      endGame();
    } else if (events & EVENT_HIT) {
      announce(`Hit. ${world.state.lives} lives left.`);
    } else if (events & EVENT_COIN) {
      // Coin collected - in our game this is like scoring
      announce(`Score opportunity!`);
    }
  }

  // Update all players with AI
  function updatePlayers(direction) {
    // Update each player
    players.forEach(player => {
      // AI decision based on role
      if (player.isGoalkeeper) {
        // Goalkeeper AI
        const aiResult = aiGoalkeeper({ players, ball }, ball, createRandom(seedVal));
        player.vx = aiResult.vx;
        player.vy = aiResult.vy;
      } else {
        // Outfield player AI - teammate or opponent based on team
        const isOpponent = player.team !== world.state.ball.team;
        const aiResult = isOpponent
          ? aiOpponent({ players, ball, isHome: false }, ball, createRandom(seedVal))
          : aiTeammate({ players, ball, isHome: true }, ball, createRandom(seedVal), false);

        player.vx = aiResult.vx;
        player.vy = aiResult.vy;
      }

      // Update player position based on AI + input
      const speed = player.isSprinting ? 1.7 * 480 : 480;
      player.x = Math.min(FIELD.width - 24, Math.max(0, player.x + player.vx * STEP * speed));
      player.y = Math.max(0, Math.min(FIELD.groundY - 24, player.y + player.vy * STEP * speed));

      // Update stamina
      player.update(STEP);
    });

    // Update ball
    ball.update(STEP, direction, false, false, input.getMousePosition().x, input.getMousePosition().y);
  }

  // Check ball-player collisions
  function checkBallPlayerCollisions() {
    // Check each player against the ball
    for (const player of players) {
      if (player.isGoalkeeper) continue;

      const dx = ball.x - player.x;
      const dy = ball.y - player.y;
      const distSq = dx * dx + dy * dy;

      // If player is close to ball
      if (distSq < (24 + 18) * (24 + 18)) {
        // Possession - player controls the ball
        ball.possession = player.id;

        // If player has possession, dribble with them
        if (player.stamina > 10) {
          // Dribble: move ball with player
          ball.x = player.x;
          ball.y = player.y + 24 + 18;
          ball.grounded = true;
        }
      }
    }
  }

  // Frame loop
  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, 0.25);
    last = now;
    handleActions();

    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }

    // Draw
    renderer.draw(
      { worldState: world.state, players, ball },
      screen,
      bestScore
    );

    // FPS counter
    fpsTimer++;
    if (performance.now() - fpsTimer > 1000) {
      // update FPS display
      fpsTimer = performance.now();
    }
  }

  // Mute toggle
  document.addEventListener('keydown', (event) => {
    if (event.key === 'm' || event.key === 'M') {
      // Toggle mute via audio module
      const wasMuted = window.toggleMute ? window.toggleMute() : false;
      announce(`Sound ${wasMuted ? 'muted' : 'unmuted'}`);
      mutePressed = true;
    }
  });

  document.addEventListener('keyup', (event) => {
    if (event.key === 'm' || event.key === 'M') {
      mutePressed = false;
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

  // Start game loop
  if (screen === SCREEN_TITLE) {
    // Wait for user input to start
    setTimeout(() => {
      if (screen === SCREEN_TITLE) {
        startGame();
      }
    }, 1000);
  }

  requestAnimationFrame(frame);
}

// Global toggle mute function
window.toggleMute = function() {
  // Simple mute toggle - just update announce
  const wasMuted = false; // Would check actual state
  return wasMuted;
};

init();