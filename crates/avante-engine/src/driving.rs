//! The wheel-level vehicle controller: a torque curve, an automatic gearbox with
//! shift points, per-wheel grip and slip, a handbrake, speed-sensitive steering
//! lock, and a `wheelRadius` contact solver that tells a renderer whether each
//! wheel is on the ground and how fast it is spinning.
//!
//! [`crate::vehicle::Vehicle`] is the arcade car the arena drives: one speed, one
//! slip angle, one heading. It makes a good lap and a bad drift, because it has
//! no wheels. This module is the one a city needs, where the player can feel the
//! front end wash out on a wet corner and the handbrake rotate the car.
//!
//! Everything is per-wheel and per-step, deterministic, and allocation-free:
//! callers pass a frame delta into [`Car::advance`] and get whole 120 Hz steps
//! back, the same accumulator contract as [`crate::body`].

use std::f32::consts::TAU;

use crate::body::{Accumulator, DT};

/// How many wheels a car has. Fixed-size arrays everywhere, because a car with
/// a variable wheel count is a car whose state hash depends on a Vec.
pub const WHEELS: usize = 4;
/// Front-left, front-right, rear-left, rear-right.
pub const FRONT_LEFT: usize = 0;
pub const FRONT_RIGHT: usize = 1;

/// A point on the engine's torque curve: rpm, newton-metres.
pub type TorquePoint = (f32, f32);

/// A torque curve sampled at a handful of points with linear interpolation.
/// A real engine is a curve; a single `accel` number is why arcade cars all feel
/// the same.
#[derive(Clone, Copy, Debug)]
pub struct TorqueCurve {
    points: [TorquePoint; 6],
}

impl TorqueCurve {
    pub const STREET: TorqueCurve = TorqueCurve {
        // Idle, then the rise, the plateau and the fall past the limiter.
        points: [
            (1000.0, 120.0),
            (2400.0, 210.0),
            (3800.0, 300.0),
            (5200.0, 340.0),
            (6600.0, 300.0),
            (7600.0, 205.0),
        ],
    };

    pub fn new(points: [TorquePoint; 6]) -> Self {
        let mut sorted = points;
        sorted.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap_or(std::cmp::Ordering::Equal));
        TorqueCurve { points: sorted }
    }

    pub fn torque(&self, rpm: f32) -> f32 {
        let first = self.points[0];
        let last = self.points[self.points.len() - 1];
        if rpm <= first.0 {
            return first.1;
        }
        if rpm >= last.0 {
            return last.1;
        }
        for window in self.points.windows(2) {
            let (low_rpm, low_torque) = window[0];
            let (high_rpm, high_torque) = window[1];
            if rpm <= high_rpm {
                let t = (rpm - low_rpm) / (high_rpm - low_rpm);
                return low_torque + (high_torque - low_torque) * t;
            }
        }
        last.1
    }

    /// Where the curve is fattest, which is where an automatic wants to hold a
    /// gear.
    pub fn peak(&self) -> TorquePoint {
        let mut best = self.points[0];
        for point in &self.points {
            if point.1 > best.1 {
                best = *point;
            }
        }
        best
    }

    pub fn limiter(&self) -> f32 {
        self.points[self.points.len() - 1].0
    }
}

/// What the gearbox did on this step. A HUD and an audio mixer both read it.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Shift {
    Held,
    Up(u8),
    Down(u8),
}

/// A forward gearbox with shift points and a shift time. Automatic by default,
/// because a keyboard has no clutch.
#[derive(Clone, Copy, Debug)]
pub struct Gearbox {
    pub ratios: [f32; 6],
    pub final_drive: f32,
    pub gear: u8,
    /// Up-shift rpm and down-shift rpm. The gap is the hysteresis that stops a
    /// box hunting at the shift point.
    pub up_at: f32,
    pub down_at: f32,
    /// Seconds a shift takes; the engine takes no load until it ends.
    pub shift_time: f32,
    pub shifting: f32,
}

impl Default for Gearbox {
    fn default() -> Self {
        Gearbox {
            ratios: crate::vehicle::GEARS,
            final_drive: crate::vehicle::FINAL_DRIVE,
            gear: 1,
            up_at: 6800.0,
            down_at: 2600.0,
            shift_time: 0.18,
            shifting: 0.0,
        }
    }
}

