// Meadow Derby — ball.js
// Ball class: physics, possession, shot "lift"
// Uses vector physics with 2D velocity

import { BALL, FIELD } from './config.js';
export const BALL = BALL;
export const FIELD = FIELD;

/**
 * Creates a ball with physics properties at the given position.
 * @param {number} x - Starting x position
 * @param {number} y - Starting y position
 * @returns {object} Ball object with position, velocity, and update method
 */
export function createBall(x, y) {
  const ball = {
    x,
    y,
    vx: 0,
    vy: 0,
    radius: BALL.radius,
    grounded: false,
    // Possession tracking: which player last touched the ball
    // null = no one, 'neutral' = rolling freely, 'teammate' = player has possession
    possession: null,
    // Shot charge state
    isChargingShot: false,
    shotCharge: 0,
    shotLift: 0,

    // Update ball physics for one fixed step
    update: function(dt, direction, shoot, charged, mouseX, mouseY) {
      // Apply friction when grounded
      if (this.grounded) {
        const friction = BALL.friction;
        this.vx *= friction;
        this.vy *= friction;

        // If velocity is very small, stop
        if (Math.abs(this.vx) < 0.5 && Math.abs(this.vy) < 0.5) {
          this.vx = 0;
          this.vy = 0;
          this.grounded = true;
        }
      }

      // Apply gravity/float when not grounded (during shot)
      if (!this.grounded) {
        // Simple gravity simulation - ball arcs upward then down
        this.vy += 0.3 * dt; // gravity
      }

      // Update position
      this.x += this.vx * dt;
      this.y += this.vy * dt;

      // Wall bounce - left/right boundaries
      if (this.x - this.radius < 0) {
        this.x = this.radius;
        this.vx = -this.vx * 0.8; // loss on bounce
      }
      if (this.x + this.radius > FIELD.width) {
        this.x = FIELD.width - this.radius;
        this.vx = -this.vx * 0.8;
      }

      // Wall bounce - top/bottom (before ground line)
      if (this.y - this.radius < 0) {
        this.y = this.radius;
        this.vy = -this.vy * 0.8;
      }

      // Ground collision - pitch ground line
      if (this.y + this.radius > FIELD.groundY) {
        this.y = FIELD.groundY - this.radius;
        this.vy = -this.vy * BALL.restitution;
        this.vx *= 0.9; // some horizontal energy loss
        this.grounded = true;
      }

      // Shot charging logic
      if (shoot && !this.isChargingShot) {
        this.isChargingShot = true;
        this.shotCharge = 0;
      }

      if (this.isChargingShot) {
        this.shotCharge += dt;
        // Visual lift scale based on charge - rises more with more charge
        this.shotLift = Math.min(1.0, this.shotCharge / 2.0); // 2s for full charge

        // Release shot when charge is released or maxed out
        if (charged || this.shotCharge >= 3.0) {
          this.releaseShot(mouseX, mouseY);
          this.isChargingShot = false;
        }
      }
    },

    // Release the shot toward mouse aim direction
    releaseShot: function(mouseX, mouseY) {
      // Calculate direction from ball to mouse
      const dx = mouseX - this.x;
      const dy = mouseY - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;

      // Normalize and set velocity based on charge
      const power = Math.min(1.0, this.shotCharge / 3.0) * 800; // max 800 px/s

      this.vx = (dx / dist) * power * BALL.speedBoostOnGoal;
      this.vy = (dy / dist) * power * BALL.speedBoostOnGoal;
      this.grounded = false;
      this.shotLift = 0;
      this.shotCharge = 0;
      this.isChargingShot = false;
    },

    // Reset ball to starting position
    reset: function() {
      this.x = FIELD.width / 2;
      this.y = FIELD.groundY / 2;
      this.vx = 0;
      this.vy = 0;
      this.grounded = true;
      this.possession = null;
      this.isChargingShot = false;
      this.shotCharge = 0;
      this.shotLift = 0;
    }
  };

  ball.reset();
  return ball;
}