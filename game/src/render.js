// Meadow Derby — render.js
// Draws pitch, terraces, players, ball, shadows, effect layer
// All coordinates in FIELD space (1280×720), scaled to canvas

import { PITCH, LINE_WIDTH, CENTRE_CIRCLE, HALF_LINE, PENALTY_AREA_LEFT, PENALTY_AREA_RIGHT, GOAL_AREA_LEFT, GOAL_AREA_RIGHT, GOAL_LEFT, GOAL_RIGHT, CORNER_ARCS, TERRACES, SCOREBOARD, CLOCK, FPS_COUNTER, FIELD, PLAYER, BALL, TEAM_FOXES_KIT, TEAM_OTTERS_KIT, FOXES_KIT, OTTERS_KIT, drawStripePattern } from './config.js';
import { PENALTY_AREA_LEFT as PENALTY_LEFT, PENALTY_AREA_RIGHT as PENALTY_RIGHT, GOAL_AREA_LEFT as GOAL_AREA_L, GOAL_AREA_RIGHT as GOAL_AREA_R, GOAL_LEFT as GOAL_L, GOAL_RIGHT as GOAL_R } from './pitch.js';
import { drawClock, drawScoreboard, drawHalfTimeBanner, drawFullTimeBanner, drawGoalBanner } from './hud.js';
import { matchClock } from './rules.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_HALF_TIME = 'half_time';
export const SCREEN_FULL_TIME = 'over';

/**
 * Creates a renderer for the canvas.
 * @param {HTMLCanvasElement} canvas - The canvas element
 * @returns {object} Renderer with draw method
 */
