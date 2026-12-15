/* ---------------------------------------------------------------------------
   The declarations in `packages/avante-engine-sdk/types/` are hand-written, so
   nothing has ever proved they describe the JavaScript. `npm run typecheck`
   compiles this file against them: every call below is typed, so a declaration
   that drifts from the module fails CI instead of a consumer's editor.
   --------------------------------------------------------------------------- */

import {
  CONTRAST,
  PRESET_BADGE,
  ROOTS,
  STATE,
  TIERS,
  UI_TOKENS,
  adaptResolution,
  batchInstances,
  bindVisibility,
  buildSectorMesh,
  chunkBuffer,
  cm360,
  commitStream,
  convertSensitivity,
  createAssetPool,
  createCommandBus,
  createEngine,
  createGovernor,
  createHeightSampler,
  createScheduler,
  createSectorCache,
  createSpatialHash,
  createStore,
  createTaskScheduler,
  createTelemetrySocket,
  createVideoQueue,
  createWorkerPool,
  describeStreamPlan,
  detectBackend,
  downmix,
  frustumPlanes,
  fromTransferable,
  heightCm,
  isVisible,
  normalizeMove,
  parseVideoRequest,
  peaks,
  pixelSize,
  planStream,
  planVideoJob,
  prefersReducedMotion,
  readInChunks,
  resolutionScale,
  rms,
  sceneCuts,
  indexSectorProps,
  nearestProp,
  propAt,
  propAabb,
  queryProps,
  sectorKey,
  sectorMeshHeights,
  sectorPlan,
  sectorPlanAsync,
  sensitivityFor,
  sphereInFrustum,
  sweepRay,
  timelineSegments,
  toTransferable,
  validateCatalog,
  validateManifest,
  videoHelpText,
} from "@avante/sdk";
import type {
  AssetPool,
  Backend,
  CatalogValidation,
  Engine,
  EngineState,
  Governor,
  Hit,
  ScatteredProp,
  SectorMesh,
  SectorPlan,
  SectorSummary,
  Segment,
  Stats,
  StreamPlan,
  Vec3,
} from "@avante/sdk";

