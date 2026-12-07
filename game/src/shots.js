// Meadow Derby — shots.js
// Deterministic staged states for screenshots
// URL query params ?shot=start|play|end&seed=N put the game into a deterministic staged state

import { FIELD, STEP } from './config.js';
import { EVENT } from './world.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_FULL_TIME, SCREEN_HALF_TIME } from './render.js';