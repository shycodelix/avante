/* ---------------------------------------------------------------------------
   Proposal tools for Glitch Agency client briefs.

   Independent Avante code; no vendor file is copied here. The six pitch-deck and
   proposal repos stay whole under vendor/<id> with their own licences. This
   module holds optional-key status lines, creator proof shortlists, package
   tiers, reach estimates, timelines and a single-file HTML deck in the
   Glitch/Shy black, white and orange style. It never calls the network.
   --------------------------------------------------------------------------- */

export const GLITCH_STYLE = Object.freeze({
  name: "Glitch/Shy",
  ink: "#0b0b0b",
  paper: "#ffffff",
  orange: "#ff5a00",
  note: "Black and white with orange accents.",
});

export const PROPOSAL_SLIDES = Object.freeze(["cover", "brief", "creators", "reach", "packages", "timeline", "next-step"]);

export const PROPOSAL_PARTS = Object.freeze([
  Object.freeze({
    id: "fluiddocs-deck-builder", name: "FluidDocs Deck Builder", repo: "https://github.com/FluidForm-ai/fluiddocs-deck-builder", commit: "cf389f8694b01e8d55350afb5497b1961283b5c7", folder: "vendor/fluiddocs-deck-builder", licence: "MIT",
    keyEnvs: Object.freeze(["FLUIDDOCS_URL"]), keyHint: "part loaded without hosted publishing", localOnly: true,
    capabilities: Object.freeze(["pitch-deck", "sales-deck", "launch-deck", "keynote", "all-hands", "single-file-html", "brand-mirror", "inline-edit"]),
    summary: "Five deck builders as agent skills; single-file HTML deck, brand-mirror templates and inline editing.",
  }),
  Object.freeze({
    id: "presentation-md", name: "presentation-md", repo: "https://github.com/isatimur/presentation-md", commit: "4f9edcc9d0fcf46b15cccdb64314d80c0fe11ee3", folder: "vendor/presentation-md", licence: "MIT",
    keyEnvs: Object.freeze([]), keyHint: "ready; no key needed", localOnly: true,
    capabilities: Object.freeze(["markdown-to-deck", "schema-validation", "75-themes", "editable-pptx", "coding-agent-skills"]),
    summary: "Notes to schema-validated deck, 75 themes, editable .pptx export and coding-agent skills.",
  }),
  Object.freeze({
    id: "presentation-kit", name: "Presentation Kit", repo: "https://github.com/NaimiAI/presentation-kit", commit: "e4af50fc46542dee861ab8ba667d33e9b55bfc00", folder: "vendor/presentation-kit", licence: "MIT",
    keyEnvs: Object.freeze(["NAIMI_TOKEN"]), keyHint: "local build loaded; hosted publishing not used", localOnly: true,
    capabilities: Object.freeze(["live-web-proposals", "calculators", "package-pickers", "embedded-video", "local-static-build"]),
    summary: "Live web proposals with calculators, package pickers and embedded video; local build only, hosted publishing is not taken.",
  }),
  Object.freeze({
    id: "presenton", name: "Presenton", repo: "https://github.com/presenton/presenton", commit: "607944d4594112b339018805ebde073e2ed5be93", folder: "vendor/presenton", licence: "Apache-2.0",
    keyEnvs: Object.freeze(["OPENAI_API_KEY", "GOOGLE_API_KEY", "ANTHROPIC_API_KEY", "OLLAMA_URL", "AZURE_OPENAI_API_KEY"]), keyHint: "part loaded; local model path needs no key", localOnly: true,
    capabilities: Object.freeze(["ai-presentations", "api", "templates", "editable-pptx", "local-models"]),
    summary: "Open-source AI presentation generator with API, templates, editable PPTX and local-model support.",
  }),
  Object.freeze({
    id: "slide-design-skill", name: "Slide Design Skill", repo: "https://github.com/SlideSpeak/slide-design-skill", commit: "5e87d8ae71f6306e0c88f4910e6c09114581d91b", folder: "vendor/slide-design-skill", licence: "MIT",
    keyEnvs: Object.freeze(["FAL_KEY", "PEXELS_API_KEY", "UNSPLASH_ACCESS_KEY"]), keyHint: "part loaded without AI images", localOnly: true,
    capabilities: Object.freeze(["style-from-brief", "brand-style", "1920x1080-html", "charts", "tables", "deterministic-render"]),
    summary: "Derives a style from a brief or brand URL and renders 1920x1080 HTML slides with charts and tables.",
  }),
  Object.freeze({
    id: "pitchlab", name: "PitchLab", repo: "https://github.com/zwayth/pitchlab", commit: "ff703852b54651cb7b11b8137ca1d92945df6477", folder: "vendor/pitchlab", licence: "MIT",
    keyEnvs: Object.freeze(["OPENAI_API_KEY", "ANTHROPIC_API_KEY"]), keyHint: "part loaded on local fallback", localOnly: true,
    capabilities: Object.freeze(["text-to-pptx", "10-slide-deck", "local-nlp-fallback", "local-models"]),
    summary: "Text to 10-slide .pptx with a local NLP fallback that runs without any API key.",
  }),
]);