export async function exercise(): Promise<number> {
  const engine: Engine = await createEngine({ seed: 1, tier: "high" });
  const backend: Backend = engine.backend;
  const target: number = engine.spawnTarget(0, 1.65, -8, 0.5);
  const forward: Vec3 = { x: 0, y: 0, z: -1 };
  const shot: Hit | null = engine.fire(forward, 40);
  const sighted: Hit | null = engine.raycast(forward, 40);
  const fan: (Hit | null)[] = engine.raycastBatch([forward, { x: 0, y: 0, z: 1 }], 60);
  const state: EngineState | null = engine.state();
  const stats: Stats | null = engine.stats();
  const broadphase: boolean = stats ? stats.broadphase : false;
  const ticked: number = engine.advance(1 / 60, { forward: 1, jump: true });
  const governor: Governor = createGovernor({ tier: "high", setTier: () => TIERS.high }, { promoteAfter: 120 });
  governor.measure(16);
  engine.dispose();

  const store = createStore({ ticks: 0 as number, mode: "idle" });
  const changed: string[] = store.set({ ticks: 2 });
  store.subscribe((next, keys) => void (next.ticks + keys.length));

  const manifest = validateManifest({ format: "avante.game", version: 1 });
  const scheduler = createScheduler({
    mode: "idle",
    hz: 120,
    onIdle: (info) => void info.ticks,
    onActive: (info) => void info.skipped,
  });
  scheduler.start((dt, info) => void (dt + info.ticks)).markDirty();
  const unbind: () => void = bindVisibility(scheduler, undefined, { onResume: () => {} });
  unbind();

  const bus = createCommandBus();
  const delivered: number = bus.send("seek", 1);

  const tasks = createTaskScheduler({ concurrency: 2 });
  const task = tasks.submit(() => 1, { priority: 3, label: "index" });
  const first: number = await task.promise;

  const socket = createTelemetrySocket({ url: "wss://telemetry.test", coalesce: true });
  socket.send({ tick: 1 });
  socket.close();

  const pool = createWorkerPool({ size: 2, spawn: () => null });
  pool.terminate();

  const renderBackend: string = detectBackend();
  const size = pixelSize({ width: 1280, height: 720, dpr: 2, preset: "high" });
  const planes = frustumPlanes(new Array<number>(16).fill(0));
  const inView: boolean = isVisible({ planes, position: { x: 0, y: 0, z: 0 }, radius: 1 });
  const scale: number = adaptResolution(1, { frameMs: 16, preset: "psx" });
  const dpr: number = resolutionScale({ dpr: 3, preset: "ultra" });

  const cm: number | null = cm360({ dpi: 800, sensitivity: 2 });
  const sens: number | null = sensitivityFor({ dpi: 800, cm360: 24 });
  const converted = convertSensitivity({ from: "source", to: "valorant", dpi: 800, sensitivity: 2 });
  const move = normalizeMove({ forward: 1, right: 1 });

  const grid = createSpatialHash({ cell: 4 });
  grid.insert(1, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 });
  const nearby: Set<number> = grid.query({ x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 });
  const swept: number | null = sweepRay(
    { origin: { x: 0, y: 0, z: 0 }, dir: { x: 0, y: 0, z: -1 }, max: 40 },
    { min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 1, z: 1 } },
  );

  const buckets = peaks([0, 1], 2);
  const loudness: number = rms(buckets);
  const mono = downmix([0, 1], 2);
  const cuts: number[] = sceneCuts([0, 1], 0.2);
  const segments: Segment[] = timelineSegments([0, 1], { fps: 30 });
  const buffer: ArrayBuffer = toTransferable(buckets);
  const restored = fromTransferable(buffer);

  const chunks: number = [...chunkBuffer(new Uint8Array(4), 2)].length;
  const read = readInChunks(new Uint8Array(4), { size: 2, onChunk: () => {} });
  const inside: boolean = sphereInFrustum(planes, { x: 0, y: 0, z: 0 }, 0.5);
  const reduced: boolean = prefersReducedMotion();

  // Procedural sectors and the asset pool: the two halves of a streamed world.
  const plan: SectorPlan = sectorPlan(7, 0, 0, 0);
  const prop: ScatteredProp = plan.props[0];
  const altitude: number = heightCm(7, 1, 1);

  // The module's own generator, and the fallbacks that must have the same type.
  const moduleHeight: number | null = engine.heightCm(1, 1);
  const moduleBiome: number | null = engine.biomeIndex(0, 0);
  const moduleDigest: number | null = engine.sectorDigest(0, 0, 0);
  const moduleSector: SectorSummary | null = engine.sector(0, 0, 1);
  const vertexHeights: Float32Array = sectorMeshHeights(plan, { stride: 4, sample: (x, z) => heightCm(7, x, z) });
  const closest: [number, ScatteredProp] | null = nearestProp(7, 0, 0, 0, 16, 16);
  const propBoxes: { index: number; min: [number, number, number]; max: [number, number, number] }[] =
    indexSectorProps(plan);
  const propBox: [[number, number, number], [number, number, number]] = propAabb(prop);
  const picked: ScatteredProp | null = propAt(plan, 16, 16);
  const sweptProps: number[] = queryProps(plan, [0, 0, 0], [32, 64, 32]);
  const pickedByEngine: ScatteredProp | null = engine.propAt(16, 16);

  // `originM` is a pair, not an array: a caller may destructure it and a port
  // must not hand back a length-3 vector that type-checks as a pair.
  const originIsTuple: [number, number] = (moduleSector as SectorSummary).originM;
  // @ts-expect-error a plain array is not assignable to a tuple
  const originIsNotTuple: [number, number] = [] as number[];

  // Exhaustive by type: a field added to `SectorSummary` without a line here
  // fails to compile, which is the point of maintaining it by hand.
  const summaryKeys: Record<keyof SectorSummary, true> = {
    originM: true,
    minCm: true,
    maxCm: true,
    meanCm: true,
    temperatureC: true,
    humidity: true,
    biome: true,
    landmarks: true,
    props: true,
    samples: true,
    lod: true,
  };
  const summaryFieldCount: number = Object.keys(summaryKeys).length;
  const resident: string = sectorKey(0, 0);
  const streaming: StreamPlan = planStream({
    camera: { x: 0, z: 0 },
    velocity: { x: 24, z: 0 },
    loaded: [resident],
    budget: 3,
  });
  const sampler = createHeightSampler(7, { limit: 16 });
  const ground: number = sampler.m(1, 2);
  const commit = commitStream(streaming, [resident]);
  const mesh: SectorMesh = buildSectorMesh(plan, { stride: 4 });
  const cached = createSectorCache({ limit: 8 });
  const residentPlan: SectorPlan = cached.get(7, 0, 0, 0);
  const hud: string = describeStreamPlan(streaming);
  const paced: Promise<SectorPlan> = sectorPlanAsync(7, 0, 0, 0, { yieldTo: () => {} });
  const instanced = batchInstances(plan.props, { planes: null });

  const catalogue: CatalogValidation = validateCatalog({ format: "avante.assets", version: 1, license: "CC0-1.0", entries: [] });
  const assetPool: AssetPool = createAssetPool({
    load: async (entry, signal) => (signal.aborted ? null : entry.id),
  });
  const pumped = assetPool.pump({ deadlineMs: 2 });
  const credits: { id: string; attribution: string; license: string | null }[] = assetPool.credits();
  const creditBlock: { heading: string; lines: string[] } = assetPool.creditsBlock({ heading: "Kit" });
  const firstFade: number = streaming.load[0]?.fade ?? 0;
  const pressure = governor.observeStream({ deferred: 0, queued: 1, budget: 4 });

  // Video editing: the request parses, the job plan is typed and the queue is a queue.
  const videoRequest = parseVideoRequest("/edit /tmp/clip.mp4 make it 30 seconds", { attachments: [] });
  const videoPlan = planVideoJob(videoRequest, { outDir: "out" });
  const videoQueue = createVideoQueue({ runner: async () => ({ ok: true, outputs: [] }) });
  const videoLine: string = videoHelpText();

  // Touch the remaining values so nothing above is merely declared.
  return (
    backend.length + target + (shot ? 1 : 0) + (sighted ? 1 : 0) + fan.length + (state ? state.ticks : 0) +
    ticked + governor.scale + changed.length + (manifest.ok ? 1 : 0) + delivered + first +
    renderBackend.length + size.drawWidth + Number(inView) + scale + dpr + (cm ?? 0) + (sens ?? 0) +
    (converted ? converted.sensitivity : 0) + move.forward + nearby.size + (swept ?? 0) + loudness +
    mono.length + cuts.length + segments.length + restored.length + chunks + (await read).bytes +
    Number(inside) + Number(reduced) + CONTRAST.normal + UI_TOKENS.text.length +
    PRESET_BADGE.high.length + ROOTS.length + STATE.px + TIERS.high.label.length + Number(broadphase) +
    plan.biome.length + prop.yawMilli + altitude + streaming.load.length + streaming.evict.length +
    catalogue.errors.length + assetPool.stats().queued + mesh.vertices + residentPlan.digest +
    hud.length + (await paced).digest + instanced.visible + pumped.started + credits.length + pressure.pressure +
    ground + commit.added + sampler.size + creditBlock.lines.length + firstFade +
    (moduleHeight ?? 0) + (moduleDigest ?? 0) + (moduleSector ? moduleSector.props : 0) +
    vertexHeights.length + (closest ? closest[1].yCm : 0) + (moduleBiome ?? 0) +
    summaryFieldCount + propBoxes.length + propBox[1][1] + (picked ? picked.yCm : 0) +
    sweptProps.length + (pickedByEngine ? 1 : 0) + originIsTuple[0] + originIsNotTuple.length +
    videoPlan.steps.length + videoLine.length + (videoRequest ? 1 : 0) + videoQueue.list().length
  );
}
