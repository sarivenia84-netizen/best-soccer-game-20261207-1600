// Meadow Derby — ai.js
// Teammate and opponent decision logic (chase/press/zone/return)
// Goalkeeper state machine

import { PITCH, AI, FIELD } from './config.js';
import { createRandom } from './random.js';

// Teammate AI: holds formation offsets and presses ball when in zone
export function aiTeammate(state, ball, random, isOpponent) {
  const player = state.players.find(p => p.id !== 0 && p.team === state.ball.team || state.isHome === !isOpponent);

  if (!player) return { vx: 0, vy: 0, action: 'hold' };

  // Vector to ball
  const dx = ball.x - player.x;
  const dy = ball.y - player.y;
  const dist = Math.sqrt(dx * dx + dy * dy) || 1;

  // Normalize and apply chase speed
  const chaseSpeed = 300;
  const nx = (dx / dist) * chaseSpeed;
  const ny = (dy / dist) * chaseSpeed;

  // Intercept if closing fast enough
  const relativeVx = player.vx - 0;
  const relativeVy = player.vy - 0;
  const dot = nx * relativeVx + ny * relativeVy;

  if (dot > 100) {
    // Player is chasing ball, apply interception logic
    return { vx: nx * 0.8, vy: ny * 0.8, action: 'chase' };
  }

  return { vx: 0, vy: 0, action: 'hold' };
}

// Opponent AI: simple chase behavior
export function aiOpponent(state, ball, random) {
  const player = state.players.find(p => p.team !== state.ball.team);

  if (!player) return { vx: 0, vy: 0 };

  // Vector to ball
  const dx = ball.x - player.x;
  const dy = ball.y - player.y;
  const dist = Math.sqrt(dx * dx + dy * dy) || 1;

  // Chase speed
  const chaseSpeed = 250;
  const nx = (dx / dist) * chaseSpeed;
  const ny = (dy / dist) * chaseSpeed;

  return { vx: nx, vy: ny };
}

// Goalkeeper AI: position between ball and goal
export function aiGoalkeeper(state, ball, random) {
  const player = state.players.find(p => p.isGoalkeeper);

  if (!player) return { vx: 0, vy: 0 };

  // Goal position based on team
  const goalX = player.team === 'FOXES' ? 20 : FIELD.width - 20;
  const goalCenterY = FIELD.groundY / 2;

  // Vector based on ball position
  const ballX = ball.x;
  const ballY = ball.y;

  // Target position: somewhere between ball and goal center
  const targetX = (ballX + goalX) / 2;
  const targetY = (ballY + goalCenterY) / 2;

  // Simple movement toward target
  const speed = 200;
  const targetDx = targetX - player.x;
  const targetDy = targetY - player.y;
  const dist = Math.sqrt(targetDx * targetDx + targetDy * targetDy) || 1;

  return { vx: (targetDx / dist) * speed, vy: (targetDy / dist) * speed };
}
