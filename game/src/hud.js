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
  const { panelWidth, panelHeight, scoreFontSize, clockFontSize } = HUD;

  // Draw single dark rounded rectangle background
  // Approximated with fillRect - text will be inside
  context.fillStyle = '#2a2a2a';
  const barHeight = 40;
  const barWidth = FIELD.width - 80; // full width with margins
  const barX = 40;
  const barY = 20;
  context.fillRect(barX, barY, barWidth, barHeight);

  context.fillStyle = '#ffffff';
  context.textAlign = 'center';
  context.font = `${scoreFontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;

  // Build the scoreboard text: "MEADOW FOXES  2 - 1  CREEK OTTERS   •   63'"
  const team1Name = 'MEADOW FOXES';
  const team2Name = 'CREEK OTTERS';

  // Clock text from the match clock
  const gameTime = clock ? clock.getGameTime() : '00\'';

  // Single line with all elements spaced evenly
  // Calculate total text width and position each element
  const elementWidths = {
    meadowFoxes: context.measureText(team1Name).width,
    gap1: 40,
    teamScore1: context.measureText(score.FOXES).width,
    dash: 10,
    teamScore2: context.measureText(score.OTTERS).width,
    gap2: 20,
    clockSymbol: context.measureText("'").width,
    minutes: context.measureText(gameTime).width,
  };

  // Total width of all elements
  const totalWidth = Object.values(elementWidths).reduce((a, b) => a + b, 0);
  let x = barX + barWidth / 2 - totalWidth / 2;

  // "MEADOW FOXES"
  context.fillText(team1Name, x, barY + 28);
  x += elementWidths.meadowFoxes + elementWidths.gap1;

  // score
  context.fillText(`${score.FOXES}`, x, barY + 28);
  x += elementWidths.teamScore1 + elementWidths.dash;

  // " - "
  context.fillText(' - ', x, barY + 28);
  x += elementWidths.dash;

  // "CREEK OTTERS"
  context.fillText(team2Name, x, barY + 28);
  x += elementWidths.teamScore2 + elementWidths.gap2;

  // "•"
  context.fillText('•', x, barY + 28);
  x += elementWidths.clockSymbol;

  // clock "63'"
  context.fillText(gameTime, x, barY + 28);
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

// Draw full-time banner with clean layout
export function drawFullTimeBanner(context, score) {
  const bannerHeight = 60;
  const lineHeight = 24;
  const margin = 20;
  const width = FIELD.width;

  const winner = score.FOXES > score.OTTERS ? 'Meadow Foxes win' : score.OTTERS > score.FOXES ? 'Creek Otters win' : 'Draw';

  // FULL TIME banner centred above the final score line
  context.fillStyle = 'rgba(255, 255, 0, 0.9)';
  context.fillRect(0, FIELD.groundY + margin, width, bannerHeight);

  context.fillStyle = '#000000';
  context.font = '32px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'center';
  context.fillText(`FULL TIME`, FIELD.width / 2, FIELD.groundY + margin + 32);

  // Final score line below the banner
  context.font = '24px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.fillText(`Final: ${score.FOXES} - ${score.OTTERS}`, FIELD.width / 2, FIELD.groundY + margin + bannerHeight + lineHeight);

  // Winner name below the score
  context.font = '24px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.fillText(winner, FIELD.width / 2, FIELD.groundY + margin + bannerHeight + lineHeight * 2);

  // "Press R for rematch" at the bottom
  context.font = '18px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.fillText('Press R for rematch', FIELD.width / 2, FIELD.height - margin);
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