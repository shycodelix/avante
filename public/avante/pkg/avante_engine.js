/**
 * One scene, owned by JavaScript. Dropping it on the JS side frees it here.
 */
export class Avante {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        AvanteFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_avante_free(ptr, 0);
    }
    /**
     * One call per frame. `flags` matches the raw ABI: 1 fire, 2 jump, 4 auto
     * shift, 8 handbrake.
     * @param {number} dt
     * @param {number} forward
     * @param {number} right
     * @param {number} throttle
     * @param {number} brake
     * @param {number} steer
     * @param {number} flags
     * @returns {number}
     */
    advance(dt, forward, right, throttle, brake, steer, flags) {
        const ret = wasm.avante_advance(this.__wbg_ptr, dt, forward, right, throttle, brake, steer, flags);
        return ret >>> 0;
    }
    /**
     * The scene as the studio's cartridge format, already serialised.
     * @returns {string}
     */
    cartridge() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.avante_cartridge(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * A shot: counts, and stores what it hit for `last_hit`.
     * @param {number} dx
     * @param {number} dy
     * @param {number} dz
     * @param {number} max
     * @returns {number}
     */
    fire(dx, dy, dz, max) {
        const ret = wasm.avante_fire(this.__wbg_ptr, dx, dy, dz, max);
        return ret;
    }
    /**
     * @returns {number}
     */
    gear() {
        const ret = wasm.avante_gear(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    last_hit() {
        const ret = wasm.avante_last_hit(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {boolean}
     */
    last_hit_target() {
        const ret = wasm.avante_last_hit_target(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * @param {number} id
     * @param {number} x
     * @param {number} y
     * @param {number} z
     * @returns {boolean}
     */
    move_target(id, x, y, z) {
        const ret = wasm.avante_move_target(this.__wbg_ptr, id, x, y, z);
        return ret !== 0;
    }
    /**
     * @param {number} seed
     */
    constructor(seed) {
        const ret = wasm.avante_new(seed);
        this.__wbg_ptr = ret;
        AvanteFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * A ray that answers without counting as a shot: camera arms, line of sight.
     * @param {number} dx
     * @param {number} dy
     * @param {number} dz
     * @param {number} max
     * @returns {number}
     */
    query(dx, dy, dz, max) {
        const ret = wasm.avante_query(this.__wbg_ptr, dx, dy, dz, max);
        return ret;
    }
    /**
     * @returns {number}
     */
    respawn() {
        const ret = wasm.avante_respawn(this.__wbg_ptr);
        return ret;
    }
    /**
     * @param {boolean} on
     */
    set_driving(on) {
        wasm.avante_set_driving(this.__wbg_ptr, on);
    }
    /**
     * @param {boolean} up
     * @returns {boolean}
     */
    shift(up) {
        const ret = wasm.avante_shift(this.__wbg_ptr, up);
        return ret !== 0;
    }
    /**
     * @param {number} min_x
     * @param {number} min_y
     * @param {number} min_z
     * @param {number} max_x
     * @param {number} max_y
     * @param {number} max_z
     * @returns {number}
     */
    spawn_box(min_x, min_y, min_z, max_x, max_y, max_z) {
        const ret = wasm.avante_spawn_box(this.__wbg_ptr, min_x, min_y, min_z, max_x, max_y, max_z);
        return ret >>> 0;
    }
    /**
     * @param {number} x
     * @param {number} y
     * @param {number} z
     * @param {number} r
     * @returns {number}
     */
    spawn_target(x, y, z, r) {
        const ret = wasm.avante_spawn_target(this.__wbg_ptr, x, y, z, r);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    speed() {
        const ret = wasm.avante_speed(this.__wbg_ptr);
        return ret;
    }
    /**
     * The float block, in the same order as `STATE` in the TypeScript runtime.
     * @returns {Float32Array}
     */
    state() {
        const ret = wasm.avante_state(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * The broadphase counters, in the same order as the raw `av_stats` block:
     * queries, candidates, hits, shapes, cells, broadphase.
     * @returns {Float32Array}
     */
    stats() {
        const ret = wasm.avante_stats(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * @returns {number}
     */
    ticks() {
        const ret = wasm.avante_ticks(this.__wbg_ptr);
        return ret >>> 0;
    }
}
if (Symbol.dispose) Avante.prototype[Symbol.dispose] = Avante.prototype.free;

/**
 * The waypoint graph and the crowd, in one handle because a traffic agent looks
 * up a route and a pedestrian is pushed aside by one.
 */
export class Nav {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        NavFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_nav_free(ptr, 0);
    }
    /**
     * @param {number} x
     * @param {number} z
     * @param {number} radius
     * @param {number} speed
     * @param {number} goal_x
     * @param {number} goal_z
     * @returns {number}
     */
    add_agent(x, z, radius, speed, goal_x, goal_z) {
        const ret = wasm.nav_add_agent(this.__wbg_ptr, x, z, radius, speed, goal_x, goal_z);
        return ret >>> 0;
    }
    /**
     * Agent positions, packed (x, z, vx, vz) per agent.
     * @returns {Float32Array}
     */
    agents() {
        const ret = wasm.nav_agents(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * The closest two agents are, surfaces included. Negative is overlapping.
     * @returns {number}
     */
    closest() {
        const ret = wasm.nav_closest(this.__wbg_ptr);
        return ret;
    }
    /**
     * A rectangular street grid, `cols` by `rows`, `spacing` metres apart.
     * @param {number} cols
     * @param {number} rows
     * @param {number} spacing
     */
    grid(cols, rows, spacing) {
        wasm.nav_grid(this.__wbg_ptr, cols, rows, spacing);
    }
    /**
     * @param {number} crowd_reach
     */
    constructor(crowd_reach) {
        const ret = wasm.nav_new(crowd_reach);
        this.__wbg_ptr = ret;
        NavFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @returns {number}
     */
    nodes() {
        const ret = wasm.nav_nodes(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * A* over the graph: node indices packed as floats, empty when unreachable.
     * @param {number} start
     * @param {number} goal
     * @returns {Float32Array}
     */
    path(start, goal) {
        const ret = wasm.nav_path(this.__wbg_ptr, start, goal);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * @param {number} start
     * @param {number} goal
     * @returns {number}
     */
    path_cost(start, goal) {
        const ret = wasm.nav_path_cost(this.__wbg_ptr, start, goal);
        return ret;
    }
    /**
     * One crowd step. Returns how many agents are on their goal.
     * @param {number} dt
     * @returns {number}
     */
    step_crowd(dt) {
        const ret = wasm.nav_step_crowd(this.__wbg_ptr, dt);
        return ret >>> 0;
    }
}
if (Symbol.dispose) Nav.prototype[Symbol.dispose] = Nav.prototype.free;

/**
 * The animation rig: a four-state locomotion machine and the blend tree beside
 * it, which is exactly what a rigged pedestrian needs.
 */
export class Rig {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        RigFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_rig_free(ptr, 0);
    }
    /**
     * Blend-tree weights for a speed, packed as (clip, weight) pairs.
     * @param {number} speed
     * @returns {Float32Array}
     */
    blend(speed) {
        const ret = wasm.rig_blend(this.__wbg_ptr, speed);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Jump, on demand: the same call a script makes for a vault.
     */
    jump() {
        wasm.rig_jump(this.__wbg_ptr);
    }
    /**
     * Idle, walk, run, jump — clips 0..3, in that order.
     */
    constructor() {
        const ret = wasm.rig_new();
        this.__wbg_ptr = ret;
        RigFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * Clip playback, packed as (clip, time, weight) triples.
     * @returns {Float32Array}
     */
    samples() {
        const ret = wasm.rig_samples(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * @returns {number}
     */
    state() {
        const ret = wasm.rig_state(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * One fixed step for a ground speed.
     * @param {number} speed
     * @param {number} dt
     */
    update(speed, dt) {
        wasm.rig_update(this.__wbg_ptr, speed, dt);
    }
}
if (Symbol.dispose) Rig.prototype[Symbol.dispose] = Rig.prototype.free;

/**
 * The ring loader. `move_to` returns the placements to instantiate, packed
 * [`PLACEMENT_STRIDE`] floats each; the recycled ids come out of `recycled_ids`
 * as three floats each (sectorX, sectorZ, slot).
 */
export class Streamer {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        StreamerFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_streamer_free(ptr, 0);
    }
    /**
     * The packed placements from the last `move_to`.
     * @returns {Float32Array}
     */
    instantiate() {
        const ret = wasm.streamer_instantiate(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * @returns {number}
     */
    live() {
        const ret = wasm.streamer_live(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Move the ring. Returns how many instances to create this call.
     * @param {number} sector_x
     * @param {number} sector_z
     * @returns {number}
     */
    move_to(sector_x, sector_z) {
        const ret = wasm.streamer_move_to(this.__wbg_ptr, sector_x, sector_z);
        return ret >>> 0;
    }
    /**
     * @param {number} seed
     * @param {number} radius
     */
    constructor(seed, radius) {
        const ret = wasm.streamer_new(seed, radius);
        this.__wbg_ptr = ret;
        StreamerFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * A placement without moving the ring: the replay query.
     * @param {number} sector_x
     * @param {number} sector_z
     * @param {number} slot
     * @param {number} kind
     * @returns {Float32Array}
     */
    placement_at(sector_x, sector_z, slot, kind) {
        const ret = wasm.streamer_placement_at(this.__wbg_ptr, sector_x, sector_z, slot, kind);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * The counter the site's `check:crowd` gate reads.
     * @returns {number}
     */
    recycled() {
        const ret = wasm.streamer_recycled(this.__wbg_ptr);
        return ret;
    }
    /**
     * The packed ids to recycle from the last `move_to`.
     * @returns {Float32Array}
     */
    recycled_ids() {
        const ret = wasm.streamer_recycled_ids(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * @returns {number}
     */
    sector_size() {
        const ret = wasm.streamer_sector_size(this.__wbg_ptr);
        return ret;
    }
}
if (Symbol.dispose) Streamer.prototype[Symbol.dispose] = Streamer.prototype.free;

/**
 * The wheel-level car: `drive.shift`, per-wheel contact and the state block.
 */
export class WheeledCar {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WheeledCarFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_wheeledcar_free(ptr, 0);
    }
    /**
     * Frame delta in, whole 120 Hz steps out.
     * @param {number} frame_dt
     * @returns {number}
     */
    advance(frame_dt) {
        const ret = wasm.wheeledcar_advance(this.__wbg_ptr, frame_dt);
        return ret >>> 0;
    }
    /**
     * Solve wheel contact against flat ground at `height`, so the renderer knows
     * which wheels are down and how fast each one is spinning.
     * @param {number} height
     * @returns {Float32Array}
     */
    contacts(height) {
        const ret = wasm.wheeledcar_contacts(this.__wbg_ptr, height);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * @param {number} throttle
     * @param {number} brake
     * @param {number} steer
     * @param {boolean} handbrake
     */
    controls(throttle, brake, steer, handbrake) {
        wasm.wheeledcar_controls(this.__wbg_ptr, throttle, brake, steer, handbrake);
    }
    /**
     * @param {number} top_speed
     */
    constructor(top_speed) {
        const ret = wasm.wheeledcar_new(top_speed);
        this.__wbg_ptr = ret;
        WheeledCarFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * Chassis state: speed, heading, yaw, rpm, gear, then the per-wheel blocks
     * `slip`, `lateral`, `spin`, `contact` — four floats each, in wheel order
     * front-left, front-right, rear-left, rear-right.
     * @returns {Float32Array}
     */
    state() {
        const ret = wasm.wheeledcar_state(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * The steering lock left at the current speed: the number a HUD draws.
     * @returns {number}
     */
    steering_lock() {
        const ret = wasm.wheeledcar_steering_lock(this.__wbg_ptr);
        return ret;
    }
    /**
     * @param {number} rpm
     * @returns {number}
     */
    torque_at(rpm) {
        const ret = wasm.wheeledcar_torque_at(this.__wbg_ptr, rpm);
        return ret;
    }
}
if (Symbol.dispose) WheeledCar.prototype[Symbol.dispose] = WheeledCar.prototype.free;

/**
 * The scaling profile a device's signals imply, as the CLI's `device` prints
 * it. `reduced` and `mobile` are the switches a settings window already has.
 * @param {number} cores
 * @param {number} memory
 * @param {number} refresh
 * @param {number} dpr
 * @param {boolean} reduced
 * @param {number} gpu_tier
 * @param {boolean} mobile
 * @returns {string}
 */
export function device_profile(cores, memory, refresh, dpr, reduced, gpu_tier, mobile) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.device_profile(cores, memory, refresh, dpr, reduced, gpu_tier, mobile);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

/**
 * The ground query a debug overlay uses: the tallest floor under a capsule.
 * `boxes` is a flat list of six floats per box — min xyz then max xyz.
 * Returns the feet-to-floor distance, or -1 when nothing is under the capsule
 * within `reach`.
 * @param {number} px
 * @param {number} py
 * @param {number} pz
 * @param {number} radius
 * @param {number} half_height
 * @param {number} reach
 * @param {Float32Array | number[]} boxes
 * @returns {number}
 */
export function ground_query(px, py, pz, radius, half_height, reach, boxes) {
    const val2 = +px;
    const val3 = +py;
    const val4 = +pz;
    const val5 = +radius;
    const val6 = +half_height;
    const val7 = +reach;
    const ptr0 = passArrayF32ToWasm0(boxes, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.ground_query(val2, val3, val4, val5, val6, val7, ptr0, len0);
    return ret;
}

/**
 * The look multiplier a sensitivity implies for one game, where 1.0 is the
 * reference feel. An unknown game answers 1.0, the same neutral answer the
 * converter gives a turn it cannot describe.
 * @param {string} game
 * @param {number} sens
 * @param {number} dpi
 * @returns {number}
 */
export function look_gain_for(game, sens, dpi) {
    const val2 = +sens;
    const val3 = +dpi;
    const ptr0 = passStringToWasm0(game, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.look_gain_for(ptr0, len0, val2, val3);
    return ret;
}

/**
 * The same turn in another game's units, as the CLI's `sens` prints it. An
 * unknown game or a number that cannot describe a turn answers `ok:false`
 * with the reason named.
 * @param {string} from
 * @param {string} to
 * @param {number} sens
 * @param {number} dpi
 * @returns {string}
 */
export function sens_convert(from, to, sens, dpi) {
    let deferred5_0;
    let deferred5_1;
    try {
        const val3 = +sens;
        const val4 = +dpi;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(from, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(to, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.sens_convert(ptr0, len0, ptr1, len1, val3, val4);
        deferred5_0 = ret[0];
        deferred5_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred5_0, deferred5_1, 1);
    }
}

/**
 * One game's yaw in degrees per count, or -1 when the table does not know it:
 * a caller distinguishes "unknown" from a real yaw of zero, which no game has.
 * @param {string} game
 * @returns {number}
 */
export function yaw_degrees(game) {
    const ptr0 = passStringToWasm0(game, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.yaw_degrees(ptr0, len0);
    return ret;
}
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbg___wbindgen_throw_4c88d8bf264fd984: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbindgen_init_externref_table: function() {
            const table = wasm.__wbindgen_externrefs;
            table.set(0, undefined);
            table.set(1024, undefined);
            table.set(1025, null);
            table.set(1026, true);
            table.set(1027, false);
        },
    };
    return {
        __proto__: null,
        "./avante_engine_bg.js": import0,
    };
}

const AvanteFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_avante_free(ptr, 1));
const NavFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_nav_free(ptr, 1));
const RigFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_rig_free(ptr, 1));
const StreamerFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_streamer_free(ptr, 1));
const WheeledCarFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_wheeledcar_free(ptr, 1));

function getArrayF32FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getFloat32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}

let cachedFloat32ArrayMemory0 = null;
function getFloat32ArrayMemory0() {
    if (cachedFloat32ArrayMemory0 === null || cachedFloat32ArrayMemory0.byteLength === 0) {
        cachedFloat32ArrayMemory0 = new Float32Array(wasm.memory.buffer);
    }
    return cachedFloat32ArrayMemory0;
}

function getStringFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return decodeText(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function passArrayF32ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 4, 4) >>> 0;
    getFloat32ArrayMemory0().set(arg, ptr / 4);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passStringToWasm0(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }
    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(bytes) {
    numBytesDecoded += bytes.length;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
        cachedTextDecoder.decode();
        numBytesDecoded = bytes.length;
    }
    return cachedTextDecoder.decode(bytes);
}

const cachedTextEncoder = new TextEncoder();

if (!('encodeInto' in cachedTextEncoder)) {
    cachedTextEncoder.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN = 0;

let wasmModule, wasmInstance, wasm;
function __wbg_finalize_init(instance, module) {
    wasmInstance = instance;
    wasm = instance.exports;
    wasmModule = module;
    cachedFloat32ArrayMemory0 = null;
    cachedUint8ArrayMemory0 = null;
    wasm.__wbindgen_start();
    return wasm;
}

async function __wbg_load(module, imports) {
    if (typeof Response === 'function' && module instanceof Response) {
        if (!module.ok) {
            throw new Error(`failed to fetch Wasm: ${module.status} ${module.statusText} fetching '${module.url}'`);
        }

        if (typeof WebAssembly.instantiateStreaming === 'function') {
            try {
                return await WebAssembly.instantiateStreaming(module, imports);
            } catch (e) {
                const validResponse = expectedResponseType(module.type);

                if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                    console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                } else { throw e; }
            }
        }

        const bytes = await module.arrayBuffer();
        return await WebAssembly.instantiate(bytes, imports);
    } else {
        const instance = await WebAssembly.instantiate(module, imports);

        if (instance instanceof WebAssembly.Instance) {
            return { instance, module };
        } else {
            return instance;
        }
    }

    function expectedResponseType(type) {
        switch (type) {
            case 'basic': case 'cors': case 'default': return true;
        }
        return false;
    }
}

function initSync(module) {
    if (wasm !== undefined) return wasm;


    if (module !== undefined) {
        if (Object.getPrototypeOf(module) === Object.prototype) {
            ({module} = module)
        } else {
            console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
        }
    }

    const imports = __wbg_get_imports();
    if (!(module instanceof WebAssembly.Module)) {
        module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    return __wbg_finalize_init(instance, module);
}

let __wbg_init_promise;
async function __wbg_init(module_or_path) {
    if (wasm !== undefined) return wasm;
    if (__wbg_init_promise === undefined) {
        __wbg_init_promise = __wbg_init_once(module_or_path);
        __wbg_init_promise.catch(() => { __wbg_init_promise = undefined; });
    }
    return __wbg_init_promise;
}

async function __wbg_init_once(module_or_path) {

    if (module_or_path !== undefined) {
        if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
            ({module_or_path} = module_or_path)
        } else {
            console.warn('using deprecated parameters for the initialization function; pass a single object instead')
        }
    }

    if (module_or_path === undefined) {
        module_or_path = new URL('avante_engine_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}

export { initSync, __wbg_init as default };
