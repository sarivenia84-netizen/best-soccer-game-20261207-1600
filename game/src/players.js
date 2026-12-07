// Meadow Derby — players.js
// Player class: kits, formation slots, stamina, sprint, slide tackle

import { TEAM, PLAYER, FIELD } from './config.js';
export const TEAM = TEAM;
export const PLAYER = PLAYER;
export const FIELD = FIELD;

/**
 * Creates a player with team assignment, formation position, and state.
 * @param {number} id - Player ID (0=goalkeeper, 1-10=outfield)
 * @param {string} team - 'FOXES' or 'OTTERS'
 * @param {object} formation - Formation offset data { x, y }
 * @returns {object} Player object with all state
 */
export function createPlayer(id, team, formation) {
  const kit = team === 'FOXES' ? TEAM.FOXES : TEAM.OTTERS;

  // Determine starting position based on team and role
  let startX, startY, isGoalkeeper = false;

  if (id === 0) {
    // Goalkeeper
    isGoalkeeper = true;
    if (team === 'FOXES') {
      startX = FIELD.width - 80; // Near right goal
    } else {
      startX = 80; // Near left goal
    }
    startY = FIELD.groundY / 2;
  } else {
    // Outfield player - formation position
    if (team === 'FOXES') {
      // Foxes: starting positions spread across their half
      const formationX = formation?.x ?? FIELD.width / 2;
      const formationY = formation?.y ?? FIELD.groundY / 2;
      startX = formationX;
      startY = formationY;
    } else {
      // Otters: starting positions spread across their half
      const formationX = formation?.x ?? FIELD.width / 2;
      const formationY = formation?.y ?? FIELD.groundY / 2;
      startX = formationX;
      startY = formationY;
    }
  }

  // Stamina state
  let stamina = PLAYER.staminaMax;
  let isSprinting = false;
  let lastSprintTime = 0;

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
    width: PLAYER.radius * 2,
    height: PLAYER.radius * 2,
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
        // Start recovering stamina when stopping sprint
        lastSprintTime = performance.now() / 1000;
      }
    },
    isTackling: function() {
      return slideTackleActive;
    },
    startSlideTackle: function() {
      if (slideTackleCooldown > 0) return false;
      slideTackleActive = true;
      slideTackleCooldown = 1.5; // 1.5s cooldown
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
        stamina = Math.min(PLAYER.staminaMax, stamina + PLAYER.recoverPerSecond * elapsed);
      } else {
        // Drain stamina while sprinting
        const elapsed = dt;
        stamina = Math.max(0, stamina - PLAYER.sprintDrainPerSecond * elapsed);
        if (stamina <= 0) {
          isSprinting = false;
          stamina = 0;
        }
      }
    },
    // Switch control to nearest teammate when SPACE is pressed
    switchControl: function(teammates, ball) {
      // Find nearest teammate to ball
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