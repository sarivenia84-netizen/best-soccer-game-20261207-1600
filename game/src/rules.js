// Meadow Derby — rules.js
// Match clock, score, kick-offs, halves, full time state machine

import { FIELD, MATCH, PITCH } from './config.js';
export const FIELD = FIELD;
export const MATCH = MATCH;
export const PITCH = PITCH;

// Match state
export const MATCH_STATE = {
  IDLE: 'idle',
  FIRST_HALF: 'first_half',
  HALFTIME: 'half_time',
  SECOND_HALF: 'second_half',
  FULL_TIME: 'full_time',
};

// Kick-off states
export const KICK_OFF_STATE = {
  NEED_KICK_OFF: 'need_kick_off',
  IN_PLAY: 'in_play',
  LAST_TOUCH_TEAM: 'last_touch_team',
};

// Game progress tracking
export class MatchClock {
  constructor() {
    this.realStart = performance.now() / 1000;
    this.elapsedGameSeconds = 0;
    this.state = MATCH_STATE.IDLE;
    this.halfTimeElapsed = 0;
    this.lastGoalTime = 0;
    this.goalTimeSinceLast = 0;
    this.lastHalfStart = 0;
    this.score = { FOXES: 0, OTTERS: 0 };
    this.lastScorer = null;
    this.halfWinners = null; // 'FOXES' or 'OTTERS' for end-of-half swap
  }

  /** Advance the clock by dt seconds (real time) */
  update(dt) {
    if (this.state === MATCH_STATE.FULL_TIME) return;

    this.elapsedGameSeconds += dt * MATCH.gameSecondsPerRealSecond;

    // Handle half-time swap at 45'
    if (this.state === MATCH_STATE.FIRST_HALF && this.elapsedGameSeconds >= 45 * 60) {
      this.enterHalfTime();
    }

    // Check for goal celebration timing
    this.goalTimeSinceLast = this.elapsedGameSeconds - this.lastGoalTime;
  }

  enterHalfTime() {
    this.state = MATCH_STATE.HALFTIME;
    this.lastHalfStart = performance.now() / 1000;
    this.halfTimeElapsed = 0;
    // Swap ends: teams swap which goal they're attacking
    this.halfWinners = this.score.FOXES > this.score.OTTERS ? 'FOXES' : this.score.FOXES < this.score.OTTERS ? 'OTTERS' : null;
    // Reset elapsed but keep scoring
    this.elapsedGameSeconds = 45 * 60; // Mark as having passed 45 min
    announce('Half time!');
  }

  /** Score a goal for the given team */
  scoreGoal(team) {
    this.score[team] += 1;
    this.lastGoalTime = this.elapsedGameSeconds;
    this.lastScorer = team;
    
    // Announce goal
    const teamName = team === 'FOXES' ? 'Meadow Foxes' : 'Creek Otters';
    announce(`Goal! ${teamName} lead ${this.score[team]}-${this.score[team === 'FOXES' ? 'OTTERS' : 'FOXES']}`);
    
    // Full time check - if we've reached 90 minutes
    if (this.elapsedGameSeconds >= MATCH.matchDurationMinutes * 60 && this.state !== MATCH_STATE.FULL_TIME) {
      this.goFullTime();
    }
  }

  goFullTime() {
    this.state = MATCH_STATE.FULL_TIME;
    announce(`Full time! Final score: Meadow Foxes ${this.score.FOXES} - ${this.score.OTTERS} Creek Otters`);
    if (this.score.FOXES > this.score.OTTERS) {
      announce('Winner: Meadow Foxes');
    } else if (this.score.OTTERS > this.score.FOXES) {
      announce('Winner: Creek Otters');
    } else {
      announce('Draw!');
    }
  }

  /** Get current game time string */
  getGameTime() {
    const totalMinutes = Math.floor(this.elapsedGameSeconds / 60);
    const minutes = totalMinutes % 60;
    const seconds = Math.floor(this.elapsedGameSeconds) % 60;
    return `${minutes}'${seconds < 10 ? '0' : ''}${seconds}"`;
  }

  /** Get current match state */
  getState() {
    return this.state;
  }

  /** Check if match is in progress */
  isInProgress() {
    return this.state !== MATCH_STATE.IDLE && this.state !== MATCH_STATE.FULL_TIME;
  }
}

// Global match clock instance
export const matchClock = new MatchClock();

// Announce function - called by game to update status display
function announce(message) {
  const statusElement = document.getElementById('status');
  if (statusElement) {
    statusElement.textContent = message;
  }
}

// Kick-off handling
export function takeKickOff(team, ball, players) {
  // Reset ball to center
  ball.reset();
  
  // Set initial player positions
  players.forEach(p => {
    p.x = p.startX;
    p.y = p.startY;
    p.vx = 0;
    p.vy = 0;
    p.stamina = PLAYER.staminaMax;
    p.isSprinting = false;
  });
  
  // Announce kick-off
  const teamName = team === 'FOXES' ? 'Meadow Foxes' : 'Creek Otters';
  announce(`${teamName} kick-off!`);
  
  return { type: KICK_OFF_STATE.IN_PLAY, team };
}

// Half-time swap
export function takeHalfTimeSwap(players, ball, teams) {
  // Swap which half of the pitch each team is attacking
  players.forEach(p => {
    // Flip x position to other side
    p.x = FIELD.width - p.x;
    // Swap stamina states
    const tempSprint = p.isSprinting;
    p.isSprinting = false;
    p.stamina = PLAYER.staminaMax;
  });
  
  // Reset ball
  ball.reset();
  
  announce('Teams change ends at half time.');
  
  return MATCH_STATE.HALFTIME;
}

// Check if game should end
export function checkFullTime(clock) {
  return clock.getState() === MATCH_STATE.FULL_TIME;
}

// Reset match for new game
export function resetMatch() {
  matchClock.state = MATCH_STATE.IDLE;
  matchClock.elapsedGameSeconds = 0;
  matchClock.score = { FOXES: 0, OTTERS: 0 };
  matchClock.lastScorer = null;
  matchClock.halfWinners = null;
  matchClock.halfTimeElapsed = 0;
}