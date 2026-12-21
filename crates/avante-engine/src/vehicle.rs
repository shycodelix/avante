//! The arcade vehicle. Not a tyre model with twenty-four coefficients — a car
//! with a torque curve, six fixed gears, a turbo that has to spool, and grip
//! that gives up when the wheel is turned too far at speed.
//!
//! Deterministic on purpose: the same inputs from the same state give the same
//! next state, which is what a ghost replay needs.

use std::f32::consts::{PI, TAU};

/// The gear ratios and final drive of a tuned street coupe. First is short for
/// the launch; sixth is long enough to sit at the limiter on the expressway.
pub const GEARS: [f32; 6] = [3.42, 2.31, 1.66, 1.28, 1.05, 0.86];
pub const FINAL_DRIVE: f32 = 3.9;

/// Tick rate the vehicle expects. The caller keeps the accumulator; the car
/// only ever sees one fixed step.
pub const STEP: f32 = 1.0 / 120.0;

/// How fast the car backs up, in metres per second. Brake from rest is a
/// reverse: a car that could only stop is a car that cannot leave the corner
/// it just drove into, and the clamp at zero was the bug behind that.
pub const REVERSE_SPEED: f32 = 8.0;

#[derive(Clone, Copy, Debug)]
pub struct Vehicle {
    /// Metres per second along the car's own heading.
    pub speed: f32,
    /// How far the nose is turned from the road, in radians (slip).
    pub drift: f32,
    /// Where the nose points, in radians: 0 is straight down the road, and the
    /// body moves along this heading rather than along an axis. A car that
    /// steers but never travels is a speedometer, not a vehicle.
    pub heading: f32,
    pub gear: u8,
    pub rpm: f32,
    pub boost: f32,
    pub top_speed: f32,
    pub accel: f32,
    pub grip: f32,
    pub spool: f32,
    pub handbrake: bool,
}

impl Vehicle {
    pub fn new(top_speed: f32, accel: f32, grip: f32, spool: f32) -> Self {
        Vehicle {
            speed: 0.0,
            drift: 0.0,
            heading: 0.0,
            gear: 1,
            rpm: 900.0,
            boost: 0.0,
            top_speed,
            accel,
            grip,
            spool,
            handbrake: false,
        }
    }

    /// Torque as a fraction of peak at a given rpm: a hill that peaks around
    /// 5,200 and falls away after 7,400, which is why a gear change is worth it.
    fn torque(rpm: f32) -> f32 {
        let x = (rpm - 5200.0) / 2600.0;
        (1.0 - x * x * 0.55).clamp(0.32, 1.0)
    }

    fn ratio(gear: u8) -> f32 {
        GEARS[(gear.clamp(1, 6) - 1) as usize] * FINAL_DRIVE
    }

    fn speed_of(&self, gear: u8) -> f32 {
        // 7,600 rpm in this gear, in metres per second.
        let wheel_rpm = 7600.0 / Self::ratio(gear);
        wheel_rpm * 0.075 / 0.32 * 0.42
    }

    /// One fixed step. `throttle` and `brake` are 0..1, `steer` is -1..1.
    pub fn step(&mut self, throttle: f32, brake: f32, steer: f32, auto: bool) -> f32 {
        self.rpm = 900.0 + (self.speed / self.top_speed.max(1.0)) * 6600.0;
        let torque = Self::torque(self.rpm);

        self.speed += throttle * self.accel * torque * STEP;
        self.speed -= brake * 9.0 * STEP;
        // Drag and rolling resistance: the reason lifting off slows you down.
        self.speed -= self.speed * 0.012 * STEP * (1.0 + self.speed / self.top_speed.max(1.0));

        // Turbo only builds under load, and only pays once it is spooled.
        if throttle > 0.1 {
            self.boost = (self.boost + self.spool * STEP * 0.9).min(1.0);
        } else {
            self.boost = (self.boost - STEP * 0.8).max(0.0);
        }
        self.speed += self.boost * 2.4 * STEP;

        // Gears: automatic in the arcade, or the driver's, and either way the
        // car will not sit on the limiter.
        let ceiling = self.speed_of(self.gear);
        if auto && self.speed > ceiling * 0.97 && self.gear < 6 {
            self.gear += 1;
        } else if auto && self.speed < self.speed_of(self.gear.saturating_sub(1).max(1)) * 0.62 && self.gear > 1 {
            self.gear -= 1;
        }

        // Lateral grip: the nose follows the wheel until the slip angle is too
        // big, then the car keeps going where it was going.
        let limit = (0.65 + self.grip * 0.35) * (1.0 - (self.speed / self.top_speed.max(1.0)).min(1.0) * 0.35);
        let wanted = steer * if self.handbrake { 1.35 } else { 0.95 };
        self.drift += (wanted - self.drift) * (STEP * 6.0) * limit;
        if self.handbrake {
            self.speed -= self.speed * 0.004;
        }

        // The nose follows the wheel, and the body follows the nose: yaw is the
        // slip the grip allowed actually turning, and `World::step_drive` moves
        // the chassis along it. Wrapped, so a car that circles all day keeps a
        // heading a camera can read rather than a number that grows forever.
        // Signed travel flips the nose response in reverse, not at rest.
        if self.speed.abs() > 0.5 {
            self.heading += self.drift * (self.speed / 30.0).clamp(-1.0, 1.0) * 1.9 * STEP;
            if self.heading > PI {
                self.heading -= TAU;
            } else if self.heading < -PI {
                self.heading += TAU;
            }
        }

        // A wall is a hard stop sideways: speed bleeds off the slip. The floor
        // is reverse, not zero: brake from rest backs the car out, and it backs
        // out at a speed a driver can hold rather than at its top speed.
        let scrub = 1.0 - (self.drift.abs() * 0.06).min(0.35);
        self.speed = (self.speed * scrub).clamp(-REVERSE_SPEED, self.top_speed * 1.02);
        self.speed
    }

    /// Shift by hand. Returns true when a gear actually changed.
    pub fn shift(&mut self, up: bool) -> bool {
        let next = if up { (self.gear + 1).min(6) } else { self.gear.saturating_sub(1).max(1) };
        if next == self.gear {
            return false;
        }
        self.gear = next;
        // A shift costs the boost it just spent.
        self.boost = (self.boost - 0.12).max(0.0);
        true
    }

    /// Metres travelled in one step, for the odometer and the ghost.
    pub fn travelled(&self) -> f32 {
        self.speed * STEP
    }

    /// Whether the car is going backwards. Derived, not stored: `speed` is the
    /// one number, and a second field would be a second truth to keep in step.
    /// A HUD draws a reversing light from this, not from the sign of a speed.
    pub fn reverse(&self) -> bool {
        self.speed < -0.05
    }
}
