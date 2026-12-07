// Meadow Derby — pitch.js
// Pitch geometry and markings
// All coordinates are in FIELD space (1280×720)

import { PITCH } from './config.js';

// Pitch line width in logical pixels
export const LINE_WIDTH = 8;

// Field rect (outer boundary)
export const PITCH_RECT = { x: 0, y: 0, width: 1280, height: 720 };

// Ground stripe drawing data: alternating light/dark green horizontal bands
export function getStripeYPositions() {
  const positions = [];
  for (let y = 0; y < 600; y += PITCH.stripeHeight) {
    positions.push(y);
  }
  return positions;
}

// Centre circle
export const CENTRE_CIRCLE = {
  x: 640,
  y: 360,
  radius: PITCH.centreCircleRadius,
};

// Halfway line
export const HALF_LINE = {
  x1: 0,
  y1: 360,
  x2: 1280,
  y2: 360,
};

// Penalty areas - top (attacking for bottom team)
export const PENALTY_AREA_TOP = {
  x: (1280 - PITCH.penaltyAreaWidth) / 2,
  y: 0,
  width: PITCH.penaltyAreaWidth,
  height: PITCH.penaltyAreaHeight,
};

// Penalty area - bottom (attacking for top team)
export const PENALTY_AREA_BOTTOM = {
  x: (1280 - PITCH.penaltyAreaWidth) / 2,
  y: 600 - PITCH.penaltyAreaHeight,
  width: PITCH.penaltyAreaWidth,
  height: PITCH.penaltyAreaHeight,
};

// Penalty spots
export const PENALTY_SPOT_TOP = {
  x: 640,
  y: PITCH.penaltySpotDistance,
};

export const PENALTY_SPOT_BOTTOM = {
  x: 640,
  y: 600 - PITCH.penaltySpotDistance,
};

// Goal areas (small rectangles)
export const GOAL_AREA_TOP = {
  x: (1280 - PITCH.goalAreaWidth) / 2,
  y: 0,
  width: PITCH.goalAreaWidth,
  height: PITCH.goalAreaHeight,
};

export const GOAL_AREA_BOTTOM = {
  x: (1280 - PITCH.goalAreaWidth) / 2,
  y: 600 - PITCH.goalAreaHeight,
  width: PITCH.goalAreaWidth,
  height: PITCH.goalAreaHeight,
};

// Goals - left and right (at ground level, centred vertically in goal area)
export const GOAL_TOP = {
  x: (1280 - PITCH.goalWidth) / 2,
  y: PITCH.goalAreaHeight / 2 - PITCH.goalHeight / 2,
  width: PITCH.goalWidth,
  height: PITCH.goalHeight,
};

export const GOAL_BOTTOM = {
  x: (1280 - PITCH.goalWidth) / 2,
  y: 600 - PITCH.goalAreaHeight + PITCH.goalAreaHeight / 2 - PITCH.goalHeight / 2,
  width: PITCH.goalWidth,
  height: PITCH.goalHeight,
};

// Corner arcs (four corners)
export const CORNER_ARCS = [
  // Top-left
  { x: 0, y: 0, radius: PITCH.cornerArcRadius, quadrant: 'top-left' },
  // Top-right
  { x: 1280, y: 0, radius: PITCH.cornerArcRadius, quadrant: 'top-right' },
  // Bottom-left
  { x: 0, y: 600, radius: PITCH.cornerArcRadius, quadrant: 'bottom-left' },
  // Bottom-right
  { x: 1280, y: 600, radius: PITCH.cornerArcRadius, quadrant: 'bottom-right' },
];

// Draw the horizontal stripe pattern on the ground
export function drawStripePattern(context) {
  // Base ground color
  context.fillStyle = '#228B22'; // forest green
  context.fillRect(0, 0, context.canvas.width, context.canvas.height);

  // Draw horizontal stripe pattern
  const stripeHeight = PITCH.stripeHeight;
  const stripeColors = PITCH.stripeColors;

  for (let y = 0; y < 600; y += stripeHeight * 2) {
    // Two stripes: light then dark
    const y1 = y;
    const y2 = y + stripeHeight;

    if (y2 <= 600) {
      context.fillStyle = stripeColors[0]; // light green
      context.fillRect(0, y1, 1280, stripeHeight);

      context.fillStyle = stripeColors[1]; // dark green
      context.fillRect(0, y2, 1280, stripeHeight);
    }
  }
}

// Terraces drawing data - four sides
export const TERRACES = {
  // Top terrace: spans width of field, height above pitch
  top: {
    x: 0,
    y: -80,
    width: 1280,
    height: 80,
    crowdRows: 8,
  },
  // Bottom terrace
  bottom: {
    x: 0,
    y: 600,
    width: 1280,
    height: 80,
    crowdRows: 8,
  },
  // Left terrace
  left: {
    x: -80,
    y: 0,
    width: 80,
    height: 600,
    crowdRows: 8,
  },
  // Right terrace
  right: {
    x: 1280,
    y: 0,
    width: 80,
    height: 600,
    crowdRows: 8,
  },
};

// Corner flag positions (offset from corner by flag height)
export const CORNER_FLAGS = [
  { x: PITCH.cornerArcRadius, y: PITCH.cornerArcRadius, side: 'top-left' },
  { x: 1280 - PITCH.cornerArcRadius, y: PITCH.cornerArcRadius, side: 'top-right' },
  { x: PITCH.cornerArcRadius, y: 600 - PITCH.cornerArcRadius, side: 'bottom-left' },
  { x: 1280 - PITCH.cornerArcRadius, y: 600 - PITCH.cornerArcRadius, side: 'bottom-right' },
];

// Scoreboard position (top-centre)
export const SCOREBOARD = {
  x: 640,
  y: 40,
};

// Clock position (top-right)
export const CLOCK = {
  x: 1280 - 100,
  y: 40,
};

// FPS counter position (top-left)
export const FPS_COUNTER = {
  x: 20,
  y: 40,
};
