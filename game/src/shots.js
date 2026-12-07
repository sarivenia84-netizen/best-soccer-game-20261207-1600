// Meadow Derby — shots.js
// Deterministic staged states for screenshots
// URL query params ?shot=start|play|end&seed=N put the game into a deterministic staged state

import { FIELD, STEP } from './config.js';
import { EVENT_OVER, EVENT_HIT, EVENT_COIN } from './world.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_HALF_TIME } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 50;
const END_LIMIT_SECONDS = 600;

/**
 * How far ahead, in seconds, the autopilot checks each way it could move.
 */
const HORIZON_PLAY = 1.5;
const HORIZON_END = 0.5;
const SAMPLE = 1 / 30;

/** Extra room, each side, it keeps between the player and a ball. */
const MARGIN = 20;

/** Of the safe ways to move, the one toward the ball (or centre); else the one that is hit last. */
function autopilot(state, horizon, ball) {
  const player = state.players.find(p => !p.isGoalkeeper);
  if (!player) return 0;

  const dx = ball.x - player.x;
  const dy = ball.y - player.y;
  const dist = Math.sqrt(dx * dx + dy * dy);

  // Target: move toward ball if within range, otherwise center
  let targetDir = 0;
  if (dist > MARGIN) {
    targetDir = dx > 0 ? 1 : -1;
  }

  // Check if moving in this direction would hit another player
  let best = targetDir;
  let bestTime = horizon;

  // Try left and right
  for (const direction of [-1, 1]) {
    const checkX = Math.min(FIELD.width - PLAYER.radius, Math.max(0, player.x + direction * PLAYER.speed * horizon));
    let hit = false;
    
    // Check collision with other players
    for (const other of state.players) {
      if (other.id === player.id || other.isGoalkeeper) continue;
      const otherDx = other.x - checkX;
      const otherDy = other.y - (player.y + PLAYER.radius / 2);
      const otherDistSq = otherDx * otherDx + otherDy * otherDy;
      if (otherDistSq < (PLAYER.radius * 2) * (PLAYER.radius * 2)) {
        hit = true;
        break;
      }
    }
    
    // Check collision with ball
    const ballDx = ball.x - checkX;
    const ballDy = ball.y - (player.y + PLAYER.radius / 2);
    const ballDistSq = ballDx * ballDx + ballDy * ballDistSq;
    if (ballDistSq < (PLAYER.radius + BALL.radius) * (PLAYER.radius + BALL.radius)) {
      hit = true;
    }
    
    if (!hit) {
      const time = timeToHit(state, direction, horizon);
      if (time > bestTime) {
        bestTime = time;
        best = direction;
      }
    }
  }

  return best;
}

/** Of the safe ways to move, the one toward the ball; else the one that is hit last. */
function timeToHit(state, direction, horizon) {
  const player = state.players.find(p => !p.isGoalkeeper);
  if (!player) return Infinity;

  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - PLAYER.radius, Math.max(0, player.x + direction * PLAYER.speed * t));
    
    // Check ball position
    const ballDx = ball.x - x;
    const ballDy = ball.y - (player.y + PLAYER.radius / 2);
    const ballDistSq = ballDx * ballDx + ballDy * ballDy;
    if (ballDistSq < (PLAYER.radius + BALL.radius) * (PLAYER.radius + BALL.radius)) return t;
    
    // Check other players
    for (const other of state.players) {
      if (other.id === player.id || other.isGoalkeeper) continue;
      const otherDx = other.x - x;
      const otherDy = other.y - (player.y + PLAYER.radius / 2);
      const otherDistSq = otherDx * otherDx + otherDy * otherDy;
      if (otherDistSq < (PLAYER.radius + PLAYER.radius) * (PLAYER.radius + PLAYER.radius)) return t;
    }
  }
  return Infinity;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world, ball) {
  world.reset();
  
  // Reset ball position
  ball.reset();
  
  if (name !== 'play' && name !== 'end') {
    // Start scene: just before kick-off with full pitch visible
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, 0, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  
  for (let index = 0; index < limit / STEP; index += 1) {
    // Get autopilot direction based on ball position
    const direction = autopilot(world.state, horizon, ball);
    const events = world.step(STEP, direction, false);
    if (world.state.lives === 0) break;
  }
  
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}