// Meadow Derby — hud.js
// HUD: scoreboard, clock, goal banners, confetti

import { HUD, MATCH, FIELD } from './config.js';
import { matchClock } from './rules.js';

// HUD state
let confettiParticles = [];
let lastGoalTime = 0;
let halfTimeBannerShown = false;

// Create confetti effect
function createConfetti(x, y, color) {
  const particles = [];
  const particleCount = HUD.goalConfettiCount;

  for (let i = 0; i < particleCount; i++) {
    const angle = (Math.PI * 2 * i) / particleCount + Math.random() * 0.5;
    const velocity = 50 + Math.random() * 30;
    const vx = Math.cos(angle) * velocity;
    const vy = Math.sin(angle) * velocity - 20;
    const life = 1.0 + Math.random() * 0.5;

    particles.push({
      x,
      y,
      vx,
      vy,
      life,
      color: color || '#ffffff',
      width: 10 + Math.random() * 10,
      height: 5 + Math.random() * 5,
    });
  }

  return particles;
}

// Add confetti at position
function addConfetti(x, y) {
  const color = '#FFD700'; // gold for goals
  const newParticles = createConfetti(x, y, color);
  confettiParticles = [...confettiParticles, ...newParticles];
}

// Update confetti
function updateConfetti(dt) {
  for (let i = confettiParticles.length - 1; i >= 0; i--) {
    const p = confettiParticles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    p.vy += 50 * dt; // gravity

    if (p.life <= 0) {
      confettiParticles.splice(i, 1);
    }
  }
}

// Draw confetti
function drawConfetti(context) {
  for (const p of confettiParticles) {
    if (p.life > 0) {
      const alpha = p.life; // 0 to 1
      context.fillStyle = p.color + alpha;
      context.globalAlpha = alpha;
      context.fillRect(p.x - p.width / 2, p.y - p.height / 2, p.width, p.height);
    }
  }
  context.globalAlpha = 1;
}