export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fpsLabel = { value: '-', lastTime: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function drawField(context, state, players, ball) {
    const { state: gameState } = state;

    // Fill sky
    context.fillStyle = '#87CEEB'; // sky blue
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    // Draw ground with stripe pattern from pitch.js
    drawStripePattern(context);

    // Draw centre circle
    drawCentreCircle(context);

    // Draw halfway line
    drawHalfwayLine(context);

    // Draw penalty areas
    drawPenaltyAreas(context);

    // Draw goal areas
    drawGoalAreas(context);

    // Draw goals
    drawGoals(context);

    // Draw corner arcs
    drawCornerArcs(context);

    // Draw terraces and crowd
    drawTerraces(context);

    // Draw players
    drawPlayers(context, players);

    // Draw ball
    drawBall(context, ball);
  }

  function drawGround(context) {
    // Base ground color
    context.fillStyle = '#228B22'; // forest green
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);

    // Draw horizontal stripe pattern
    const stripeHeight = PITCH.stripeHeight;
    const stripeColors = PITCH.stripeColors;

    for (let y = FIELD.groundY; y < FIELD.height; y += stripeHeight * 2) {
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

  function drawCentreCircle(context) {
    context.beginPath();
    context.arc(
      CENTRE_CIRCLE.x,
      CENTRE_CIRCLE.y,
      CENTRE_CIRCLE.radius,
      0,
      Math.PI * 2
    );
    context.strokeStyle = '#FFFFFF';
    context.lineWidth = LINE_WIDTH;
    context.stroke();
  }

  function drawHalfwayLine(context) {
    context.beginPath();
    context.moveTo(HALF_LINE.x1, HALF_LINE.y1);
    context.lineTo(HALF_LINE.x2, HALF_LINE.y2);
    context.strokeStyle = '#FFFFFF';
    context.lineWidth = LINE_WIDTH;
    context.stroke();
  }

  function drawPenaltyAreas(context) {
    // Left penalty area
    drawRectWithCorrection(context, PENALTY_LEFT, '#FFFFFF', LINE_WIDTH);

    // Right penalty area
    drawRectWithCorrection(context, PENALTY_RIGHT, '#FFFFFF', LINE_WIDTH);
  }

  function drawGoalAreas(context) {
    // Left goal area
    drawRectWithCorrection(context, GOAL_AREA_L, '#FFFFFF', LINE_WIDTH);

    // Right goal area
    drawRectWithCorrection(context, GOAL_AREA_R, '#FFFFFF', LINE_WIDTH);
  }

  function drawGoals(context) {
    // Left goal
    context.fillStyle = '#FFFFFF';
    context.fillRect(GOAL_L.x, GOAL_L.y, GOAL_L.width, GOAL_L.height);

    // Right goal
    context.fillStyle = '#FFFFFF';
    context.fillRect(GOAL_R.x, GOAL_R.y, GOAL_R.width, GOAL_R.height);
  }

  function drawCornerArcs(context) {
    CORNER_ARCS.forEach(arc => {
      context.beginPath();
      const radius = arc.radius;
      const startAngle = getCornerStartAngle(arc.quadrant);
      const endAngle = getCornerEndAngle(arc.quadrant);

      context.arc(arc.x, arc.y, radius, startAngle, endAngle);
      context.strokeStyle = '#FFFFFF';
      context.lineWidth = LINE_WIDTH;
      context.stroke();
    });
  }

  function getCornerStartAngle(quadrant) {
    switch (quadrant) {
      case 'top-left': return Math.PI;
      case 'top-right': return Math.PI / 2;
      case 'bottom-left': return Math.PI * 3 / 2;
      case 'bottom-right': return 0;
      default: return 0;
    }
  }

  function getCornerEndAngle(quadrant) {
    switch (quadrant) {
      case 'top-left': return Math.PI / 2;
      case 'top-right': return 0;
      case 'bottom-left': return Math.PI;
      case 'bottom-right': return Math.PI * 3 / 2;
      default: return 0;
    }
  }

  function drawRectWithCorrection(context, rect, color, lineWidth) {
    context.strokeStyle = color;
    context.lineWidth = lineWidth;
    context.beginPath();
    context.rect(rect.x + lineWidth / 2, rect.y + lineWidth / 2, rect.width - lineWidth, rect.height - lineWidth);
    context.stroke();
  }

  function drawTerraces(context) {
    // Top terrace
    context.fillStyle = '#2a2a2a';
    context.fillRect(TERRACES.top.x, TERRACES.top.y, TERRACES.top.width, TERRACES.top.height);

    // Bottom terrace
    context.fillStyle = '#2a2a2a';
    context.fillRect(TERRACES.bottom.x, TERRACES.bottom.y, TERRACES.bottom.width, TERRACES.bottom.height);

    // Left terrace
    context.fillStyle = '#2a2a2a';
    context.fillRect(TERRACES.left.x, TERRACES.left.y, TERRACES.left.width, TERRACES.left.height);

    // Right terrace
    context.fillStyle = '#2a2a2a';
    context.fillRect(TERRACES.right.x, TERRACES.right.y, TERRACES.right.width, TERRACES.right.height);
  }

  function drawPlayers(context, players) {
    players.forEach(player => {
      const { x, y, team, isGoalkeeper } = player;

      if (isGoalkeeper) {
        drawGoalkeeper(context, player);
      } else {
        drawOutfieldPlayer(context, player);
      }
    });
  }

  function drawGoalkeeper(context, player) {
    const kit = player.team === 'FOXES' ? TEAM_FOXES_KIT : TEAM_OTTERS_KIT;

    context.fillStyle = kit.primary;
    context.beginPath();
    context.arc(player.x + PLAYER.radius, player.y + PLAYER.radius, PLAYER.radius, 0, Math.PI * 2);
    context.fill();

    // Keeper gloves - white with team trim
    context.fillStyle = '#FFFFFF';
    context.beginPath();
    context.arc(player.x + PLAYER.radius - 6, player.y + PLAYER.radius - 4, 6, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(player.x + PLAYER.radius + 6, player.y + PLAYER.radius - 4, 6, 0, Math.PI * 2);
    context.fill();

    // Add simple detail: keeper facing direction
    context.strokeStyle = kit.trim;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(player.x + PLAYER.radius, player.y + PLAYER.radius);
    context.lineTo(player.x + PLAYER.radius + 10, player.y + PLAYER.radius);
    context.stroke();
  }

  function drawOutfieldPlayer(context, player) {
    const kit = player.team === 'FOXES' ? FOXES_KIT : OTTERS_KIT;

    context.fillStyle = kit.primary;
    context.beginPath();
    context.arc(player.x + PLAYER.radius, player.y + PLAYER.radius, PLAYER.radius, 0, Math.PI * 2);
    context.fill();

    // Number on back (simple)
    context.fillStyle = '#FFFFFF';
    context.font = 'bold 16px system-ui';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(player.id, player.x + PLAYER.radius, player.y + PLAYER.radius);

    // Team trim accent - small lines
    context.strokeStyle = kit.trim;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(player.x, player.y + PLAYER.radius);
    context.lineTo(player.x + PLAYER.radius * 2, player.y + PLAYER.radius);
    context.stroke();
  }

  function drawBall(context, ball) {
    if (!ball || !ball.x) return;

    context.fillStyle = '#FFFFFF'; // white ball
    context.beginPath();
    context.arc(ball.x, ball.y, BALL.radius, 0, Math.PI * 2);
    context.fill();

    // Ball shadow (simple)
    context.fillStyle = 'rgba(0, 0, 0, 0.3)';
    context.beginPath();
    context.arc(ball.x + 2, ball.y + 2, BALL.radius * 0.6, 0, Math.PI * 2);
    context.fill();
  }

  // Draw match state HUD (clock, score, etc.)
  function drawMatchState(context, clock, showHalfTime, showFullTime) {
    drawClock(context, clock);

    drawScoreboard(context, matchClock.score, 0);

    if (showHalfTime) {
      drawHalfTimeBanner(context);
    }

    if (showFullTime) {
      drawFullTimeBanner(context, matchClock.score);
    }

    // Draw goal banner if recently scored
    if (matchClock.goalTimeSinceLast < 2 && clock.isInProgress()) {
      drawGoalBanner(context);
    }
  }

  // Main draw function
  function draw(state, screen, best) {
    const { worldState, players, ball, clock } = state;

    resize();

    // Set up transform
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    // Clear
    context.fillStyle = '#87CEEB';
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    // Determine what to draw based on screen state
    if (screen === 'title') {
      drawTitleScreen(context);
    } else if (screen === 'play' || screen === 'paused') {
      drawField(context, worldState, players, ball);

      // Draw HUD on top
      drawMatchState(context, clock, screen === 'paused' ? true : false, false);
    } else if (screen === 'over') {
      drawField(context, worldState, players, ball);

      // Draw full-time banner
      drawFullTimeBanner(context, clock ? clock.score : matchClock.score);

      // Draw final score
      drawFinalScore(context, clock ? clock.score : matchClock.score);
    }

    // Draw FPS counter (debug)
    drawFPS(context);
  }

  function drawTitleScreen(context) {
    context.fillStyle = '#2a2a2a';
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    context.fillStyle = '#FFFFFF';
    context.font = '48px system-ui, -apple-system, "Segoe UI", sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText('MEADOW DERBY', FIELD.width / 2, FIELD.height / 2 - 80);

    context.font = '24px system-ui, -apple-system, "Segoe UI", sans-serif';
    context.fillText('Noonday Five-a-Side Soccer', FIELD.width / 2, FIELD.height / 2);

    context.fillStyle = '#FFFF00';
    context.fillText('Press Space to Start', FIELD.width / 2, FIELD.height / 2 + 50);

    context.fillStyle = '#FFFFFF';
    context.fillText('Controls:', FIELD.width / 2, FIELD.height / 2 + 90);
    context.fillText('WASD / Arrow Keys: Move', FIELD.width / 2, FIELD.height / 2 + 110);
    context.fillText('Mouse: Aim', FIELD.width / 2, FIELD.height / 2 + 130);
    context.fillText('Left Click: Pass/Shot', FIELD.width / 2, FIELD.height / 2 + 150);
    context.fillText('Shift: Sprint', FIELD.width / 2, FIELD.height / 2 + 170);
    context.fillText('Right Click: Slide Tackle', FIELD.width / 2, FIELD.height / 2 + 190);
    context.fillText('M: Mute Sound', FIELD.width / 2, FIELD.height / 2 + 210);
  }

  function drawFinalScore(context, score) {
    // Final score is now drawn inside the full-time banner,
    // so this function draws a simplified "Press R for rematch" cue
    // or can be used for other screen modes
    context.fillStyle = 'rgba(255, 255, 0, 0.8)';
    const width = 400;
    const height = 60;
    context.fillRect((FIELD.width - width) / 2, FIELD.groundY + 40, width, height);

    context.fillStyle = '#000000';
    context.font = '36px system-ui, -apple-system, "Segoe UI", sans-serif';
    context.textAlign = 'center';
    context.fillText(`Final Score`, FIELD.width / 2, FIELD.groundY + 55);

    context.font = '48px system-ui, -apple-system, "Segoe UI", sans-serif';
    context.fillText(`${score.FOXES} - ${score.OTTERS}`, FIELD.width / 2, FIELD.groundY + 80);
  }

  function drawFPS(context) {
    const now = performance.now();
    if (fpsLabel.lastTime === 0) {
      fpsLabel.lastTime = now;
      fpsLabel.value = '0';
      return;
    }

    const diff = now - fpsLabel.lastTime;
    if (diff > 1000) {
      const fps = Math.round(1000 / diff);
      fpsLabel.value = fps.toString();
      fpsLabel.lastTime = now;
    }

    context.fillStyle = '#8b93a3';
    context.font = '14px system-ui';
    context.textAlign = 'left';
    context.fillText(`FPS: ${fpsLabel.value}`, FPS_COUNTER.x, FPS_COUNTER.y);
  }

  resize();
  window.addEventListener('resize', resize);

  return { draw };
}