impl Gearbox {
    pub fn ratio(&self, gear: u8) -> f32 {
        let index = (gear.clamp(1, 6) - 1) as usize;
        self.ratios[index] * self.final_drive
    }

    pub fn shifting(&self) -> bool {
        self.shifting > 0.0
    }

    /// Advance the shift timer and, if due, change gears. The rule is rpm-based
    /// rather than speed-based because a gearbox that shifts on speed forgets
    /// that first gear exists on a hill.
    pub fn update(&mut self, rpm: f32, throttle: f32, automatic: bool) -> Shift {
        if self.shifting > 0.0 {
            self.shifting = (self.shifting - DT).max(0.0);
        }
        if !automatic || self.shifting() {
            return Shift::Held;
        }
        // Lifting off below the up-shift point must not shift up, so the
        // throttle is part of the rule.
        if rpm > self.up_at && self.gear < 6 && throttle > 0.05 {
            self.gear += 1;
            self.shifting = self.shift_time;
            return Shift::Up(self.gear);
        }
        if rpm < self.down_at && self.gear > 1 {
            self.gear -= 1;
            self.shifting = self.shift_time;
            return Shift::Down(self.gear);
        }
        Shift::Held
    }

    /// Manual change, refused mid-shift.
    pub fn shift(&mut self, up: bool) -> bool {
        if self.shifting() {
            return false;
        }
        let next = if up { (self.gear + 1).min(6) } else { self.gear.saturating_sub(1).max(1) };
        if next == self.gear {
            return false;
        }
        self.gear = next;
        self.shifting = self.shift_time;
        true
    }
}

/// One wheel. All four are kept explicitly: a car with one slip number cannot
/// understeer, and a renderer cannot spin one wheel.
#[derive(Clone, Copy, Debug)]
pub struct Wheel {
    /// Offset from the chassis centre, in chassis space: x right, y up, z back.
    pub offset: [f32; 3],
    pub radius: f32,
    /// Grip coefficient. The rear pair is higher on a rear-drive car.
    pub grip: f32,
    /// Driven by the engine.
    pub driven: bool,
    /// Steered by the wheel.
    pub steered: bool,
    /// Longitudinal slip, -1..1: positive is spinning up under power.
    pub slip: f32,
    /// Lateral slip, -1..1: positive is the wheel sliding right.
    pub lateral: f32,
    /// Whether the wheel is touching the ground this step.
    pub contact: bool,
    /// Height of the wheel centre above the ground contact, in metres. The
    /// renderer places the wheel from this, and a suspension can read it.
    pub compression: f32,
    /// Angular speed in radians per second, from the contact solver.
    pub spin: f32,
}

impl Wheel {
    pub fn new(offset: [f32; 3], radius: f32, grip: f32) -> Self {
        Wheel {
            offset,
            radius,
            grip,
            driven: false,
            steered: false,
            slip: 0.0,
            lateral: 0.0,
            contact: false,
            compression: 0.0,
            spin: 0.0,
        }
    }
}

/// The car: chassis state, gearbox, engine and four wheels.
#[derive(Clone, Copy, Debug)]
pub struct Car {
    /// Metres per second along the body's forward axis.
    pub speed: f32,
    /// Radians, wrapped. 0 points down -Z, the convention the scene tree uses.
    pub heading: f32,
    /// Yaw rate, radians per second.
    pub yaw: f32,
    pub rpm: f32,
    pub gearbox: Gearbox,
    pub curve: TorqueCurve,
    pub wheels: [Wheel; WHEELS],
    pub throttle: f32,
    pub brake: f32,
    pub steer: f32,
    /// The handbrake locks the rear axle: no drive, no lateral grip.
    pub handbrake: bool,
    /// How far the front wheels can turn at a standstill, radians.
    pub steer_lock: f32,
    /// How much speed shrinks that lock. Real steering is not linear, and a
    /// keyboard car that turns as hard at 60 m/s as at 5 is undrivable.
    pub steer_falloff: f32,
    pub mass: f32,
    pub top_speed: f32,
    /// Distance the chassis floats above the road, for the contact solver.
    pub ride_height: f32,
}