export const PROPOSAL_PART_IDS = Object.freeze(PROPOSAL_PARTS.map((part) => part.id));
export const PROPOSAL_KEY_ENVS = Object.freeze([...new Set(PROPOSAL_PARTS.flatMap((part) => part.keyEnvs))]);

export const DEFAULT_PACKAGE_TIERS = Object.freeze([
  Object.freeze({
    id: "starter", name: "Starter", creators: 2, videos: 2, price: 1500,
    deliverables: Object.freeze(["2 short-form videos", "2 creators", "1 revision round"]),
  }),
  Object.freeze({
    id: "growth", name: "Growth", creators: 4, videos: 5, price: 4200,
    deliverables: Object.freeze(["5 short-form videos", "4 creators", "3 platform cuts", "2 revision rounds"]),
  }),
  Object.freeze({
    id: "flagship", name: "Flagship", creators: 6, videos: 8, price: 8500,
    deliverables: Object.freeze(["8 short-form videos", "6 creators", "whitelisting rights", "priority production"]),
  }),
]);

function clean(value) {
  try {
    return typeof value === "string" && value.trim() ? value.trim() : null;
  } catch {
    return null;
  }
}

function readEnv(env, key) {
  if (!env || (typeof env !== "object" && typeof env !== "function")) return null;
  try {
    return clean(env[key]);
  } catch {
    return null;
  }
}

/** First present optional key for a proposal part. Read-only; never throws. */
export function findOptionalKey(partId, env = process.env) {
  const part = PROPOSAL_PARTS.find((item) => item.id === partId);
  if (!part) return null;
  for (const key of part.keyEnvs) {
    const value = readEnv(env, key);
    if (value) return { key, value };
  }
  return null;
}

/** One plain line for a part; a missing optional key never fails the part. */
export function proposalKeyLine(partId, env = process.env) {
  const part = PROPOSAL_PARTS.find((item) => item.id === partId);
  if (!part) return `${String(partId)}: unknown proposal part`;
  if (part.keyEnvs.length === 0) return `${part.id}: ready; no key needed`;
  const key = findOptionalKey(partId, env);
  if (key) return `${part.id}: key present (${key.key}); part loaded`;
  return `${part.id}: optional key missing; set ${part.keyEnvs.join(", ")}; ${part.keyHint}`;
}

export function proposalPartStatus(env = process.env) {
  return PROPOSAL_PARTS.map((part) => ({
    id: part.id,
    loaded: true,
    ready: true,
    keyNeeded: part.keyEnvs.length > 0,
    keyPresent: Boolean(findOptionalKey(part.id, env)),
    line: proposalKeyLine(part.id, env),
  }));
}

export function proposalStatusLines(env = process.env) {
  return proposalPartStatus(env).map((item) => item.line);
}

function isoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function nonEmpty(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function finiteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function moneySymbol(currency) {
  return { USD: "$", EUR: "€", GBP: "£", PHP: "₱", AUD: "A$", CAD: "C$", JPY: "¥", INR: "₹" }[currency] || `${currency} `;
}

function formatMoney(amount, currency) {
  const rounded = round2(amount);
  const [whole, frac] = String(rounded).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${moneySymbol(currency)}${grouped}${frac ? `.${frac.padEnd(2, "0").replace(/0$/, "")}` : ""}`;
}

export function tierErrors(tier, index = 0) {
  const faults = [];
  if (!tier || typeof tier !== "object" || Array.isArray(tier)) return [`tier[${index}] must be an object`];
  if (!nonEmpty(tier.id)) faults.push(`tier[${index}] needs an id`);
  if (!nonEmpty(tier.name)) faults.push(`tier[${index}] needs a name`);
  if (!finiteNumber(tier.price) || tier.price < 0) faults.push(`tier[${index}] needs a non-negative price`);
  if (tier.creators !== undefined && (!Number.isInteger(tier.creators) || tier.creators < 1)) faults.push(`tier[${index}] creators must be a positive integer`);
  if (tier.videos !== undefined && (!Number.isInteger(tier.videos) || tier.videos < 0)) faults.push(`tier[${index}] videos must be a non-negative integer`);
  if (tier.deliverables !== undefined && (!Array.isArray(tier.deliverables) || tier.deliverables.some((item) => !nonEmpty(item)))) faults.push(`tier[${index}] deliverables must be a list of non-empty strings`);
  return faults;
}

export function normalizeTiers(tiers, currency = "USD") {
  if (!Array.isArray(tiers) || tiers.length === 0) throw new Error("at least one package tier is required");
  const ids = new Set();
  return tiers.map((tier, index) => {
    const faults = tierErrors(tier, index);
    if (faults.length) throw new Error(faults.join("; "));
    const id = tier.id.trim();
    if (ids.has(id)) throw new Error(`tier[${index}] repeats id ${id}`);
    ids.add(id);
    return {
      id,
      name: tier.name.trim(),
      creators: tier.creators ?? 1,
      videos: tier.videos ?? 0,
      deliverables: (tier.deliverables ?? []).map((item) => item.trim()),
      price: round2(tier.price),
      priceLabel: formatMoney(tier.price, currency),
    };
  });
}

export function briefErrors(brief) {
  const faults = [];
  if (!brief || typeof brief !== "object" || Array.isArray(brief)) return ["brief must be an object"];
  if (!nonEmpty(brief.client)) faults.push("brief needs a client name");
  else if (brief.client.trim().length > 120) faults.push("brief client name must be 120 characters or fewer");
  if (!nonEmpty(brief.goal)) faults.push("brief needs a goal");
  else if (brief.goal.trim().length > 800) faults.push("brief goal must be 800 characters or fewer");
  if (brief.budget !== undefined && brief.budget !== null && (!finiteNumber(brief.budget) || brief.budget < 0 || brief.budget > 1e12)) faults.push("brief budget must be a non-negative number");
  if (brief.currency !== undefined && (typeof brief.currency !== "string" || !/^[A-Za-z]{3}$/.test(brief.currency))) faults.push("brief currency must be a 3-letter code");
  if (brief.weeks !== undefined && (!Number.isInteger(brief.weeks) || brief.weeks < 1 || brief.weeks > 52)) faults.push("brief weeks must be an integer from 1 to 52");
  if (brief.shortlistLimit !== undefined && (!Number.isInteger(brief.shortlistLimit) || brief.shortlistLimit < 1 || brief.shortlistLimit > 20)) faults.push("brief shortlistLimit must be an integer from 1 to 20");
  if (brief.startDate !== undefined && brief.startDate !== null && !isoDate(brief.startDate)) faults.push("brief startDate must be YYYY-MM-DD");
  if (brief.tiers !== undefined) {
    if (!Array.isArray(brief.tiers) || brief.tiers.length === 0) faults.push("brief tiers must be a non-empty list");
    else brief.tiers.forEach((tier, index) => faults.push(...tierErrors(tier, index)));
  }
  return faults;
}

function safeUrl(value) {
  const text = clean(value);
  if (!text) return null;
  try {
    const url = new URL(text);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** Validate one creator proof record. Returns faults; [] means valid. */
export function creatorErrors(creator, index = 0) {
  const where = `creator[${index}]`;
  const faults = [];
  if (!creator || typeof creator !== "object" || Array.isArray(creator)) return [`${where} must be an object`];
  if (!nonEmpty(creator.handle)) faults.push(`${where} needs a handle`);
  else if (creator.handle.trim().length > 80) faults.push(`${where} handle must be 80 characters or fewer`);
  if (creator.platform !== undefined && typeof creator.platform !== "string") faults.push(`${where} platform must be a string`);
  if (!finiteNumber(creator.followers) || creator.followers < 0) faults.push(`${where} needs a non-negative followers number`);
  if (creator.engagementRate !== undefined && (!finiteNumber(creator.engagementRate) || creator.engagementRate < 0 || creator.engagementRate > 100)) faults.push(`${where} engagementRate must be a number from 0 to 100`);
  if (creator.avgViews !== undefined && (!finiteNumber(creator.avgViews) || creator.avgViews < 0)) faults.push(`${where} avgViews must be a non-negative number`);
  if (!Array.isArray(creator.recentPosts) || creator.recentPosts.length === 0) {
    faults.push(`${where} needs recentPosts with proof numbers`);
  } else {
    creator.recentPosts.forEach((post, postIndex) => {
      const label = `${where}.recentPosts[${postIndex}]`;
      if (!post || typeof post !== "object" || Array.isArray(post)) { faults.push(`${label} must be an object`); return; }
      if (!nonEmpty(post.title)) faults.push(`${label} needs a title`);
      if (!finiteNumber(post.views) || post.views < 0) faults.push(`${label} needs a non-negative views number`);
      if (post.likes !== undefined && (!finiteNumber(post.likes) || post.likes < 0)) faults.push(`${label} likes must be a non-negative number`);
      if (post.comments !== undefined && (!finiteNumber(post.comments) || post.comments < 0)) faults.push(`${label} comments must be a non-negative number`);
      if (post.date !== undefined && post.date !== null && !isoDate(post.date)) faults.push(`${label} date must be YYYY-MM-DD`);
      if (post.url !== undefined && post.url !== null && !safeUrl(post.url)) faults.push(`${label} url must be http(s) with no credentials`);
    });
    const postViews = creator.recentPosts.filter((post) => post && finiteNumber(post.views)).reduce((sum, post) => sum + post.views, 0);
    const suppliedAvg = finiteNumber(creator.avgViews) ? creator.avgViews : 0;
    if (postViews <= 0 && suppliedAvg <= 0) faults.push(`${where} needs at least one positive proof number in recent post views or avgViews`);
  }
  return faults;
}

/** Turn a valid creator record into shortlist data with proof numbers. */
export function normalizeCreator(creator) {
  const faults = creatorErrors(creator);
  if (faults.length) throw new Error(faults.join("; "));
  const posts = creator.recentPosts.map((post) => ({
    title: post.title.trim(),
    url: safeUrl(post.url),
    views: Math.round(post.views),
    likes: Math.round(post.likes ?? 0),
    comments: Math.round(post.comments ?? 0),
    date: post.date ?? null,
  }));
  const totalViews = posts.reduce((sum, post) => sum + post.views, 0);
  const interactions = posts.reduce((sum, post) => sum + post.likes + post.comments, 0);
  const postsAvg = totalViews / posts.length;
  const avgViews = round2(postsAvg > 0 ? postsAvg : creator.avgViews);
  const engagementRate = creator.engagementRate !== undefined
    ? round2(creator.engagementRate)
    : (totalViews > 0 ? round2((interactions / totalViews) * 100) : 0);
  const followers = Math.round(creator.followers);
  const score = round2(avgViews * (1 + engagementRate / 100));
  const sortedPosts = [...posts].sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  return {
    handle: creator.handle.trim(),
    platform: clean(creator.platform) || "creator",
    proof: { followers, avgViews, engagementRate, recentPostViews: totalViews, recentPostCount: posts.length, score },
    recentPosts: sortedPosts.slice(0, 3),
    score,
  };
}

export function shortlistCreators(creators, { limit = 3 } = {}) {
  if (!Array.isArray(creators)) throw new Error("creators must be a list");
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) throw new Error("shortlist limit must be an integer from 1 to 20");
  creators.forEach((creator, index) => {
    const faults = creatorErrors(creator, index);
    if (faults.length) throw new Error(faults.join("; "));
  });
  if (creators.length === 0) throw new Error("at least one creator with proof numbers is required");
  return creators
    .map(normalizeCreator)
    .sort((a, b) => b.score - a.score || b.proof.avgViews - a.proof.avgViews || b.proof.followers - a.proof.followers || a.handle.localeCompare(b.handle))
    .slice(0, limit);
}

/** Reach estimate from supplied proof numbers; never a guarantee. */
export function reachEstimate(shortlist) {
  if (!Array.isArray(shortlist) || shortlist.length === 0) throw new Error("reach estimate needs a non-empty creator shortlist");
  let followers = 0;
  let avgViews = 0;
  let weightedEngagement = 0;
  for (const creator of shortlist) {
    const proof = creator?.proof;
    if (!proof || !finiteNumber(proof.followers) || !finiteNumber(proof.avgViews)) throw new Error("each shortlisted creator needs proof.followers and proof.avgViews");
    followers += proof.followers;
    avgViews += proof.avgViews;
    weightedEngagement += (proof.engagementRate || 0) * proof.avgViews;
  }
  const totalFollowers = Math.round(followers);
  const totalAvgViews = round2(avgViews);
  return {
    creators: shortlist.length,
    followers: totalFollowers,
    avgViews: totalAvgViews,
    lowViews: Math.floor(totalAvgViews * 0.6),
    highViews: Math.ceil(totalAvgViews * 1.3),
    engagementRate: totalAvgViews > 0 ? round2(weightedEngagement / totalAvgViews) : 0,
    method: "Sum of creator followers and average recent-post views; estimated views range is 60% to 130% of summed average views. Estimate only, not a guarantee.",
  };
}

export function buildTimeline({ weeks = 4, startDate = null } = {}) {
  if (!Number.isInteger(weeks) || weeks < 1 || weeks > 52) throw new Error("timeline weeks must be an integer from 1 to 52");
  if (startDate !== null && startDate !== undefined && !isoDate(startDate)) throw new Error("startDate must be YYYY-MM-DD");
  const clamp = (value) => Math.max(1, Math.min(weeks, value));
  const phases = [
    { id: "kickoff", title: "Kickoff and brief lock", detail: "Confirm the brief, goals, budget and approval path.", startWeek: 1, endWeek: 1 },
    { id: "creators", title: "Creator shortlist lock", detail: "Confirm creators, usage rights, rates and posting windows.", startWeek: 1, endWeek: clamp(2) },
    { id: "production", title: "Production and reviews", detail: "Brief creators, draft hooks and edits, then collect first cuts.", startWeek: clamp(2), endWeek: clamp(Math.max(2, weeks - 1)) },
    { id: "review", title: "Final review and delivery", detail: "Apply revisions, deliver final files and captions.", startWeek: clamp(Math.max(1, weeks - 1)), endWeek: weeks },
    { id: "launch", title: "Launch and report", detail: "Coordinate posting and share the proof-of-performance summary.", startWeek: weeks, endWeek: weeks },
  ];
  return {
    weeks,
    startDate: startDate ?? null,
    phases: phases.map((phase) => ({
      ...phase,
      weekLabel: phase.startWeek === phase.endWeek ? `Week ${phase.startWeek}` : `Weeks ${phase.startWeek}–${phase.endWeek}`,
    })),
  };
}

function priceOptionsFor(tiers, budget, currency) {
  const options = tiers.map((tier) => ({
    tierId: tier.id,
    tierName: tier.name,
    price: tier.price,
    priceLabel: tier.priceLabel,
    withinBudget: budget === null ? null : tier.price <= budget,
    options: [
      { id: "one-off", label: "One-off project", amount: tier.price, amountLabel: formatMoney(tier.price, currency), note: "100% on kickoff" },
      { id: "milestones", label: "Two milestones", amount: round2(tier.price / 2), amountLabel: formatMoney(tier.price / 2, currency), note: "50% on kickoff, 50% on delivery" },
      { id: "retainer", label: "90-day retainer", amount: round2(tier.price / 3), amountLabel: formatMoney(tier.price / 3, currency), note: "3 monthly payments" },
    ],
  }));
  let recommendedTierId = tiers[Math.floor((tiers.length - 1) / 2)].id;
  if (budget !== null) {
    const affordable = tiers.filter((tier) => tier.price <= budget).sort((a, b) => b.price - a.price);
    recommendedTierId = affordable.length ? affordable[0].id : null;
  }
  return { options, recommendedTierId };
}

/** Build the proposal data from a client brief, creators and optional tiers. */
export function buildProposal({ brief, creators, tiers = null, now = null } = {}) {
  const briefFaults = briefErrors(brief);
  if (briefFaults.length) throw new Error(briefFaults.join("; "));
  if (!Array.isArray(creators)) throw new Error("creators must be a list");
  if (creators.length === 0) throw new Error("at least one creator with proof numbers is required");
  creators.forEach((creator, index) => {
    const faults = creatorErrors(creator, index);
    if (faults.length) throw new Error(faults.join("; "));
  });
  if (tiers !== null && (!Array.isArray(tiers) || tiers.length === 0)) throw new Error("tiers must be a non-empty list");
  if (brief.tiers !== undefined && tiers !== null) throw new Error("pass tiers either in the brief or as a separate list, not both");
  const currency = String(brief.currency || "USD").toUpperCase();
  const tierList = normalizeTiers(tiers ?? brief.tiers ?? DEFAULT_PACKAGE_TIERS, currency);
  const budget = brief.budget === undefined || brief.budget === null ? null : Number(brief.budget);
  const withBudget = tierList.map((tier) => ({ ...tier, withinBudget: budget === null ? null : tier.price <= budget }));
  const pricing = priceOptionsFor(withBudget, budget, currency);
  const shortlist = shortlistCreators(creators, { limit: brief.shortlistLimit ?? 3 });
  const reach = reachEstimate(shortlist);
  const timeline = buildTimeline({ weeks: brief.weeks ?? 4, startDate: brief.startDate ?? null });
  const client = brief.client.trim();
  const goal = brief.goal.trim();
  return {
    title: `${client} × Glitch Agency proposal`,
    client,
    goal,
    brief: {
      client,
      goal,
      budget,
      currency,
      weeks: timeline.weeks,
      startDate: timeline.startDate,
      shortlistLimit: brief.shortlistLimit ?? 3,
    },
    currency,
    budget,
    budgetLabel: budget === null ? "Not set" : formatMoney(budget, currency),
    shortlist,
    reach,
    tiers: withBudget,
    priceOptions: pricing.options,
    recommendedTierId: pricing.recommendedTierId,
    timeline,
    style: { ...GLITCH_STYLE },
    slides: [...PROPOSAL_SLIDES],
    generatedAt: now ?? null,
  };
}

/** Escaped single-file HTML deck. No script, no external stylesheet or font. */
export function renderProposalHtml(proposal) {
  if (!proposal || typeof proposal !== "object") throw new Error("proposal must be an object");
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  const href = (value) => {
    const url = safeUrl(value);
    return url ? esc(url) : null;
  };
  const style = proposal.style || GLITCH_STYLE;
  const budgetLine = proposal.budget === null || proposal.budget === undefined ? "Not set" : esc(proposal.budgetLabel || formatMoney(proposal.budget, proposal.currency || "USD"));
  const shortlist = Array.isArray(proposal.shortlist) ? proposal.shortlist : [];
  const tiers = Array.isArray(proposal.tiers) ? proposal.tiers : [];
  const priceOptions = Array.isArray(proposal.priceOptions) ? proposal.priceOptions : [];
  const reach = proposal.reach || {};
  const timeline = proposal.timeline || { phases: [] };

  const creatorCards = shortlist.map((creator) => {
    const proof = creator.proof || {};
    const posts = Array.isArray(creator.recentPosts) ? creator.recentPosts : [];
    const postItems = posts.map((post) => {
      const link = href(post.url);
      const title = link ? `<a href="${link}" rel="noopener noreferrer">${esc(post.title)}</a>` : esc(post.title);
      const metrics = [`${esc(post.views)} views`, `${esc(post.likes)} likes`, `${esc(post.comments)} comments`];
      if (post.date) metrics.push(esc(post.date));
      return `<li>${title} <span class="muted">(${metrics.join(" · ")})</span></li>`;
    }).join("");
    return `<article class="card"><h3>${esc(creator.handle)} <span class="tag">${esc(creator.platform)}</span></h3>` +
      `<p class="proof">Proof: ${esc(proof.followers)} followers · ${esc(proof.avgViews)} average views · ${esc(proof.engagementRate)}% engagement · score ${esc(proof.score)}</p>` +
      `<ul class="posts">${postItems}</ul></article>`;
  }).join("");

  const tierCards = tiers.map((tier) => {
    const options = priceOptions.find((item) => item.tierId === tier.id)?.options || [];
    const recommended = tier.id === proposal.recommendedTierId ? `<span class="tag">Recommended</span>` : "";
    const budgetTag = tier.withinBudget === null ? "" : tier.withinBudget ? `<span class="tag">Within budget</span>` : `<span class="tag muted-tag">Above budget</span>`;
    const deliverables = (tier.deliverables || []).map((item) => `<li>${esc(item)}</li>`).join("");
    const optionItems = options.map((option) => `<li>${esc(option.label)}: ${esc(option.amountLabel)} — ${esc(option.note)}</li>`).join("");
    return `<article class="card"><h3>${esc(tier.name)} ${recommended}${budgetTag}</h3>` +
      `<p class="price">${esc(tier.priceLabel)}</p><p class="muted">${esc(tier.creators)} creators · ${esc(tier.videos)} videos</p>` +
      `<ul>${deliverables}</ul><ul class="posts">${optionItems}</ul></article>`;
  }).join("");

  const phaseItems = (timeline.phases || []).map((phase) => `<li><strong>${esc(phase.weekLabel)} — ${esc(phase.title)}</strong><br><span class="muted">${esc(phase.detail)}</span></li>`).join("");
  const creatorText = (proposal.shortlist || []).map((creator) => `${creator.handle}: ${creator.proof.followers} followers, ${creator.proof.avgViews} average views, ${creator.proof.engagementRate}% engagement (score ${creator.proof.score}); recent posts: ${creator.recentPosts.map((post) => `${post.title} (${post.views} views, ${post.likes} likes, ${post.comments} comments${post.date ? `, ${post.date}` : ""})`).join("; ")}`).join("\n");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(proposal.title || "Glitch Agency proposal")}</title>
<style>
:root{--ink:${esc(style.ink)};--paper:${esc(style.paper)};--orange:${esc(style.orange)}}
*{box-sizing:border-box}
html,body{margin:0;padding:0;background:var(--ink);color:var(--ink);font-family:Arial,Helvetica,sans-serif;line-height:1.45}
body{padding:24px 12px}
.slide{width:100%;max-width:1280px;min-height:720px;margin:0 auto 24px;padding:56px 64px;background:var(--paper);border-top:14px solid var(--orange);page-break-after:always;overflow:hidden}
.kicker{margin:0 0 12px;color:var(--orange);font-size:14px;font-weight:700;letter-spacing:.14em;text-transform:uppercase}
h1{margin:0 0 18px;font-size:64px;line-height:1.02;letter-spacing:-.03em;max-width:20ch}
h2{margin:0 0 22px;font-size:38px;line-height:1.08;letter-spacing:-.02em}
h3{margin:0 0 8px;font-size:22px}
p{margin:0 0 12px;font-size:18px}
.muted{color:#555555}
.cover{display:flex;flex-direction:column;justify-content:space-between;background:var(--ink);color:var(--paper);border-top-color:var(--orange)}
.cover .kicker{color:var(--orange)}
.cover .meta{display:flex;gap:28px;flex-wrap:wrap;border-top:2px solid var(--paper);padding-top:18px;font-size:16px}
.cover .meta strong{color:var(--orange)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:18px}
.card{border:2px solid var(--ink);padding:20px;background:var(--paper)}
.card h3{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.tag{display:inline-block;background:var(--orange);color:var(--ink);font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:3px 8px}
.muted-tag{background:var(--ink);color:var(--paper)}
.price{font-size:34px;font-weight:700;letter-spacing:-.02em;margin:4px 0}
.proof{font-weight:700;border-left:5px solid var(--orange);padding-left:10px}
ul{margin:8px 0 0;padding-left:20px}
li{margin:0 0 6px;font-size:16px}
.posts li{font-size:14px}
a{color:var(--ink);text-underline-offset:3px;text-decoration-color:var(--orange)}
.footer{display:flex;justify-content:space-between;gap:20px;border-top:2px solid var(--ink);padding-top:16px;margin-top:28px;font-size:14px;color:#555555}
.footer strong{color:var(--orange)}
@media print{body{padding:0;background:var(--paper)}.slide{margin:0;max-width:none;min-height:auto;page-break-after:always;border-top:8px solid var(--orange)}}
</style>
</head>
<body>
<section class="slide cover" data-slide="cover">
  <div>
    <p class="kicker">Glitch Agency proposal</p>
    <h1>${esc(proposal.client)}</h1>
    <p>${esc(proposal.goal)}</p>
  </div>
  <div class="meta">
    <span><strong>Budget</strong> ${budgetLine}</span>
    <span><strong>Timeline</strong> ${esc(timeline.weeks)} weeks</span>
    <span><strong>Creators</strong> ${esc(shortlist.length)} shortlisted</span>
    <span><strong>Style</strong> Black / white / orange</span>
  </div>
</section>
<section class="slide" data-slide="brief">
  <p class="kicker">01 — The brief</p>
  <h2>What we will make</h2>
  <p>${esc(proposal.goal)}</p>
  <p><strong>Client:</strong> ${esc(proposal.client)}</p>
  <p><strong>Budget:</strong> ${budgetLine}</p>
  <p><strong>Timeline:</strong> ${esc(timeline.weeks)} weeks${timeline.startDate ? ` from ${esc(timeline.startDate)}` : ""}</p>
  <p class="muted">Local free tools only. No paid tier or hosted service is needed to read this deck.</p>
</section>
<section class="slide" data-slide="creators">
  <p class="kicker">02 — Creator shortlist</p>
  <h2>Proof numbers and recent posts</h2>
  <div class="grid">${creatorCards}</div>
  <p class="muted">Proof numbers come from the supplied creator records; no number is invented.</p>
</section>
<section class="slide" data-slide="reach">
  <p class="kicker">03 — Reach estimate</p>
  <h2>${esc(reach.lowViews)}–${esc(reach.highViews)} estimated views</h2>
  <p><strong>${esc(reach.followers)}</strong> combined followers · <strong>${esc(reach.avgViews)}</strong> summed average views · <strong>${esc(reach.engagementRate)}%</strong> weighted engagement</p>
  <p class="muted">${esc(reach.method)}</p>
</section>
<section class="slide" data-slide="packages">
  <p class="kicker">04 — Packages and prices</p>
  <h2>Pick a package</h2>
  <div class="grid">${tierCards}</div>
</section>
<section class="slide" data-slide="timeline">
  <p class="kicker">05 — Timeline</p>
  <h2>${esc(timeline.weeks)}-week plan</h2>
  <ul>${phaseItems}</ul>
</section>
<section class="slide" data-slide="next-step">
  <p class="kicker">06 — Next step</p>
  <h2>Ready when you are</h2>
  <p>Reply with the package you want. Andy will confirm scope, creators, usage rights and dates before anything starts.</p>
  <p class="muted">Prepared for Glitch Agency in the black, white and orange style. Built locally with free tools.</p>
  <div class="footer"><span><strong>Glitch Agency</strong> × ${esc(proposal.client)}</span><span>Black / white / orange</span></div>
</section>
</body>
</html>
`;
}
