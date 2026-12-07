// Meadow Derby — world.js
// Match world: two teams of 5, ball, possession, state machine
// step(dt, direction, sprintFlag) returns events bitmask

import { FIELD, STEP } from './config.js';
export const FIELD = FIELD;
export const STEP = STEP;
import { createPlayer } from './players.js';
export const createPlayer = createPlayer;
import { createBall } from './ball.js';
export const createBall = createBall;
import { PENALTY_AREA_TOP, PENALTY_AREA_BOTTOM, GOAL_TOP, GOAL_BOTTOM } from './pitch.js';
export const PENALTY_AREA_TOP = PENALTY_AREA_TOP;
export const PENALTY_AREA_BOTTOM = PENALTY_AREA_BOTTOM;
export const GOAL_TOP = GOAL_TOP;
export const GOAL_BOTTOM = GOAL_BOTTOM;
import { aiGoalkeeper, aiTeammate, aiOpponent } from './ai.js';
export const aiGoalkeeper = aiGoalkeeper;
export const aiTeammate = aiTeammate;
export const aiOpponent = aiOpponent;

// Event flags (bitmask)
export const EVENT = {
  NONE: 0,
  GOAL: 1,       // a goal was scored
  HALF_TIME: 2,  // half time reached
  FULL_TIME: 4   // full time reached
};

// State machine states
export const WORLD_STATE = {
  KICKOFF: 'kickoff',
  PLAY: 'play',
  GOAL_BANNER: 'goal_banner',
  HALF_TIME: 'half_time',
  FULL_TIME: 'full_time'
};

