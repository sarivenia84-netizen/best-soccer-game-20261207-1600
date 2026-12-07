// Meadow Derby — render.js
// Draws pitch, terraces, players, ball, shadows, effect layer
// All coordinates in FIELD space (1280×720), scaled to canvas

import { FIELD, PITCH, LINE_WIDTH, CENTRE_CIRCLE, HALF_LINE, PENALTY_AREA_TOP, PENALTY_AREA_BOTTOM, GOAL_AREA_TOP, GOAL_AREA_BOTTOM, GOAL_TOP, GOAL_BOTTOM, CORNER_ARCS, TERRACES, SCOREBOARD, CLOCK, FPS_COUNTER } from './config.js';
export const FIELD = FIELD;
export const PITCH = PITCH;
export const LINE_WIDTH = LINE_WIDTH;
export const CENTRE_CIRCLE = CENTRE_CIRCLE;
export const HALF_LINE = HALF_LINE;
export const PENALTY_AREA_TOP = PENALTY_AREA_TOP;
export const PENALTY_AREA_BOTTOM = PENALTY_AREA_BOTTOM;
export const GOAL_AREA_TOP = GOAL_AREA_TOP;
export const GOAL_AREA_BOTTOM = GOAL_AREA_BOTTOM;
export const GOAL_TOP = GOAL_TOP;
export const GOAL_BOTTOM = GOAL_BOTTOM;
export const CORNER_ARCS = CORNER_ARCS;
export const TERRACES = TERRACES;
export const SCOREBOARD = SCOREBOARD;
export const CLOCK = CLOCK;
export const FPS_COUNTER = FPS_COUNTER;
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

  // Enhanced drawField with pitch markings and terraces
  function drawField(state, players, ball) {
    const context = this.context;
    const { state: gameState } = state;
    
    // Fill sky
    context.fillStyle = '#87CEEB'; // sky blue
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    // Draw ground with stripe pattern
    drawGround(context);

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

    // Draw shadows (optional)
    // drawShadows(context, players, ball);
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
    // Top penalty area
    drawRectWithCorrection(context, PENALTY_AREA_TOP, '#FFFFFF', LINE_WIDTH);
    
    // Bottom penalty area
    drawRectWithCorrection(context, PENALTY_AREA_BOTTOM, '#FFFFFF', LINE_WIDTH);
  }

  function drawGoalAreas(context) {
    // Top goal area
    drawRectWithCorrection(context, GOAL_AREA_TOP, '#FFFFFF', LINE_WIDTH);
    
    // Bottom goal area
    drawRectWithCorrection(context, GOAL_AREA_BOTTOM, '#FFFFFF', LINE_WIDTH);
  }

  function drawGoals(context) {
    // Top goal
    context.fillStyle = '#FFFFFF';
    context.fillRect(GOAL_TOP.x, GOAL_TOP.y, GOAL_TOP.width, GOAL_TOP.height);
    
    // Bottom goal
    context.fillStyle = '#FFFFFF';
    context.fillRect(GOAL_BOTTOM.x, GOAL_BOTTOM.y, GOAL_BOTTOM.width, GOAL_BOTTOM.height);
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
    const { worldState, players, ball } = state;
    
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
      drawField(state.worldState, players, ball);
      
      // Draw HUD on top
      drawMatchState(context, state.clock, screen === 'paused' ? true : false, false);
    } else if (screen === 'over') {
      drawField(state.worldState, players, ball);
      
      // Draw full-time banner
      drawFullTimeBanner(context, matchClock.score);
      
      // Draw final score
      drawFinalScore(context, matchClock.score);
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