// Meadow Derby — shots.js
// Deterministic staged states for screenshots
// URL query params ?shot=start|play|end&seed=N put the game into a deterministic staged state

import { FIELD, STEP } from './config.js';
import { SCREEN_PLAY, SCREEN_FULL_TIME } from './render.js';
import { EVENT } from './world.js';
import { matchClock } from './rules.js';

export function stageShot(name, world, ball) {
  // Deterministic placement uses the seed from createWorld's random
  // We use fixed formation slots with small seeded jitter based on name hash
  const seed = world.state.elapsedGameSeconds | 0;
  const hash = (str) => {
    let h = seed;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) - h + str.charCodeAt(i)) | 0;
    }
    return h;
  };

  // Player formation slots (x, y) relative to their half
  // FOXES attack left-to-right (bottom), OTTERS attack right-to-left (top)
  const formation = {
    FOXES: {
      gk: { x: FIELD.width - 80, y: FIELD.groundY / 2 },
      outfield: [
        { x: 200, y: FIELD.groundY - 80 },   // #1
        { x: 300, y: FIELD.groundY - 80 },   // #2
        { x: 400, y: FIELD.groundY - 80 },   // #3 (center)
        { x: 500, y: FIELD.groundY - 80 },   // #4
        { x: 600, y: FIELD.groundY - 80 },   // #5
      ],
    },
    OTTERS: {
      gk: { x: 80, y: FIELD.groundY / 2 },
      outfield: [
        { x: 1000, y: 80 },      // #1
        { x: 900, y: 80 },       // #2
        { x: 800, y: 80 },       // #3 (center)
        { x: 700, y: 80 },       // #4
        { x: 600, y: 80 },       // #5
      ],
    },
  };

  // Apply small seeded jitter to a position
  const jitter = (px, py, id) => {
    const h = Math.abs(hash(`${name}-${id}`)) % 101 / 100; // 0-1.01 range
    const dx = (h - 0.5) * 20; // -10 to +10
    const dy = (h - 0.5) * 20;
    return { x: px + dx, y: py + dy };
  };

  // Reset world state to kickoff
  world.state.worldState = 'kickoff';
  world.state.elapsedGameSeconds = 0;
  world.state.matchMinutes = 0;
  world.state.half = 1;
  world.state.score = { FOXES: 0, OTTERS: 0 };
  world.state.lastGoalTime = 0;
  world.state.possessionPlayerId = null;
  world.state.controlledPlayerId = null;
  world.state.kickoffTeam = 'FOXES';
  world.state.events = EVENT.NONE;

  // Reset all players to starting positions
  world.players.forEach(p => {
    p.vx = 0;
    p.vy = 0;
    p.stamina = 100;
    p.isSprinting = false;
    p.possession = false;

    if (p.isGoalkeeper) {
      p.x = p.team === 'FOXES' ? FIELD.width - 80 : 80;
      p.y = FIELD.groundY / 2;
    } else {
      const formIdx = p.id - 1;
      if (p.team === 'FOXES') {
        const base = formation.FOXES.outfield[formIdx];
        Object.assign(p, jitter(base.x, base.y, p.id));
      } else {
        const base = formation.OTTERS.outfield[formIdx];
        Object.assign(p, jitter(base.x, base.y, p.id));
      }
    }
  });

  // Reset ball to centre spot
  ball.x = FIELD.width / 2;
  ball.y = FIELD.groundY / 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.grounded = true;
  ball.possession = null;

  let screen;
  let best;

  if (name === 'start') {
    // Start: pre-kick-off — ball at centre spot, both teams in their own halves in formation, score 0-0, clock 00', kickoff state
    screen = SCREEN_PLAY;
    // World state already set to kickoff above
    matchClock.score = { FOXES: 0, OTTERS: 0 };
    matchClock.elapsedGameSeconds = 0;
    best = { score: { FOXES: 0, OTTERS: 0 }, minutes: 0 };
  } else if (name === 'play') {
    // Play: mid-match action near the opposition (top) box — ball mid-flight toward the box, score 2-1 FOXES, clock 63', players spread in plausible positions with attackers near the box; screen 'play'
    screen = SCREEN_PLAY;
    world.state.worldState = 'play';
    world.state.elapsedGameSeconds = 63 * 60; // 63 minutes in game seconds
    world.state.matchMinutes = 63;
    world.state.score = { FOXES: 2, OTTERS: 1 };

    // Thread matchClock singleton so HUD reads correct score/time
    matchClock.score = { FOXES: 2, OTTERS: 1 };
    matchClock.elapsedGameSeconds = 63 * 60;

    // Place players: attackers near top box, defenders deeper
    world.players.forEach(p => {
      if (p.isGoalkeeper) {
        // Keep keepers in position
        p.x = p.team === 'FOXES' ? FIELD.width - 80 : 80;
        p.y = FIELD.groundY / 2;
      } else if (p.team === 'FOXES') {
        // Foxes attackers near opposition (top) box
        const formIdx = p.id - 1;
        if (formIdx === 2) {
          // Center attacker near box
          p.x = 640; // top box center x
          p.y = 200; // near top penalty area
        } else {
          // Wide attackers
          p.x = 350 + formIdx * 70;
          p.y = 200;
        }
      } else {
        // Otters defenders
        const formIdx = p.id - 1;
        if (formIdx === 2) {
          // Center defender
          p.x = 640;
          p.y = 500;
        } else {
          p.x = 500 + (formIdx - 1) * 50;
          p.y = 500;
        }
      }
    });

    // Ball mid-flight toward top box
    ball.vx = 150;
    ball.vy = -50;
    ball.x = 600;
    ball.y = 300;

    best = { score: { FOXES: 2, OTTERS: 1 }, minutes: 63 };
  } else if (name === 'end') {
    // End: full-time — score 3-2 FOXES, clock 90', screen 'over' (so the FULL TIME banner and final score render)
    screen = SCREEN_FULL_TIME;
    world.state.worldState = 'full_time';
    world.state.elapsedGameSeconds = 90 * 60; // 90 minutes in game seconds
    world.state.matchMinutes = 90;
    world.state.score = { FOXES: 3, OTTERS: 2 };

    // Thread matchClock singleton so HUD reads correct score/time
    matchClock.score = { FOXES: 3, OTTERS: 2 };
    matchClock.elapsedGameSeconds = 90 * 60;

    // Place players for full-time formation
    world.players.forEach(p => {
      if (p.isGoalkeeper) {
        p.x = p.team === 'FOXES' ? FIELD.width - 80 : 80;
        p.y = FIELD.groundY / 2;
      } else if (p.team === 'FOXES') {
        // Foxes outfield - attacking formation
        const formIdx = p.id - 1;
        p.x = 200 + formIdx * 100;
        p.y = FIELD.groundY - 80;
      } else {
        // Otters outfield - defensive formation
        const formIdx = p.id - 1;
        p.x = 1000 - formIdx * 100;
        p.y = 80;
      }
    });

    // Ball at center spot after full time
    ball.x = FIELD.width / 2;
    ball.y = FIELD.groundY / 2;
    ball.vx = 0;
    ball.vy = 0;
    ball.grounded = true;

    best = { score: { FOXES: 3, OTTERS: 2 }, minutes: 90 };
  }

  return { screen, best };
}