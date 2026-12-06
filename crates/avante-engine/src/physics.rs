//! Shapes, sweeps and the two queries the games actually need: a swept ray for
//! hitscan and a sphere push-out for walking and bumping.
//!
//! Everything here is pure: a shape and a ray in, a number out. That is what
//! makes the engine testable without a browser, and what lets the TypeScript
//! fallback mirror it line for line.

/// A sphere is a target, a bot head, a pickup — anything the arena shoots at.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Sphere {
    pub x: f32,
    pub y: f32,
    pub z: f32,
    pub r: f32,
}

/// An axis-aligned box is a wall, a crate, a floor slab.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Aabb {
    pub min: [f32; 3],
    pub max: [f32; 3],
}

impl Aabb {
    pub fn new(min: [f32; 3], max: [f32; 3]) -> Self {
        Aabb {
            min: [
                min[0].min(max[0]),
                min[1].min(max[1]),
                min[2].min(max[2]),
            ],
            max: [
                min[0].max(max[0]),
                min[1].max(max[1]),
                min[2].max(max[2]),
            ],
        }
    }

    pub fn contains(&self, p: [f32; 3]) -> bool {
        p[0] >= self.min[0]
            && p[0] <= self.max[0]
            && p[1] >= self.min[1]
            && p[1] <= self.max[1]
            && p[2] >= self.min[2]
            && p[2] <= self.max[2]
    }

    /// The shortest axis to leave by, and how far. Walking into a wall should
    /// stop the walk rather than teleport the body through it.
    pub fn push_out(&self, p: [f32; 3], radius: f32) -> Option<[f32; 3]> {
        let closest = [
            p[0].clamp(self.min[0], self.max[0]),
            p[1].clamp(self.min[1], self.max[1]),
            p[2].clamp(self.min[2], self.max[2]),
        ];
        let d = [p[0] - closest[0], p[1] - closest[1], p[2] - closest[2]];
        let dist_sq = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
        if dist_sq >= radius * radius {
            return None;
        }
        // Inside the box: leave along the axis with the least travel, and take
        // that axis's own direction with it — the cheap axis and the side you
        // leave by are the same decision.
        if dist_sq < 1e-8 {
            let mut axis = 0usize;
            let mut cost = f32::MAX;
            let mut sign = 1.0f32;
            for candidate in 0..3 {
                let low = (p[candidate] - self.min[candidate]).abs();
                let high = (self.max[candidate] - p[candidate]).abs();
                if low < cost {
                    axis = candidate;
                    cost = low;
                    sign = -1.0;
                }
                if high < cost {
                    axis = candidate;
                    cost = high;
                    sign = 1.0;
                }
            }
            let mut out = p;
            out[axis] += sign * (radius + cost + 1e-4);
            return Some(out);
        }
        let dist = dist_sq.sqrt();
        if dist <= 1e-6 {
            return None;
        }
        let scale = (radius - dist) / dist;
        Some([p[0] + d[0] * scale, p[1] + d[1] * scale, p[2] + d[2] * scale])
    }
}

/// A ray in space, normalised by the caller.
#[derive(Clone, Copy, Debug)]
pub struct Ray {
    pub origin: [f32; 3],
    pub dir: [f32; 3],
    pub max: f32,
}

/// Nearest `t` along the ray where it enters the sphere, if it does.
pub fn ray_sphere(ray: &Ray, sphere: &Sphere) -> Option<f32> {
    let oc = [
        ray.origin[0] - sphere.x,
        ray.origin[1] - sphere.y,
        ray.origin[2] - sphere.z,
    ];
    let b = oc[0] * ray.dir[0] + oc[1] * ray.dir[1] + oc[2] * ray.dir[2];
    let c = oc[0] * oc[0] + oc[1] * oc[1] + oc[2] * oc[2] - sphere.r * sphere.r;
    let disc = b * b - c;
    if disc < 0.0 {
        return None;
    }
    let root = disc.sqrt();
    let mut t = -b - root;
    if t < 0.0 {
        t = -b + root;
    }
    if t < 0.0 || t > ray.max {
        return None;
    }
    Some(t)
}

/// Slab test for a box. Returns the entry distance, so a wall stops a bullet the
/// same way it stops a walk.
pub fn ray_aabb(ray: &Ray, aabb: &Aabb) -> Option<f32> {
    let mut tmin = 0.0f32;
    let mut tmax = ray.max;
    for axis in 0..3 {
        let d = ray.dir[axis];
        let o = ray.origin[axis];
        if d.abs() < 1e-8 {
            if o < aabb.min[axis] || o > aabb.max[axis] {
                return None;
            }
            continue;
        }
        let inv = 1.0 / d;
        let mut t1 = (aabb.min[axis] - o) * inv;
        let mut t2 = (aabb.max[axis] - o) * inv;
        if t1 > t2 {
            std::mem::swap(&mut t1, &mut t2);
        }
        tmin = tmin.max(t1);
        tmax = tmax.min(t2);
        if tmin > tmax {
            return None;
        }
    }
    if tmin < 0.0 {
        // Origin inside: the exit distance is the useful number.
        return if tmax >= 0.0 { Some(0.0) } else { None };
    }
    Some(tmin)
}

/// One fixed step of a walking body: gravity, ground snap and wall push-out.
pub fn step_body(position: &mut [f32; 3], velocity: &mut [f32; 3], dt: f32, walls: &[Aabb], radius: f32, ground: f32) {
    position[0] += velocity[0] * dt;
    position[1] += velocity[1] * dt;
    position[2] += velocity[2] * dt;
    velocity[1] -= 22.0 * dt;
    if position[1] < ground + radius {
        position[1] = ground + radius;
        if velocity[1] < 0.0 {
            velocity[1] = 0.0;
        }
    }
    for wall in walls {
        if let Some(out) = wall.push_out(*position, radius) {
            *position = out;
        }
    }
}
