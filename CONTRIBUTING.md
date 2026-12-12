# Contributing

Avante Engine is MIT. The smallest useful patch is the best first patch:
one behaviour, one test, one check that proves it.

## First patch (30 minutes)

1. **Pick a row.** `ROADMAP_LEDGER.md` is the only list that counts. Take the
   top `[ ]` row whose files are in your area, or choose a `[!]` row only if
   you hold the credential it needs.
2. **Read the contract.** `docs/ARCHITECTURE.md` names the package; its
   README or `docs/API.md` section is the surface you may touch. Nothing
   lives only in a site — if your change is needed by a consumer, it lands
   in a package here first.
3. **Smallest change.** One file, one behaviour. Match the surrounding style;
   the codebase is plain ESM/Rust with no formatter config to fight.
4. **Prove it.** Add or extend the test that names your change
   (`scripts/test-*.mjs`), and run the gate for the area you touched:

   ```sh
   npm run check:guards        # avante, wasm budget, orders, licences, skills
   npm run check               # the whole chain (node)
   npm test                    # cargo + node suites + smoke (test-parts)
   npm run typecheck           # tsc over the SDK declarations
   cargo test --workspace --locked
   ```

5. **No silent self-modification.** If you absorbed something from outside,
   it carries a source URL, a licence on the permissive list, and a passing
   gate (`absorbRecord`, `verifyBeforeClose`). A patch without those is
   refused, not reviewed.
6. **Commit.** Conventional subject (`feat(wasm): …`, `fix(policy): …`),
   body naming the check that ran. Never `[skip ci]`. The proof column in
   the ledger row is the command, not an intention.

## Rules that hold everywhere

- Free and open source only; no paid licences. New assets need a
  `licenses.json` entry (source URL + licence name) and the licence gate green.
- Balanced effort is the default preset. Never switch a lane on your own;
  every reply names the resolved model and the effort it used.
- No downscale, no primitive-block fallback where a real asset belongs.
- AI work refuses only Andrew's four stops (`ava-stops.js`); everything else
  runs. Do not add a fifth.
- Redirects, docs and generated files (`docs/SKILLS.md`,
  `packages/avante-embedded/`) are rebuilt by their scripts — never hand-edited.

## Where things live

`docs/ARCHITECTURE.md` (the four cores), `docs/API.md` (entry points),
`docs/PLATFORMS.md` (setup per platform), `ENGINE_CONTRACT.md` (the engine
contract), `packages/avante-editorial/REFERENCE-TOKENS.md` (every measured
number the web look reads).
