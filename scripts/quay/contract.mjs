// One fixed view per series. The controls differ only in the four visible flags.
export const ids = ["vehicle-city-car", "vehicle-sedan", "vehicle-box", "vehicle-ambulance"];
export const order = [true, false, false, true, true, false, false, true];

export function verifyPlacement(models) {
  if (models.length !== ids.length) throw Error("expected four vehicles");
  for (const id of ids) {
    const model = models.find(m => m.id === id);
    if (!model || !model.meshes || !model.attached || !model.visible ||
        !Number.isFinite(model.error) || model.error > .001)
      throw Error("missing or misplaced " + id);
  }
}

export function summary(runs, count) {
  if (runs.length !== order.length) throw Error("incomplete pairs");
  const [width, height, bufferWidth, bufferHeight] = runs[0].view.backing;
  if (!(width > 0 && height > 0 && width === bufferWidth && height === bufferHeight))
    throw Error("canvas and GL backing sizes disagree");
  const fixed = JSON.stringify(runs[0].view);
  const stats = {};
  for (const [i, run] of runs.entries()) {
    if (run.on !== order[i]) throw Error("unbalanced order");
    if (fixed !== JSON.stringify(run.view)) throw Error("view changed");
    if (run.ms.length !== count || !run.ms.every(n => Number.isFinite(n) && n > 0))
      throw Error("invalid frame series");
    const {calls, triangles} = run;
    if (![calls, triangles].every(n => Number.isInteger(n) && n > 0)) throw Error("no rendering");
    const group = stats[run.on ? "on" : "off"] ??= {calls, triangles, samples: []};
    if (group.calls !== calls || group.triangles !== triangles) throw Error("unstable submissions");
    group.samples.push(...run.ms);
  }
  for (const group of Object.values(stats)) {
    const times = group.samples.sort((a,b) => a-b);
    const n = times.length;
    group.median = (times[Math.floor((n-1)/2)] + times[Math.floor(n/2)]) / 2;
    group.p95 = times[Math.ceil(n*.95)-1];
    group.samples = n;
  }
  return stats;
}
