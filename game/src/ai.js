// Meadow Derby — ai.js
// Teammate and opponent decision logic (chase/press/zone/return)
// Goalkeeper state machine

import { FIELD, PITCH, AI } from './config.js';
export const FIELD = FIELD;
export const PITCH = PITCH;
export const AI = AI;
export const createRandom = createRandom;

import { createRandom } from './random.js';

// Teammate AI: holds formation offsets and presses ball when in zone
export function aiTeammate(state, ball, random, isOpponent) {
  const player = state.players.find(p => p.id !== 0 && p.team === state.ball.team || state.isHome === !isOpponent);

  if (!player) return { vx: 0, vy: 0, action: 'hold' };

  // Vector to ball
  const dx = ball.x - player.x;
  const dy = ball.y - player.y;
  const distSq = dx * dx + dy * dy;

  // Chase decision: if ball is within chase radius
  const chaseRadius = AI.chaseRadius * (isOpponent ? 1.2 : 1.0);

  if (distSq < chaseRadius * chaseRadius) {
    // Press the ball - steer toward it with some leading
    const targetVx = dx * 0.1;
    const targetVy = dy * 0.1;

    // Also consider pressing zone - position between ball and goal
    const goalSide = isOpponent ? -1 : 1; // opponent's goal direction
    const pressZoneFactor = 0.3;

    return {
      vx: targetVx + (dx > 0 ? pressZoneFactor : -pressZoneFactor),
      vy: targetVy + (dy > 0 ? pressZoneFactor : -pressZoneFactor),
      action: 'press'
    };
  }

  // Return to formation offset relative to ball position
  const formationOffset = AI.formationOffset;

  // Calculate formation position based on ball side and player role
  const ballSide = dx > 0 ? 'right' : 'left';
  const formationOffsetX = ballSide === 'right' ? formationOffset : -formationOffset;
  const formationOffsetY = dy > 0 ? formationOffset * 0.5 : -formationOffset * 0.5;

  const targetX = ball.x + formationOffsetX;
  const targetY = ball.y + formationOffsetY;

  // Clamp to pitch bounds
  const clampedX = Math.max(0, Math.min(FIELD.width, targetX));
  const clampedY = Math.max(0, Math.min(FIELD.groundY, targetY));

  return {
    vx: (clampedX - player.x) * 0.05,
    vy: (clampedY - player.y) * 0.05,
    action: 'return'
  };
}

// Opponent AI: simple state machine - chase / press zone / return / goalkeeper
export function aiOpponent(state, ball, random) {
  const opponent = state.players.find(p => p.team !== state.ball.team && !p.isGoalkeeper);

  if (!opponent) return { vx: 0, vy: 0, action: 'hold' };

  const dx = ball.x - opponent.x;
  const dy = ball.y - opponent.y;
  const distSq = dx * dx + dy * dy;

  // Different behaviors based on distance and situation
  if (distSq < AI.pressZoneRadius * AI.pressZoneRadius) {
    // In press zone - actively press the ball
    const targetVx = dx * 0.15;
    const targetVy = dy * 0.15;

    // Occasional tackle decision
    if (random() < AI.tackleDecisionChance && distSq < AI.tackleRadius * AI.tackleRadius) {
      return { vx: 0, vy: 0, action: 'tackle' };
    }

    return { vx: targetVx, vy: targetVy, action: 'press' };
  }

  // Check if ball is in our defensive zone (near our goal)
  const ourGoalArea = opponent.team === 'FOXES' ? FIELD.groundY / 4 : FIELD.groundY * 3 / 4;
  const inDefensiveZone = Math.abs(opponent.y - ourGoalArea) < 150 && opponent.x > FIELD.width - 400;

  if (inDefensiveZone) {
    // Return to defensive position
    const targetX = FIELD.width - 200;
    const targetY = ourGoalArea;

    return {
      vx: (targetX - opponent.x) * 0.08,
      vy: (targetY - opponent.y) * 0.08,
      action: 'return'
    };
  }

  // General chase toward ball
  const targetVx = dx * 0.08;
  const targetVy = dy * 0.08;

  return { vx: targetVx, vy: targetVy, action: 'chase' };
}

// Goalkeeper AI - stays on line and moves to intercept shots
export function aiGoalkeeper(state, ball, random) {
  const keeper = state.players.find(p => p.isGoalkeeper);

  if (!keeper) return { vx: 0, vy: 0 };

  // Keeper position - anchored on goal line
  const goalLineX = keeper.team === 'FOXES' ? FIELD.width - 100 : 100;
  const goalCenterY = FIELD.groundY / 2;

  // Calculate where the ball will be when it reaches the goal line
  let interceptX = goalLineX;
  let interceptY = goalCenterY; // default: center of goal

  if (ball.vx !== 0 && ball.x !== ball.x) {
    // Simple prediction: time to reach goal line
    const dx = goalLineX - ball.x;
    const timeToGoal = dx / ball.vx;
    if (timeToGoal > 0 && timeToGoal < 5) {
      // Predict y position
      const predictedY = ball.y + ball.vy * timeToGoal;
      interceptY = Math.max(0, Math.min(FIELD.groundY, predictedY));
    }
  } else {
    interceptY = ball.y;
  }

  // Clamp to goal area
  interceptY = Math.max(PITCH.goalAreaHeight / 2, Math.min(FIELD.groundY - PITCH.goalAreaHeight / 2, interceptY));

  // Smooth movement toward intercept position with reaction delay
  const targetVx = (interceptX - keeper.x) * 0.1;
  const targetVy = (interceptY - keeper.y) * 0.1;

  // Max speed
  const speed = Math.hypot(targetVx, targetVy);
  const maxSpeed = 400;
  const finalVx = (targetVx / speed) * Math.min(speed, maxSpeed);
  const finalVy = (targetVy / speed) * Math.min(speed, maxSpeed);

  return { vx: finalVx, vy: finalVy, action: 'intercept' };
}