impl Default for Car {
    fn default() -> Self {
        let wheelbase = 1.3;
        let track = 0.8;
        let mut wheels = [
            Wheel::new([-track, -0.3, -wheelbase], 0.34, 1.25),
            Wheel::new([track, -0.3, -wheelbase], 0.34, 1.25),
            Wheel::new([-track, -0.3, wheelbase], 0.34, 1.35),
            Wheel::new([track, -0.3, wheelbase], 0.34, 1.35),
        ];
        wheels[FRONT_LEFT].steered = true;
        wheels[FRONT_RIGHT].steered = true;
        wheels[2].driven = true;
        wheels[3].driven = true;
        Car {
            speed: 0.0,
            heading: 0.0,
            yaw: 0.0,
            rpm: 900.0,
            gearbox: Gearbox::default(),
            curve: TorqueCurve::STREET,
            wheels,
            throttle: 0.0,
            brake: 0.0,
            steer: 0.0,
            handbrake: false,
            steer_lock: 0.55,
            steer_falloff: 0.045,
            mass: 1240.0,
            top_speed: 62.0,
            ride_height: 0.12,
        }
    }
}

/// The steering lock available at a speed: wide at rest, narrow at the top end.
pub fn lock_at(car: &Car) -> f32 {
    let speed = car.speed.abs();
    car.steer_lock / (1.0 + speed * car.steer_falloff)
}

/// What the contact solver found for one wheel.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Contact {
    pub index: usize,
    /// Wheel centre to the ground, along the surface normal.
    pub distance: f32,
    pub compression: f32,
    pub contact: bool,
    /// Ground speed under the wheel, so the renderer can spin it correctly.
    pub spin: f32,
}

impl Car {
    /// Chassis-space offset of a wheel rotated into world space.
    pub fn wheel_world(&self, index: usize) -> [f32; 3] {
        let wheel = self.wheels[index];
        let (sin, cos) = self.heading.sin_cos();
        [
            wheel.offset[0] * cos + wheel.offset[2] * sin,
            wheel.offset[1],
            -wheel.offset[0] * sin + wheel.offset[2] * cos,
        ]
    }

    /// Solve wheel contact against a ground height function. `wheel_radius`
    /// lives on each wheel, so a car with mismatched tyres reports mismatched
    /// spin instead of averaging them away.
    ///
    /// `ground` returns the surface height under an (x, z) point; `None` means
    /// there is no ground there, which is how a car reports itself airborne over
    /// a jump.
    pub fn solve_contacts(
        &mut self,
        origin: [f32; 3],
        ground: impl Fn(f32, f32) -> Option<f32>,
    ) -> [Contact; WHEELS] {
        let mut contacts = [Contact {
            index: 0,
            distance: 0.0,
            compression: 0.0,
            contact: false,
            spin: 0.0,
        }; WHEELS];
        let travel = self.ride_height + 0.14;
        for index in 0..WHEELS {
            let offset = self.wheel_world(index);
            let x = origin[0] + offset[0];
            let z = origin[2] + offset[2];
            let wheel = &mut self.wheels[index];
            let centre_y = origin[1] + offset[1];
            match ground(x, z) {
                Some(surface) => {
                    let clearance = centre_y - surface;
                    // An unsprung wheel hangs `travel` below the chassis; if the
                    // ground is inside that, it is loaded.
                    let compression = (travel - (clearance - wheel.radius)).clamp(0.0, travel);
                    let contact = clearance <= wheel.radius + travel;
                    wheel.contact = contact;
                    wheel.compression = compression;
                    if contact {
                        // Spin follows the ground speed, plus any wheelspin the
                        // engine is putting through a driven tyre.
                        wheel.spin = (self.speed / wheel.radius.max(0.05))
                            + wheel.slip * 12.0;
                    } else {
                        wheel.spin *= 0.98;
                    }
                    contacts[index] = Contact {
                        index,
                        distance: (clearance - wheel.radius).max(0.0),
                        compression,
                        contact,
                        spin: wheel.spin,
                    };
                }
                None => {
                    wheel.contact = false;
                    wheel.compression = 0.0;
                    wheel.spin *= 0.98;
                    contacts[index] = Contact {
                        index,
                        distance: f32::INFINITY,
                        compression: 0.0,
                        contact: false,
                        spin: wheel.spin,
                    };
                }
            }
        }
        contacts
    }

