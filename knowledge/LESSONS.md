# Lessons, by module

What a pass learned, in the shape a pass can use. One block is one lesson; read
it before touching the module. A repeat merges into the block that is already
here; a lesson that stopped being true is marked `stale <commit>` and is never
returned again.

Proof is a commit, a run id or a URL. No proof, no entry.

## k-0001
module: components/room07/Room07.js
trap: React runs its capture and its bubble listeners on the same root, so calling stopPropagation in onKeyDownCapture also stops onKeyDown: the key that was meant to be protected does nothing at all.
check: node scripts/workbench-browser.mjs (opens a book, turns a page with ArrowRight, lifts a cartridge, presses Escape)
proof: f2d4bb8f
status: live

## k-0002
module: components/room07/Room07.js
trap: A mount-scoped debug handle that the cleanup deletes unconditionally goes missing when React mounts the room twice: the first mount's cleanup removes the second mount's window.__room07State.
check: node scripts/workbench-browser.mjs (phone context reads the room's state after a remount)
proof: fa2b5865
status: live

## k-0003
module: scripts/test-room07-skills.mjs
trap: fast-check's fc.double yields NaN unless noNaN is set, so a property over distances failed on a value the code already guards against and looked like a product bug.
check: for s in 1 2 3 4 5; do FC_SEED=$s node --test scripts/test-room07-skills.mjs; done
proof: 3e5bcffc
status: live

## k-0004
module: packages/avante-engine-sdk/src/recall.js
trap: A trigram cosine over every candidate costs more than the index saves. The first version scored all 11 000 documents of the speed fixture and answered in 22 ms, ten times over the budget, because each document paid for a Map lookup per query trigram.
check: node --test scripts/test-ava-autonomy.mjs (search answers in under a millisecond at 1 000 facts and 10 000 passages)
proof: R-070
status: live
