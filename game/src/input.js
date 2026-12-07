// Meadow Derby — input.js
// Keyboard + mouse state, control switching, action flags

import { FIELD } from './config.js';

// Key code sets
const LEFT_KEYS = new Set(['ArrowLeft', 'KeyA']);
const RIGHT_KEYS = new Set(['ArrowRight', 'KeyD']);
const SPRINT_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'KeyW', 'ArrowUp']);
const ACTION_KEYS = new Set(['Space', 'Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const SLIDE_KEYS = new Set(['MouseRight']); // handled separately

// Mouse state
let mouseX = FIELD.width / 2;
let mouseY = FIELD.groundY / 2;
let mouseLeftPressed = false;
let mouseLeftReleased = false;
let mouseRightPressed = false;

// Player control state
let leftPressed = false;
let rightPressed = false;
let spacePressed = false;
let shiftPressed = false;
let lastSwitchTime = 0;
const switchCooldown = 0.3; // 300ms between control switches

export const ACTION = {
  NONE: 0,
  MOVE_LEFT: 1 << 0,
  MOVE_RIGHT: 1 << 1,
  SPRINT: 1 << 2,
  PASS: 1 << 3,
  SHOOT: 1 << 4,
  SLIDE: 1 << 5,
  PAUSE: 1 << 6,
};

export function createInput(canvas) {
  // Reset state
  leftPressed = false;
  rightPressed = false;
  spacePressed = false;
  shiftPressed = false;
  mouseLeftPressed = false;
  mouseLeftReleased = false;
  mouseRightPressed = false;

  // Keyboard listeners
  canvas.addEventListener('keydown', (event) => {
    if (LEFT_KEYS.has(event.code)) {
      leftPressed = true;
      event.preventDefault();
    } else if (RIGHT_KEYS.has(event.code)) {
      rightPressed = true;
      event.preventDefault();
    } else if (SPRINT_KEYS.has(event.code)) {
      shiftPressed = true;
      event.preventDefault();
    } else if (ACTION_KEYS.has(event.code)) {
      if (event.code === 'Space') spacePressed = true;
      else if (event.code === 'Enter') spacePressed = true;
      event.preventDefault();
    } else if (PAUSE_KEYS.has(event.code)) {
      // Pause handled separately
    }
  });

  canvas.addEventListener('keyup', (event) => {
    if (LEFT_KEYS.has(event.code)) {
      leftPressed = false;
    } else if (RIGHT_KEYS.has(event.code)) {
      rightPressed = false;
    } else if (SPRINT_KEYS.has(event.code)) {
      shiftPressed = false;
    } else if (ACTION_KEYS.has(event.code)) {
      if (event.code === 'Space') spacePressed = false;
      else if (event.code === 'Enter') spacePressed = false;
    }
  });

  // Mouse movement - aim direction
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = Math.max(0, Math.min(FIELD.width, event.clientX - rect.left));
    mouseY = Math.max(0, Math.min(FIELD.groundY + 100, event.clientY - rect.top));
  });

  // Mouse left click - ground pass or shoot release
  canvas.addEventListener('mousedown', (event) => {
    if (event.button === 0) {
      mouseLeftPressed = true;
      // If shooting is charged, release it
      // Otherwise start charging
    }
  });

  canvas.addEventListener('mouseup', (event) => {
    if (event.button === 0) {
      mouseLeftReleased = true;
    }
  });

  // Mouse right click - slide tackle
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault(); // Prevent default right-click menu
    mouseRightPressed = true;
  });

  canvas.addEventListener('mouseleave', () => {
    mouseLeftPressed = false;
    mouseRightPressed = false;
  });

  // M key - mute toggle (handled in audio)
  document.addEventListener('keydown', (event) => {
    if (event.key === 'm' || event.key === 'M') {
      // Toggle mute - handled elsewhere
    }
  });

  // Take queued actions once per frame
  function takeActions() {
    const actions = {
      moveLeft: leftPressed || rightPressed ? leftPressed ? 1 : 0 : 0,
      moveRight: leftPressed || rightPressed ? rightPressed ? 1 : 0 : 0,
      sprint: shiftPressed,
      pass: spacePressed,
      shoot: mouseLeftPressed && !shiftPressed,
      slide: mouseRightPressed,
      pause: false, // will be set by caller
    };

    // Reset pressed flags after taking
    spacePressed = false;
    mouseLeftPressed = false;
    mouseRightPressed = false;

    return actions;
  }

  // Switch control to nearest teammate
  function switchControl(teammates, currentPlayer, ball) {
    const now = performance.now() / 1000;
    if (now - lastSwitchTime < switchCooldown) {
      return currentPlayer;
    }

    // Find nearest teammate to ball
    let nearest = null;
    let minDist = Infinity;

    for (const tm of teammates) {
      if (tm.id === currentPlayer.id) continue;
      const dx = tm.x - ball.x;
      const dy = tm.y - ball.y;
      const dist = dx * dx + dy * dy;
      if (dist < minDist) {
        minDist = dist;
        nearest = tm;
      }
    }

    lastSwitchTime = now;
    return nearest || currentPlayer;
  }

  return {
    takeActions,
    switchControl,
    getMousePosition: () => ({ x: mouseX, y: mouseY }),
    getSprintState: () => shiftPressed,
    getPassState: () => spacePressed,
    getSlideState: () => mouseRightPressed,
    direction: () => {
      const actions = takeActions();
      // Derive direction from moveLeft/moveRight flags:
      // right pressed only -> +1, left pressed only -> -1, neither -> 0
      // If both pressed, right takes precedence (or could be 0)
      if (actions.moveRight && !actions.moveLeft) return 1;
      if (actions.moveLeft && !actions.moveRight) return -1;
      return 0;
    },
    reset: () => {
      leftPressed = false;
      rightPressed = false;
      spacePressed = false;
      shiftPressed = false;
      mouseLeftPressed = false;
      mouseLeftReleased = false;
      mouseRightPressed = false;
    },
  };
}