export function createWorld(random) {
  // Create 10 outfield players (5 per team) + 2 goalkeepers
  // Team 1: Meadow Foxes (IDs 1-5, GK at position 0 conceptually)
  // Team 2: Creek Otters (IDs 6-10)
  const players = [];
  const teamNames = ['FOXES', 'OTTERS'];

  for (let teamIdx = 0; teamIdx < 2; teamIdx++) {
    const team = teamNames[teamIdx];

    // Goalkeeper (ID 0 per team convention - but we use createPlayer(0, team))
    const gk = createPlayer(0, team, {
      x: teamIdx === 0 ? FIELD.width - 80 : 80,
      y: FIELD.groundY / 2
    });
    players.push(gk);

    // 5 outfield players per team
    for (let i = 1; i <= 5; i++) {
      const player = createPlayer(i, team, { x: 0, y: 0 });
      players.push(player);
    }
  }

  // Ball
  const ball = createBall(FIELD.width / 2, FIELD.groundY / 2);

  // State
  let worldState = WORLD_STATE.KICKOFF;
  let elapsedGameSeconds = 0;
  let matchMinutes = 0;
  let half = 1; // 1 or 2
  let score = { FOXES: 0, OTTERS: 0 };
  let lastGoalTime = 0;
  let possessionPlayerId = null; // player ID with possession, null = none
  let controlledPlayerId = null; // player currently controlled by human
  let kickoffTeam = 'FOXES'; // which team has kick-off
  let events = EVENT.NONE;
  let goalBannerTimer = 0;
  let halfTimeTimer = 0;

  // Reset all player positions and state
  function resetPlayers() {
    players.forEach(p => {
      p.vx = 0;
      p.vy = 0;
      p.stamina = 100;
      p.isSprinting = false;
      p.possession = false;

      // Reset to starting positions
      if (p.isGoalkeeper) {
        p.x = p.team === 'FOXES' ? FIELD.width - 80 : 80;
        p.y = FIELD.groundY / 2;
      } else {
        // Outfield: position based on team and player number
        const formIdx = p.id - 1; // 0-4 for outfield 1-5
        if (p.team === 'FOXES') {
          // Foxes: spread across their attacking half
          p.x = 200 + formIdx * 100;
          p.y = FIELD.groundY - 80;
        } else {
          // Otters: spread across their attacking half
          p.x = 1000 - formIdx * 100;
          p.y = 80;
        }
      }
    });
  }

  // Reset ball to center
  function resetBall() {
    ball.x = FIELD.width / 2;
    ball.y = FIELD.groundY / 2;
    ball.vx = 0;
    ball.vy = 0;
    ball.grounded = true;
    ball.possession = null;
    possessionPlayerId = null;
  }

  // Update AI for all outfield players
  function updateAI() {
    const foxies = players.filter(p => p.team === 'FOXES' && !p.isGoalkeeper);
    const otters = players.filter(p => p.team === 'OTTERS' && !p.isGoalkeeper);

    // AI for each outfield player
    players.forEach(p => {
      if (p.isGoalkeeper) {
        // Goalkeeper AI
        const keeperState = { players, ball };
        const aiResult = aiGoalkeeper(keeperState, ball, random);
        p.vx = aiResult.vx;
        p.vy = aiResult.vy;
      } else if (p.team === 'FOXES') {
        // Foxes outfield - use aiTeammate (cooperative)
        const aiResult = aiTeammate({ players, ball, isHome: true }, ball, random, false);
        p.vx = aiResult.vx;
        p.vy = aiResult.vy;
      } else {
        // Otters outfield - use aiOpponent
        const aiResult = aiOpponent({ players, ball, isHome: false }, ball, random);
        p.vx = aiResult.vx;
        p.vy = aiResult.vy;
      }
    });
  }

  // Update ball physics for one step
  function updateBallPhysics(dt) {
    // Friction when grounded
    if (ball.grounded) {
      const friction = BALL.friction;
      ball.vx *= friction;
      ball.vy *= friction;
      if (Math.abs(ball.vx) < 0.5 && Math.abs(ball.vy) < 0.5) {
        ball.vx = 0;
        ball.vy = 0;
        ball.grounded = true;
      }
    }

    // Gravity when not grounded
    if (!ball.grounded) {
      ball.vy += 0.3 * dt;
    }

    // Position update
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    // Wall bounce - left/right
    if (ball.x - ball.radius < 0) {
      ball.x = ball.radius;
      ball.vx = -ball.vx * 0.8;
    }
    if (ball.x + ball.radius > FIELD.width) {
      ball.x = FIELD.width - ball.radius;
      ball.vx = -ball.vx * 0.8;
    }

    // Wall bounce - top (before ground line)
    if (ball.y - ball.radius < 0) {
      ball.y = ball.radius;
      ball.vy = -ball.vy * 0.8;
    }

    // Ground collision
    if (ball.y + ball.radius > FIELD.groundY) {
      ball.y = FIELD.groundY - ball.radius;
      ball.vy = -ball.vy * BALL.restitution;
      ball.vx *= 0.9;
      ball.grounded = true;
    }
  }

  // Check possession and player-ball collisions
  function checkPossession() {
    // Check each outfield player against the ball
    for (const player of players) {
      if (player.isGoalkeeper) continue;

      const dx = ball.x - player.x;
      const dy = ball.y - player.y;
      const distSq = dx * dx + dy * dy;
      const minDist = PLAYER.radius + BALL.radius;

      if (distSq < minDist * minDist) {
        // Player is close to ball
        if (player.stamina > 10 && !ball.possession) {
          // Gain possession
          ball.possession = true;
          possessionPlayerId = player.id;
          player.possession = true;

          // Dribble: ball moves with player
          ball.x = player.x;
          ball.y = player.y - PLAYER.radius - BALL.radius;
        }
      }
    }
  }

  // Check if ball is in goal area
  function checkGoal() {
    // Check top goal (Foxes' goal at top)
    // GOAL_TOP: x=(1280-200)/2=540, y=goalAreaHeight/2 - goalHeight/2, width=200, height=120
    // Actually from pitch.js: GOAL_TOP = { x: (FIELD.width - PITCH.goalWidth)/2, y: PITCH.goalAreaHeight/2 - PITCH.goalHeight/2, width: PITCH.goalWidth, height: PITCH.goalHeight }
    // = { x: 540, y: 60 - 60, width: 200, height: 120 } = { x: 540, y: 0, width: 200, height: 120 }
    // Wait, that puts the top goal at y=0 which is the top of the pitch. Let me use the pitch definitions.

    // Actually, from pitch.js:
    // GOAL_TOP = { x: (FIELD.width - PITCH.goalWidth)/2, y: PITCH.goalAreaHeight/2 - PITCH.goalHeight/2, width: PITCH.goalWidth, height: PITCH.goalHeight }
    // With goalWidth=200, goalHeight=120, goalAreaHeight=120:
    //   x = (1280-200)/2 = 540
    //   y = 120/2 - 120/2 = 0
    //   width = 200, height = 120
    // So top goal spans x: 540-740, y: 0-120 (at the very top of the pitch)

    // GOAL_BOTTOM = { x: (FIELD.width - PITCH.goalWidth)/2, y: FIELD.groundY - PITCH.goalAreaHeight + PITCH.goalAreaHeight/2 - PITCH.goalHeight/2, ... }
    // = { x: 540, y: 600 - 120 + 60 - 60, width: 200, height: 120 }
    // = { x: 540, y: 480, width: 200, height: 120 }
    // So bottom goal spans x: 540-740, y: 480-600 (at the bottom)

    // Check top goal (Foxes scoring - the ball goes INTO the top goal from playing area)
    // The playing area is above groundY (600), so top goal is at y 0-120
    // Bottom goal is at y 480-600

    let goalScored = null; // 'FOXES' or 'OTTERS'

    // Check top goal - ball x must be in goal area, y must be in goal area
    const ballInTopGoal = ball.x > 540 && ball.x < 740 && ball.y > 0 && ball.y < 120;
    const ballInBottomGoal = ball.x > 540 && ball.x < 740 && ball.y > 480 && ball.y < 600;

    if (ballInTopGoal) {
      // Ball in top goal - Otters scored (attacking down toward top)
      goalScored = 'OTTERS';
    }
    if (ballInBottomGoal) {
      // Ball in bottom goal - Foxes scored (attacking up toward bottom)
      goalScored = 'FOXES';
    }

    if (goalScored) {
      score[goalScored] += 1;
      lastGoalTime = elapsedGameSeconds;
      events |= EVENT.GOAL;

      // Transition to goal banner state
      worldState = WORLD_STATE.GOAL_BANNER;
      goalBannerTimer = 0;

      // Check for full time
      // Match is 90 minutes game time = 90 real seconds (1 real sec = 1 game minute)
      if (matchMinutes >= 90 && worldState !== WORLD_STATE.FULL_TIME) {
        worldState = WORLD_STATE.FULL_TIME;
        events |= EVENT.FULL_TIME;
      }
    }

    return goalScored;
  }

  // Advance state machine
  function advanceStateMachine(dt) {
    switch (worldState) {
      case WORLD_STATE.KICKOFF:
        // Set up for kickoff - just transition to play
        worldState = WORLD_STATE.PLAY;
        break;

      case WORLD_STATE.GOAL_BANNER:
        goalBannerTimer += dt;
        if (goalBannerTimer >= 2) {
          // Return to kickoff after goal banner
          worldState = WORLD_STATE.KICKOFF;
          // The team that conceded gets the kickoff
          kickoffTeam = score.FOXES > score.OTTERS ? 'OTTERS' : 'FOXES';
          goalBannerTimer = 0;
        }
        break;

      case WORLD_STATE.HALF_TIME:
        halfTimeTimer += dt;
        // Halftime lasts 2 real seconds (or should be 15 min game time)
        // For demo, use 2 seconds, but advance half
        if (halfTimeTimer >= 2) {
          worldState = WORLD_STATE.KICKOFF;
          half = 2;
          halfTimeTimer = 0;
          events |= EVENT.HALF_TIME;
          // Teams swap ends - flip all player x positions
          players.forEach(p => {
            p.x = FIELD.width - p.x;
          });
        }
        break;

      case WORLD_STATE.FULL_TIME:
        // Game over - no transitions
        break;
    }
  }

  // Reset to initial state
  function reset() {
    worldState = WORLD_STATE.KICKOFF;
    elapsedGameSeconds = 0;
    matchMinutes = 0;
    half = 1;
    score = { FOXES: 0, OTTERS: 0 };
    lastGoalTime = 0;
    possessionPlayerId = null;
    kickoffTeam = 'FOXES';
    events = EVENT.NONE;
    goalBannerTimer = 0;
    halfTimeTimer = 0;

    resetPlayers();
    resetBall();
  }

  // Main step function: step(dt, direction, sprintFlag) -> events
  function step(dt, direction, sprintFlag) {
    // Advance game time
    elapsedGameSeconds += dt;
    matchMinutes = Math.floor(elapsedGameSeconds / 60); // 1 real sec = 1 game minute

    let events = EVENT.NONE;

    // Update controlled player input
    if (controlledPlayerId !== null && worldState === WORLD_STATE.PLAY) {
      const player = players[controlledPlayerId];
      const speed = sprintFlag && player.stamina > 0
        ? PLAYER.sprintSpeedMultiplier * PLAYER.speed
        : PLAYER.speed;

      // Apply direction movement
      player.vx = direction * speed * STEP;
      player.x = Math.max(0, Math.min(FIELD.width - PLAYER.radius * 2, player.x + player.vx * STEP));
    }

    // Update AI for all players
    updateAI();

    // Update ball physics
    updateBallPhysics(dt);

    // Check possession
    checkPossession();

    // Check for goals
    checkGoal();

    // Advance state machine
    advanceStateMachine(dt);

    // Store events
    events_ = events; // accessible via world.events
    return events;
  }

  // Make controlled player available for input handling
  // The last outfield player of the team in possession (or first fox if none) is controllable
  // Actually, we track controlledPlayerId externally in main.js

  reset();
  return {
    state: {
      worldState,
      elapsedGameSeconds,
      matchMinutes,
      half,
      score,
      lastGoalTime,
      possessionPlayerId,
      controlledPlayerId,
      kickoffTeam,
      events
    },
    step
  };
}