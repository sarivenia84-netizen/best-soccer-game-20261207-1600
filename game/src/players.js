// Meadow Derby — players.js
// Player entities, AI roles, and team definitions

import { PLAYER, TEAM, FIELD } from './config.js';

// Player role types
const PlayerRole = {
  OUTFIELD: 'outfield',
  GOALKEEPER: 'goalkeeper',
};

// Player team assignments
const Team = {
  FOXES: 'FOXES',
  OTTERS: 'OTTERS',
};

// Export role and team constants for use in other modules
export { PlayerRole, Team };

// Player creation - kit coloring based on team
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

// Player creation function exported for use by world.js
export function createPlayer(id, team, position) {
  const isGoalkeeper = id === 0;
  return {
    id,
    team,
    isGoalkeeper,
    x: position ? position.x : 0,
    y: position ? position.y : 0,
    vx: 0,
    vy: 0,
    stamina: 100,
    isSprinting: false,
    possession: false,
    // Keeper-specific defaults
    ...(isGoalkeeper && {
      x: team === 'FOXES' ? FIELD.width - 80 : 80,
      y: FIELD.groundY / 2,
    }),
  };
}