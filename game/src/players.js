// Meadow Derby — players.js
// Player entities, AI roles, and team definitions

import { PLAYER, TEAM } from './config.js';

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
