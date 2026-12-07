// Meadow Derby — hud.js
// Scoreboard, clock, stamina bars, banners (GOAL / HALF TIME / FULL TIME), confetti

import { FIELD, HUD, MATCH } from './config.js';
export const FIELD = FIELD;
export const HUD = HUD;
export const MATCH = MATCH;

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

// Draw scoreboard
export function drawScoreboard(context, score, bestScore) {
  const { panelWidth, panelHeight, scoreFontSize } = HUD;

  // Draw panel background
  context.fillStyle = '#2a2a2a';
  context.fillRect(FIELD.width - panelWidth, 0, panelWidth, panelHeight);

  // Team names / scores
  context.fillStyle = '#ffffff';
  context.font = `${scoreFontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  context.textAlign = 'center';

  // Left team score
  const leftScore = score.FOXES;
  context.fillText(`${leftScore}`, FIELD.width - panelWidth + 80, 35);

  // Right team score
  const rightScore = score.OTTERS;
  context.fillText(`${rightScore}`, FIELD.width - 80, 35);

  // Label
  context.fillText('Foxes', FIELD.width - panelWidth + 40, 55);
  context.fillText('Otters', FIELD.width - 40, 55);
}

// Export draw clock function
export function drawClock(context, clock) {
  const { clockFontSize } = HUD;
  const gameTime = clock.getGameTime();

  context.fillStyle = '#ffffff';
  context.font = `${clockFontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  context.textAlign = 'right';
  context.fillText(gameTime, FIELD.width - 20, 35);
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

// Draw full-time banner
export function drawFullTimeBanner(context, score) {
  const height = 80;
  const width = FIELD.width;

  const winner = score.FOXES > score.OTTERS ? 'FOXES' : score.OTTERS > score.FOXES ? 'OTTERS' : 'DRAW';

  context.fillStyle = 'rgba(255, 255, 0, 0.9)';
  context.fillRect(0, FIELD.groundY + 20, width, height);

  context.fillStyle = '#000000';
  context.font = '36px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'center';
  context.fillText(`FULL TIME`, FIELD.width / 2, FIELD.groundY + 50);

  context.font = '24px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.fillText(`Final: Foxes ${score.FOXES} - ${score.OTTERS} Otters`, FIELD.width / 2, FIELD.groundY + 75);

  if (winner !== 'DRAW') {
    context.fillText(`Winner: ${winner}`, FIELD.width / 2, FIELD.groundY + 95);
  } else {
    context.fillText('Draw!', FIELD.width / 2, FIELD.groundY + 95);
  }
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
    const staminaPercent = player.stamina / PLAYER.staminaMax;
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
  drawScoreboard(context, matchClock.score, 0);
  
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