    /// The number of wheels on the ground. A jump needs zero, a slide on two.
    pub fn grounded(&self) -> usize {
        self.wheels.iter().filter(|wheel| wheel.contact).count()
    }

    /// One fixed step with the controls as they are. Returns the gear event so a
    /// caller can play a shift sound without diffing the gear itself.
    pub fn step(&mut self) -> Shift {
        // Engine speed follows the driven wheels through the gearbox, not the
        // road speed directly: that is why a downshift raises the revs.
        let gear_ratio = self.gearbox.ratio(self.gearbox.gear);
        let wheel_speed = self.speed.abs() / 0.34;
        let target_rpm = (wheel_speed * gear_ratio * 60.0 / TAU).clamp(900.0, self.curve.limiter());
        // The revs track the gear the box is in *now*. Freezing them during a
        // shift is what makes a box chain up-shifts: the rpm that triggered the
        // shift is still on the clock when the next decision is made.
        self.rpm += (target_rpm - self.rpm) * (DT * 8.0).min(1.0);
        let shift = self.gearbox.update(self.rpm, self.throttle, true);

        let torque = self.curve.torque(self.rpm) * self.throttle;
        // A shift takes the load off; a handbrake takes the drive off the rear.
        let loaded = if self.gearbox.shifting() || self.handbrake { 0.0 } else { torque };
        let drive = loaded * gear_ratio / 0.34 / self.mass;
        self.speed += drive * DT;

        self.speed -= self.brake * 9.0 * DT;
        // Drag rises with the square of speed, which is what caps a car.
        self.speed -= self.speed * self.speed.abs() * 0.0009 * DT;
        self.speed -= self.speed * 0.25 * DT;

        // Per-wheel grip: the front pair decides whether the car turns, the rear
        // whether it stays straight. Wet ground is `grip * 0.6` from the caller.
        let lock = lock_at(self);
        let steered = self.steer.clamp(-1.0, 1.0) * lock;
        let front_slip = (steered / lock.max(1e-3)).abs().min(1.0);
        let corner_speed = front_slip * self.speed.abs() / 18.0;
        // The front axle decides how much turn the car can ask for; the rear
        // decides how long the car keeps it. A locked rear axle (handbrake) is
        // what turns "slow down" into "rotate".
        let front_grip: f32 = self.wheels[..2].iter().map(|wheel| wheel.grip).sum::<f32>() * 0.5;
        let rear_grip: f32 = self.wheels[2..].iter().map(|wheel| wheel.grip).sum::<f32>() * 0.5;
        let grip = front_grip.min(1.4);

        // Yaw: the wheels ask for a turn, physics allows `grip` of it.
        let wanted_yaw = steered * (self.speed.abs() / 6.0).min(1.4) * 1.6;
        let allowed = wanted_yaw * grip;
        self.yaw += (allowed - self.yaw) * (DT * 7.0).min(1.0);
        if self.handbrake {
            // The tail steps out: the rear grip that was holding the line is
            // gone, so the same steering angle rotates the car further.
            self.yaw *= 1.0 + DT * (1.0 + rear_grip) * 6.0;
        }
        self.heading += self.yaw * DT;
        if self.heading > std::f32::consts::PI {
            self.heading -= TAU;
        } else if self.heading < -std::f32::consts::PI {
            self.heading += TAU;
        }

        // Slip per wheel, left to right, so the renderer can smoke one tyre.
        for index in 0..WHEELS {
            let wheel = &mut self.wheels[index];
            let asked = if wheel.driven && !self.handbrake { self.throttle } else { 0.0 };
            let capacity = wheel.grip.max(0.01);
            wheel.slip += ((asked * 2.0 - wheel.slip) * DT * 6.0).min(capacity * 6.0 * DT);
            wheel.slip = wheel.slip.clamp(-1.0, 1.0);
            if self.handbrake && !wheel.steered {
                // The rear axle is locked: it slides whatever the corner is
                // asking for, and the corner cannot talk it back. This is the
                // number that lights the tyre smoke and the skid sound.
                wheel.lateral = (wheel.lateral + 4.0 * DT).min(1.0);
            } else {
                wheel.lateral = (corner_speed - wheel.lateral * grip).clamp(-1.0, 1.0)
                    * (if wheel.steered { 1.0 } else { 0.4 });
            }
        }

        // Speed trim: the slip the grip could not hold is scrubbed off, and a
        // car cannot exceed its top speed downhill either.
        let scrub = 1.0 - (corner_speed * 0.05).min(0.2);
        self.speed = (self.speed * scrub).clamp(-12.0, self.top_speed);
        shift
    }

