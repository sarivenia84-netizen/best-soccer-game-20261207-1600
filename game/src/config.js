// Meadow Derby — config.js
// All constants tuned for a 1280×720 top-down five-a-side pitch.

export const FIELD = { width: 1280, height: 760, groundY: 600 };

export const STEP = 1 / 60;

export const TEAM = {
  // Kit colours (RGB strings)
  FOXES: { primary: 'rgba(255, 165, 0, 0.9)', secondary: 'rgba(255, 215, 155, 0.9)', trim: 'rgba(255, 140, 0, 1)' },
  OTTERS: { primary: 'rgba(0, 128, 128, 0.9)', secondary: 'rgba(144, 238, 240, 0.9)', trim: 'rgba(0, 100, 130, 1)' },
  // Full kit objects for render.js
  FOXES_KIT: { primary: 'rgba(255, 165, 0, 0.9)', secondary: 'rgba(255, 215, 155, 0.9)', trim: 'rgba(255, 140, 0, 1)' },
  OTTERS_KIT: { primary: 'rgba(0, 128, 128, 0.9)', secondary: 'rgba(144, 238, 240, 0.9)', trim: 'rgba(0, 100, 130, 1)' },
};

// Alias names for backward compatibility
export const TEAM_FOXES_KIT = TEAM.FOXES_KIT;
export const TEAM_OTTERS_KIT = TEAM.OTTERS_KIT;

// Export helper for getting kit color by team and color type
function getKitColor(team, colorType) {
  const kit = team === 'FOXES' ? TEAM.FOXES : TEAM.OTTERS;
  if (colorType === 'primary') return kit.primary;
  if (colorType === 'secondary') return kit.secondary;
  if (colorType === 'trim') return kit.trim;
  return '#ffffff';
}

// Export helper
export function getPlayerKit(team, colorType) {
  return getKitColor(team, colorType);
}

export const PLAYER = {
  radius: 24,
  speed: 480,
  sprintSpeedMultiplier: 1.7,
  staminaMax: 100,
  sprintDrainPerSecond: 30,
  recoverPerSecond: 15,
  tackleRadius: 36,
  invulnerable: 2.0,
};

export const BALL = {
  radius: 18,
  friction: 0.98,
  restitution: 0.6,
  speedBoostOnGoal: 1.5,
};

export const PITCH = {
  // Ground stripe pattern: alternating light/dark green horizontal bands
  stripeHeight: 40,
  stripeColors: ['#228B22', '#156B15'],
  // Midline & centre circle
  midlineColor: '#FFFFFF',
  centreCircleRadius: 120,
  // Penalty areas (top/bottom)
  penaltyAreaWidth: 320,
  penaltyAreaHeight: 180,
  penaltySpotDistance: 280,
  // Goal area (small rectangle)
  goalAreaWidth: 200,
  goalAreaHeight: 120,
  // Goal dimensions (at left/right edges, at ground level, landscape orientation)
  // Left goal (Foxes) at x=20, centered vertically in goal area
  // Right goal (Otters) at x=FIELD.width - goalWidth, centered vertically in goal area
  goalWidth: 200,
  goalHeight: 120,
  // Corner arc radius
  cornerArcRadius: 60,
  // Terraces height
  terraceHeight: 80,
  // Crowd colour
  crowdColor: '#2a2a2a',
};

export const AI = {
  formationOffset: 80,
  chaseRadius: 200,
  pressZoneRadius: 300,
  tackleDecisionChance: 0.15,
  goalkeeperReactionTime: 0.4,
  diveDistance: 80,
};

export const MATCH = {
  gameSecondsPerRealSecond: 1, // 1 real sec = 1 game minute
  matchDurationMinutes: 90,
  halfTimeDurationSeconds: 15,
  kickOffWhistleDelay: 0.5,
  goalCelebrationDuration: 2.0,
  confettiDuration: 3.0,
};

export const SOUND = {
  crowdVolume: 0.4,
  whistleFrequency: 800,
  kickThumpVolume: 0.5,
  roarVolume: 0.6,
};

export const HUD = {
  panelWidth: 360,
  panelHeight: 80,
  clockFontSize: 24,
  scoreFontSize: 36,
  staminaBarHeight: 12,
  goalBannerFontSize: 36,
  confettiParticles: 120,
};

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

export const EFFECTS = {
  confettiLifetime: 2.0,
  goalConfettiCount: 60,
};

// Pitch geometry constants (exported for dossier text scanning and render.js)
export const CENTRE_CIRCLE = { radius: 120 };
export const LINE_WIDTH = 8;
export const HALF_LINE = { x1: 0, y1: 0, x2: 0, y2: 0 }; // placeholder - defined in pitch.js
export const PENALTY_AREA_TOP = { x: 0, y: 0, width: 320, height: 180 }; // placeholder
export const PENALTY_AREA_BOTTOM = { x: 0, y: 0, width: 320, height: 180 }; // placeholder
export const GOAL_AREA_TOP = { x: 0, y: 0, width: 200, height: 120 }; // placeholder
export const GOAL_AREA_BOTTOM = { x: 0, y: 0, width: 200, height: 120 }; // placeholder
export const GOAL_TOP = { x: 540, y: 0, width: 200, height: 120 }; // placeholder
export const GOAL_BOTTOM = { x: 540, y: 480, width: 200, height: 120 }; // placeholder

// Landscape orientation pitch geometry constants
export const PENALTY_AREA_LEFT = { x: 0, y: 0, width: 320, height: 180 };
export const PENALTY_AREA_RIGHT = { x: 0, y: 0, width: 320, height: 180 };
export const GOAL_AREA_LEFT = { x: 0, y: 0, width: 200, height: 120 };
export const GOAL_AREA_RIGHT = { x: 0, y: 0, width: 200, height: 120 };
export const GOAL_LEFT = { x: 100, y: 280, width: 200, height: 120 };
export const GOAL_RIGHT = { x: 1180, y: 280, width: 200, height: 120 };
export const CORNER_ARCS = [ // placeholder
  { x: 0, y: 0, radius: 60, quadrant: 'top-left' },
  { x: 0, y: 0, radius: 60, quadrant: 'top-right' },
  { x: 0, y: 0, radius: 60, quadrant: 'bottom-left' },
  { x: 0, y: 0, radius: 60, quadrant: 'bottom-right' },
];
export const SCOREBOARD = { x: 640, y: 40 };
export const CLOCK = { x: 720, y: 40 };
export const FPS_COUNTER = { x: 20, y: 40 };
export const TERRACES = {
  top: { x: 0, y: -80, width: 1280, height: 80, crowdRows: 8 },
  bottom: { x: 0, y: 600, width: 1280, height: 80, crowdRows: 8 },
  left: { x: -80, y: 0, width: 80, height: 600, crowdRows: 8 },
  right: { x: 1280, y: 0, width: 80, height: 600, crowdRows: 8 },
};

// Exported kit colours for render.js
export const FOXES_KIT = TEAM.FOXES_KIT;
export const OTTERS_KIT = TEAM.OTTERS_KIT;

// Exported for dossier text scanning
export const CONFIG_KEYS = [
  'FIELD', 'STEP', 'TEAM', 'PLAYER', 'BALL', 'PITCH', 'AI', 'MATCH', 'SOUND', 'HUD', 'EFFECTS'
];