// Draw single clean scoreboard bar at top-centre
// Format: "MEADOW FOXES  2 - 1  CREEK OTTERS   •   63'"
export function drawScoreboard(context, score, bestScore, clock) {
  const { scoreFontSize, clockFontSize } = HUD;

  // Draw dark rounded rectangle background
  // x = FIELD.width/2 - 380, y = 8, w = 760, h = 44
  const rectX = FIELD.width / 2 - 380;
  const rectY = 8;
  const rectW = 760;
  const rectH = 44;
  context.fillStyle = '#2a2a2a';
  context.fillRect(rectX, rectY, rectW, rectH);

  context.fillStyle = '#ffffff';

  // "MEADOW FOXES" - right-aligned at x+300 within the rect
  context.textAlign = 'right';
  context.font = `${scoreFontSize - 2}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  context.fillText('MEADOW FOXES', rectX + 300, rectY + 28);

  // Score "FOXES - OTTERS" - centered at x+380 within the rect
  context.textAlign = 'center';
  context.fillText(`${score.FOXES} - ${score.OTTERS}`, rectX + 380, rectY + 28);

  // "CREEK OTTERS" - left-aligned at x+460 within the rect
  context.textAlign = 'left';
  context.fillText('CREEK OTTERS', rectX + 460, rectY + 28);

  // Game minute from the single rules.js matchClock instance - right-aligned at x+752
  context.textAlign = 'right';
  const gameTime = clock ? clock.getGameTime() : '00\'';
  context.fillText(gameTime, rectX + 752, rectY + 28);
}

// Draw clock function - placed in scoreboard area at top-centre
export function drawClock(context, clock) {
  const { clockFontSize } = HUD;
  const gameTime = clock.getGameTime();

  context.fillStyle = '#ffffff';
  context.font = `${clockFontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  context.textAlign = 'center';
  // Clock inside the scoreboard panel, to the right of the scores
  const panelWidthActual = 360 + 40; // HUD.panelWidth + label space
  const panelX = (FIELD.width - panelWidthActual) / 2;
  context.fillText(gameTime, panelX + panelWidthActual - 40, 35);
}

// Draw half-time banner
export function drawHalfTimeBanner(context) {
  const height = 60;
  const width = FIELD.width;

  context.fillStyle = 'rgba(255, 255, 0, 0.8)';
  context.fillRect(0, FIELD.groundY + 20, width, height);

  context.fillStyle = '#000000';
  context.font = '32px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'center';
  context.fillText('HALF TIME', FIELD.width / 2, FIELD.groundY + 50);
}

// Draw full-time banner with clean single-box layout
// ONE box centred: w 520, h 160, centred at FIELD.width/2, y = FIELD.height - 170
// Rows at fixed dy offsets within the same box: row1 at +0, row2 at +30, row3 at +72, row4 at +112
// (box height 160) - increased row spacing and reduced font sizes
export function drawFullTimeBanner(context, score) {
  const bannerWidth = 520;
  const bannerHeight = 160;
  const centreX = FIELD.width / 2;
  const bannerY = FIELD.height - 170;

  const winner = score.FOXES > score.OTTERS ? 'Meadow Foxes win' : score.OTTERS > score.FOXES ? 'Creek Otters win' : 'Draw';

  // Single dark centred banner box
  context.fillStyle = 'rgba(255, 255, 0, 0.9)';
  context.fillRect(centreX - bannerWidth / 2, bannerY, bannerWidth, bannerHeight);

  context.fillStyle = '#000000';
  context.font = '32px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'center';

  // "FULL TIME" at dy 0
  context.fillText('FULL TIME', centreX, bannerY + 32);

  // "Meadow Foxes 3 - 2 Creek Otters" at dy 30 - font reduced to 24px
  context.font = '24px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.fillText(`${score.FOXES > score.OTTERS ? 'Meadow Foxes' : score.OTTERS > score.FOXES ? 'Creek Otters' : 'Creek Otters'} ${score.FOXES} - ${score.OTTERS}`, centreX, bannerY + 30 + 24);

  // Winner line at dy 72 - moved from +75 to +72
  context.font = '24px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.fillText(winner, centreX, bannerY + 72);

  // "Press R for rematch" at dy 112 - moved from +115 to +112
  context.font = '18px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.fillText('Press R for rematch', centreX, bannerY + 112);
}

// Draw GOAL banner
export function drawGoalBanner(context) {
  const height = 50;
  const width = FIELD.width;

  context.fillStyle = 'rgba(255, 215, 0, 0.9)';
  context.fillRect(0, FIELD.groundY + FIELD.terraceHeight - height, width, height);

  context.fillStyle = '#000000';
  context.font = '32px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'center';
  context.fillText('GOAL!', FIELD.width / 2, FIELD.groundY + FIELD.terraceHeight - height / 2 + 5);
}

// Draw stamina bars for all players
export function drawStaminaBars(context, players) {
  const barHeight = HUD.staminaBarHeight;
  const barWidth = 120;
  const barGap = 10;

  players.forEach((player, index) => {
    const x = 20 + index * (barWidth + barGap) + 20;
    const y = FIELD.groundY + 20;

    // Background
    context.fillStyle = 'rgba(0, 0, 0, 0.5)';
    context.fillRect(x, y, barWidth, barHeight);

    // Stamina fill (green when full, yellow when low, red when empty)
    const staminaPercent = player.stamina / player.staminaMax;
    let barColor;
    if (staminaPercent > 0.5) {
      barColor = '#4CAF50'; // green
    } else if (staminaPercent > 0.2) {
      barColor = '#FFD700'; // yellow
    } else {
      barColor = '#F44336'; // red
    }

    context.fillStyle = barColor;
    context.fillRect(x, y, barWidth * staminaPercent, barHeight);

    // Player label
    context.fillStyle = '#ffffff';
    context.font = '12px system-ui, -apple-system, "Segoe UI", sans-serif';
    context.textAlign = 'center';
    context.fillText(`${player.id}`, x + barWidth / 2, y + 14);
  });
}

// Draw GOAL confetti when a goal is scored
export function triggerGoalConfetti(x, y, teamColor) {
  addConfetti(x, y, teamColor);
}

// Draw everything HUD-related
export function drawHUD(context, clock, players, showHalfTime = false, showFullTime = false) {
  // Draw clock
  drawClock(context, clock);

  // Draw scoreboard
  drawScoreboard(context, matchClock.score, 0, clock);

  // Update and draw confetti
  const dt = 1 / 60;
  updateConfetti(dt);
  drawConfetti(context);

  // Draw stamina bars
  drawStaminaBars(context, players);

  // Draw half-time banner
  if (showHalfTime) {
    drawHalfTimeBanner(context);
  }

  // Draw full-time banner
  if (showFullTime) {
    drawFullTimeBanner(context, matchClock.score);
  }

  // Draw goal banner if recently scored
  if (matchClock.goalTimeSinceLast < 2 && matchClock.isInProgress()) {
    drawGoalBanner(context);
  }
}