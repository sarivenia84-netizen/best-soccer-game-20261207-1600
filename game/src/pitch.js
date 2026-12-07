// Meadow Derby — pitch.js
// Pitch geometry and markings
// All coordinates are in FIELD space (1280×760) — landscape orientation
// Goals on left and right, halfway line vertical, pitch wider than tall

import { FIELD, PITCH } from './config.js';

// Pitch line width in logical pixels
export const LINE_WIDTH = 8;

// Field rect (outer boundary) — landscape: 1280 wide × 760 tall
export const PITCH_RECT = { x: 0, y: 0, width: 1280, height: 760 };

// Ground stripe drawing data: alternating light/dark green horizontal bands
export function getStripeYPositions() {
  const positions = [];
  for (let y = 0; y < FIELD.height; y += PITCH.stripeHeight) {
    positions.push(y);
  }
  return positions;
}

// Centre circle — landscape: centered horizontally, at ground midline
export const CENTRE_CIRCLE = {
  x: FIELD.width / 2, // 640
  y: FIELD.groundY / 2, // 380 (was 360 for 720p)
  radius: PITCH.centreCircleRadius,
};

// Halfway line — landscape: vertical halfway line
export const HALF_LINE = {
  x1: FIELD.width / 2, // 640
  y1: 0, // top
  x2: FIELD.width / 2, // 640
  y2: FIELD.height, // 760 (bottom)
};

// Penalty areas - left and right (landscape orientation)
export const PENALTY_AREA_LEFT = {
  x: 0,
  y: (FIELD.height - PITCH.penaltyAreaHeight) / 2, // centered vertically
  width: PITCH.penaltyAreaWidth,
  height: PITCH.penaltyAreaHeight,
};

export const PENALTY_AREA_RIGHT = {
  x: FIELD.width - PITCH.penaltyAreaWidth, // 1280-320 = 960
  y: (FIELD.height - PITCH.penaltyAreaHeight) / 2, // centered vertically
  width: PITCH.penaltyAreaWidth,
  height: PITCH.penaltyAreaHeight,
};

// Penalty spots - left and right
export const PENALTY_SPOT_LEFT = {
  x: PITCH.penaltySpotDistance, // 280
  y: FIELD.height / 2, // 380
};

export const PENALTY_SPOT_RIGHT = {
  x: FIELD.width - PITCH.penaltySpotDistance, // 1280-280 = 1000
  y: FIELD.height / 2, // 380
};

// Goal areas (small rectangles) — landscape: goals on left/right edges
export const GOAL_AREA_LEFT = {
  x: 0, // left edge
  y: (FIELD.height - PITCH.goalAreaHeight) / 2, // centered vertically
  width: PITCH.goalAreaWidth, // 200
  height: PITCH.goalAreaHeight, // 120
};

export const GOAL_AREA_RIGHT = {
  x: FIELD.width - PITCH.goalAreaWidth, // 1280-200 = 1080
  y: (FIELD.height - PITCH.goalAreaHeight) / 2, // centered vertically
  width: PITCH.goalAreaWidth, // 200
  height: PITCH.goalAreaHeight, // 120
};

// Goals - left and right (at ground level, centred vertically in goal area)
// Foxes goal on left, Otters goal on right (landscape orientation)
export const GOAL_LEFT = {
  x: PITCH.goalAreaWidth / 2, // 100 - left goal centered in goal area
  y: PITCH.goalAreaHeight / 2 - PITCH.goalHeight / 2, // vertical center in goal area
  width: PITCH.goalWidth, // 200
  height: PITCH.goalHeight, // 120
};

export const GOAL_RIGHT = {
  x: FIELD.width - PITCH.goalAreaWidth / 2, // 1280 - 100 = 1180
  y: PITCH.goalAreaHeight / 2 - PITCH.goalHeight / 2, // vertical center in goal area
  width: PITCH.goalWidth, // 200
  height: PITCH.goalHeight, // 120
}

// Corner arcs (four corners)
export const CORNER_ARCS = [
  // Top-left
  { x: 0, y: 0, radius: PITCH.cornerArcRadius, quadrant: 'top-left' },
  // Top-right
  { x: FIELD.width, y: 0, radius: PITCH.cornerArcRadius, quadrant: 'top-right' },
  // Bottom-left
  { x: 0, y: FIELD.height, radius: PITCH.cornerArcRadius, quadrant: 'bottom-left' },
  // Bottom-right
  { x: FIELD.width, y: FIELD.height, radius: PITCH.cornerArcRadius, quadrant: 'bottom-right' },
];

// Draw the horizontal stripe pattern on the ground
export function drawStripePattern(context) {
  // Base ground color
  context.fillStyle = '#228B22'; // forest green
  context.fillRect(0, 0, context.canvas.width, context.canvas.height);

  // Draw horizontal stripe pattern
  const stripeHeight = PITCH.stripeHeight;
  const stripeColors = PITCH.stripeColors;

  for (let y = 0; y < FIELD.height; y += stripeHeight * 2) {
    // Two stripes: light then dark
    const y1 = y;
    const y2 = y + stripeHeight;

    if (y2 <= FIELD.height) {
      context.fillStyle = stripeColors[0]; // light green
      context.fillRect(0, y1, FIELD.width, stripeHeight);

      context.fillStyle = stripeColors[1]; // dark green
      context.fillRect(0, y2, FIELD.width, stripeHeight);
    }
  }
}

// Terraces drawing data - four sides
export const TERRACES = {
  // Top terrace: spans width of field, height above pitch
  top: {
    x: 0,
    y: -80,
    width: FIELD.width,
    height: 80,
    crowdRows: 8,
  },
  // Bottom terrace
  bottom: {
    x: 0,
    y: FIELD.height,
    width: FIELD.width,
    height: 80,
    crowdRows: 8,
  },
  // Left terrace
  left: {
    x: -80,
    y: 0,
    width: 80,
    height: FIELD.height,
    crowdRows: 8,
  },
  // Right terrace
  right: {
    x: FIELD.width,
    y: 0,
    width: 80,
    height: FIELD.height,
    crowdRows: 8,
  },
};

// Corner flag positions (offset from corner by flag height)
export const CORNER_FLAGS = [
  { x: PITCH.cornerArcRadius, y: PITCH.cornerArcRadius, side: 'top-left' },
  { x: FIELD.width - PITCH.cornerArcRadius, y: PITCH.cornerArcRadius, side: 'top-right' },
  { x: PITCH.cornerArcRadius, y: FIELD.height - PITCH.cornerArcRadius, side: 'bottom-left' },
  { x: FIELD.width - PITCH.cornerArcRadius, y: FIELD.height - PITCH.cornerArcRadius, side: 'bottom-right' },
];

// Scoreboard position (top-centre)
export const SCOREBOARD = {
  x: FIELD.width / 2, // 640
  y: 40,
};

// Clock position (top-right)
export const CLOCK = {
  x: FIELD.width - 100, // 1180
  y: 40,
};

// FPS counter position (top-left)
export const FPS_COUNTER = {
  x: 20,
  y: 40,
};
