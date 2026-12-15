# vendor/ — absorbed repositories, kept whole

Each folder here is another project's tree, copied as it ships: its own licence
is inside it, beside a `PROVENANCE.md` naming the source URL, the commit that was
read and the ledger row that allowed it.

**Do not edit anything in here.** A change in this folder is a fork with no
provenance. Read it, take the technique, and write it again in Avante's own code
— that is the rule the folder exists to make honest.

## What may be here

Only a repository whose row in `docs/ABSORB-LEDGER.md` says `code`: MIT,
Apache-2.0, BSD, MPL, zlib, Unlicense or public domain. A `reference` row (GPL,
AGPL, a commercial-use ban, no licence, an unclear one) may **never** appear
here, and `scripts/absorb-vendor.mjs` refuses to copy one even if the plan asks
for it.

## How it gets here

    node scripts/absorb-vendor.mjs            # every row of registry/absorb-vendor.json
    node scripts/absorb-vendor.mjs --only wfc # one of them
    node scripts/absorb-vendor.mjs --check    # what is missing, and nothing else

The script clones `--depth 1 --single-branch`, copies the tree, drops `.git`,
and writes `PROVENANCE.md`. It is idempotent: a folder already at the same commit
is left alone.

The chat that wrote this cannot run it — there is no shell there, and no clone —
so `.github/workflows/absorb-vendor.yml` runs it in Actions on a `freebuff-absorb-*`
branch, or when dispatched by hand, and commits the result back to that branch.

## Where the trees live

Decided 2026-12-16: the vendored trees stay on the `freebuff-absorb-*` branch they
were copied to, and move to `master` only after a technique from a tree has been
rewritten in Avante's own code. Being here is reading material, not adoption.

## Weights

Model weights are never here. `registry/absorb-vendor.json` records the link and
says `link-only`; the download is the reader's, not this repository's.
