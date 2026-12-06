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
