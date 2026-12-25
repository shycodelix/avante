/* ---------------------------------------------------------------------------
   R-218 night-street extraction: signage, haze and the wet look.

   The whole selected MIT source files stay in `vendor/night-street` with
   LICENSE and AVANTE-PROVENANCE.md. This module is the small, dependency-free
   adaptation used by the Kanda lane: projecting blade signs that join the
   existing merged street materials (zero new draw calls), a deterministic
   forward-scattering haze colour for the existing fog, and wet darkening and
   roughness derived from the source's `dampField` mix.

   No animation state, timers or per-frame work live here: motion stays as it
   was. No source file is copied into MIT source; the formulas below are a
   compact port with the source paths named.
   --------------------------------------------------------------------------- */

export const NIGHT_STREET = {
  repo: "https://github.com/StarKnightt/night-street",
  branch: "master",
  commit: "15685fe5011d4645e27b68e68547912ae7f0f327",
  licence: "MIT",
  licenseSha256: "fe0317b05d6938c3804ab94a6e0145e28aae9ab92738cd5e883640c61840f42f",
};

const PHASE_GAIN = 0.8496;

/** Two-term Henyey-Greenstein phase from `src/scene/haze.ts` (`hazePhaseGLSL`). */
export function hazePhase(mu, gain = PHASE_GAIN) {
  const cosine = Math.max(-1, Math.min(1, Number(mu) || 0));
  const a = 1.1764 - 0.84 * cosine;
  const b = 1.0400 + 0.40 * cosine;
  const p = 0.78 * 0.8236 * Math.pow(a, -1.5) + 0.22 * 0.9600 * Math.pow(b, -1.5);
  return 1 + gain * (p - 0.5901);
}

function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function normalize(v) {
  const length = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / length, v[1] / length, v[2] / length];
}

/** Port of `skyPort` in `src/scene/haze.ts` for the horizon haze tint. */
export function hazeRadiance(dir, sun, halo = true) {
  const up = dir[1];
  const fl = Math.hypot(dir[0], dir[2]);
  const sl = Math.hypot(sun[0], sun[2]);
  const azW = Math.pow(Math.max(0, 0.5 + 0.5 * ((dir[0] * sun[0] + dir[2] * sun[2]) / Math.max(1e-4, fl * sl))), 4.6);
  const zen = [0.0850, 0.1300, 0.3600];
  const warm = [0.7400, 0.3900, 0.3450];
  const hSun = [3.4000, 1.4200, 0.4200];
  const hAway = [0.2000, 0.2000, 0.3100];
  const band = Math.pow(Math.max(0, 1 - Math.max(up, 0)), 5.6);
  const mid = Math.pow(Math.max(0, 1 - Math.max(up, 0)), 2.30);
  const ang = Math.acos(Math.max(-1, Math.min(1, dot(dir, sun))));
  const hal = halo ? Math.exp(-ang * 5.6) * 0.45 + Math.exp(-ang * 19.0) * 5.60 : 0;
  const glow = [1.60, 0.86, 0.34];
  return [0, 1, 2].map((i) => {
    const hc = hAway[i] + (hSun[i] - hAway[i]) * azW;
    const base = zen[i] + (warm[i] - zen[i]) * (mid * (0.14 + 0.86 * azW));
    let c = base + (hc - base) * band + hal * glow[i];
    if (up < 0) {
      const d = Math.min(1, -up * 1.15);
      const gnd = c * [0.52, 0.50, 0.54][i] + [0.030, 0.024, 0.026][i];
      c += (gnd - c) * (d * 0.85);
    }
    return c;
  });
}

function toHex(rgb) {
  const clamped = rgb.map((c) => Math.max(0, Math.min(1, c)));
  return (Math.round(clamped[0] * 255) << 16) | (Math.round(clamped[1] * 255) << 8) | Math.round(clamped[2] * 255);
}

/**
 * Direction-dependent fog colour for the lane. The existing FogExp2 keeps its
 * density; only its single colour becomes this warm/cool blend from the
 * night-street haze horizon constants.
 */
export function nightStreetHaze() {
  const sun = normalize([0.62, 0.11, 0.78]);
  const view = normalize([0.12, 0.02, -0.99]);
  const raw = hazeRadiance(view, sun, false);
  const max = Math.max(...raw) || 1;
  const scaled = raw.map((channel) => 0.08 + (channel / max) * 0.24);
  return {
    color: toHex(scaled),
    rgb: scaled,
    phase: hazePhase(dot(view, sun)),
    gain: PHASE_GAIN,
  };
}

/**
 * Wet darkening and roughness from `src/scene/materials.ts`: damp water
 * darkens by up to 0.34 and standing pools by up to 0.30, and roughness mixes
 * toward 0.075 for damp and 0.022 for pools.
 */
export function nightStreetWet({ damp = 0.45, pool = 0.22, baseRoughness = 0.65, baseColor = 0x38374a } = {}) {
  const wet = Math.max(0, Math.min(1, damp));
  const standing = Math.max(0, Math.min(1, pool));
  const darken = 1 - wet * 0.34 - standing * 0.30;
  let roughness = baseRoughness;
  roughness += (0.075 - roughness) * wet * 0.94;
  roughness += (0.022 - roughness) * standing * 0.96;
  const r = Math.round(((baseColor >> 16) & 255) * darken);
  const g = Math.round(((baseColor >> 8) & 255) * darken);
  const b = Math.round((baseColor & 255) * darken);
  return {
    damp: wet,
    pool: standing,
    darken,
    roughness: Math.max(0.022, roughness),
    color: (r << 16) | (g << 8) | b,
  };
}

/**
 * Projecting blades and enamel plates adapted from `src/world/signage.ts`:
 * blades sit between 2.9 m and 4.2 m, perpendicular to the frontage, so the
 * street reads as signage rather than only flat wall lettering. Positions are
 * placed off the walking line and are merged into existing lane materials.
 */
export function nightStreetSignage() {
  const wallX = 3.48;
  const blade = (side, z, y, width, height, color, glow = false) => ({
    side,
    z,
    y,
    width,
    height,
    depth: 0.055,
    x: side * (wallX - width / 2 - 0.02),
    color,
    glow,
    bracket: true,
  });
  return [
    blade(-1, -2.35, 4.04, 0.64, 0.44, 0x42162a),
    blade(1, 1.85, 4.16, 0.70, 0.42, 0x142b46),
    blade(-1, 5.15, 3.98, 0.48, 0.30, 0xffb676, true),
    blade(1, -5.05, 4.08, 0.56, 0.34, 0x8de8ff, true),
    { side: 1, z: 3.55, y: 2.62, width: 0.26, height: 0.34, depth: 0.03, x: 3.20, color: 0xd9c58d, glow: false, bracket: false, plate: true },
  ];
}