    /// Whole 120 Hz steps for a frame delta, through the shared accumulator
    /// contract. Returns the gear event of the last step, if one happened.
    pub fn advance(&mut self, accumulator: &mut Accumulator, frame_dt: f32) -> Option<Shift> {
        let steps = accumulator.advance(frame_dt);
        let mut last = None;
        for _ in 0..steps {
            let shift = self.step();
            if shift != Shift::Held {
                last = Some(shift);
            }
        }
        last
    }

    /// Forward speed for a HUD, and the odometer increment for a step.
    pub fn travelled(&self) -> f32 {
        self.speed * DT
    }

}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_torque_curve_peaks_where_it_says_and_interpolates() {
        let curve = TorqueCurve::STREET;
        assert_eq!(curve.peak(), (5200.0, 340.0));
        assert!((curve.torque(1000.0) - 120.0).abs() < 1e-3);
        // Halfway between 3800 (300) and 5200 (340).
        assert!((curve.torque(4500.0) - 320.0).abs() < 1e-3);
        // Below idle and above the limiter clamp.
        assert_eq!(curve.torque(0.0), 120.0);
        assert_eq!(curve.torque(9000.0), 205.0);
        // A custom curve is sorted, so a caller may pass points in any order.
        let custom = TorqueCurve::new([
            (6000.0, 200.0),
            (2000.0, 100.0),
            (4000.0, 300.0),
            (1000.0, 50.0),
            (3000.0, 220.0),
            (5000.0, 280.0),
        ]);
        assert_eq!(custom.peak(), (4000.0, 300.0));
        assert!((custom.torque(5000.0) - 280.0).abs() < 1e-3);
    }

    #[test]
    fn the_gearbox_upshifts_at_its_point_and_does_not_hunt() {
        let mut gearbox = Gearbox::default();
        // Below the up-shift point: nothing.
        assert_eq!(gearbox.update(6000.0, 1.0, true), Shift::Held);
        // Over it: up one gear, and the shift timer blocks a second change.
        assert_eq!(gearbox.update(7000.0, 1.0, true), Shift::Up(2));
        assert!(gearbox.shifting());
        assert_eq!(gearbox.update(7300.0, 1.0, true), Shift::Held);
        // The timer runs out after shift_time.
        for _ in 0..40 {
            gearbox.update(5000.0, 1.0, true);
        }
        assert!(!gearbox.shifting());
        // Hysteresis: just under the up point is not a down shift.
        assert_eq!(gearbox.update(6700.0, 1.0, true), Shift::Held);
        // Well below the down point, it drops a gear.
        assert_eq!(gearbox.update(2000.0, 1.0, true), Shift::Down(1));
        // Manual mode holds what the driver chose.
        let mut manual = Gearbox {
            gear: 3,
            ..Default::default()
        };
        assert_eq!(manual.update(7000.0, 1.0, false), Shift::Held);
        assert_eq!(manual.gear, 3);
        // Lifting off means no up-shift, even at the limiter.
        let mut coasting = Gearbox::default();
        assert_eq!(coasting.update(7400.0, 0.0, true), Shift::Held);
    }

    #[test]
    fn steering_lock_narrows_with_speed() {
        let mut car = Car::default();
        let at_rest = lock_at(&car);
        assert!((at_rest - 0.55).abs() < 1e-3);
        car.speed = 30.0;
        let fast = lock_at(&car);
        assert!(fast < at_rest * 0.5, "lock at 30 m/s {fast} vs {at_rest}");
        car.speed = 60.0;
        assert!(lock_at(&car) < fast);
    }

    #[test]
    fn a_throttle_step_pulls_through_the_gears() {
        let mut car = Car {
            throttle: 1.0,
            ..Default::default()
        };
        let mut accumulator = Accumulator::new();
        let mut ups = 0;
        // Ten seconds of full throttle.
        for _ in 0..600 {
            if let Some(Shift::Up(_)) = car.advance(&mut accumulator, 1.0 / 60.0) {
                ups += 1;
            }
        }
        assert!(car.speed > 10.0, "speed after ten seconds {}", car.speed);
        assert!(ups >= 1, "the box never shifted up");
        assert!(car.gearbox.gear > 1);
        assert!(car.rpm > 900.0);
    }

    #[test]
    fn the_handbrake_costs_rear_grip_and_adds_rotation() {
        let mut plain = Car {
            speed: 20.0,
            steer: 1.0,
            throttle: 1.0,
            ..Default::default()
        };
        let mut braking = plain;
        braking.handbrake = true;
        for _ in 0..60 {
            plain.step();
            braking.step();
        }
        assert!(
            braking.yaw.abs() > plain.yaw.abs(),
            "handbrake yaw {} vs plain {}",
            braking.yaw,
            plain.yaw
        );
        // The rear tyres lose grip, so their lateral slip is larger.
        assert!(braking.wheels[2].lateral.abs() >= plain.wheels[2].lateral.abs());
    }

    #[test]
    fn the_contact_solver_reports_contact_and_wheelspin() {
        let mut car = Car {
            speed: 12.0,
            ..Default::default()
        };
        // Flat ground at y = 0, chassis at ride height.
        let contacts = car.solve_contacts([0.0, 0.34, 0.0], |_x, _z| Some(0.0));
        for contact in &contacts {
            assert!(contact.contact, "wheel {} should touch", contact.index);
            assert!(contact.compression > 0.0);
            assert!(contact.spin > 0.0, "a rolling wheel spins");
        }
        assert_eq!(car.grounded(), WHEELS);
        assert!((contacts[0].spin - 12.0 / 0.34).abs() < 1e-3);

        // A ledge under two wheels only: the car is on two, and the others hang.
        let split = car.solve_contacts([0.0, 0.34, 0.0], |x, _z| if x < 0.0 { Some(0.0) } else { None });
        // Left wheels are on the ledge, right wheels are over the void.
        assert_eq!(split.iter().filter(|contact| contact.contact).count(), 2);
        assert!(!split[FRONT_RIGHT].contact);
        assert!(split[FRONT_LEFT].contact);
        assert_eq!(car.grounded(), 2);
    }

    #[test]
    fn a_car_over_a_jump_reports_itself_airborne() {
        let mut car = Car::default();
        let contacts = car.solve_contacts([0.0, 4.0, 0.0], |_x, _z| Some(0.0));
        assert!(contacts.iter().all(|contact| !contact.contact));
        assert_eq!(car.grounded(), 0);
        // An unsprung wheel keeps a little spin while it is off the ground.
        assert!(contacts[0].spin == 0.0);
    }

    #[test]
    fn a_replayed_drive_reaches_the_same_state() {
        let run = || {
            let mut car = Car::default();
            let mut accumulator = Accumulator::new();
            for frame in 0..300 {
                car.throttle = if frame < 200 { 1.0 } else { 0.0 };
                car.steer = if frame % 40 < 20 { 0.6 } else { -0.6 };
                car.brake = if frame > 260 { 0.4 } else { 0.0 };
                car.advance(&mut accumulator, 1.0 / 60.0);
            }
            let mut hash = crate::world::Digest::default();
            hash.write_f32(car.speed);
            hash.write_f32(car.heading);
            hash.write_f32(car.yaw);
            hash.write_f32(car.rpm);
            hash.write_u32(car.gearbox.gear as u32);
            for wheel in car.wheels.iter() {
                hash.write_f32(wheel.slip);
                hash.write_f32(wheel.lateral);
                hash.write_f32(wheel.spin);
            }
            hash.finish()
        };
        assert_eq!(run(), run());
    }
}
