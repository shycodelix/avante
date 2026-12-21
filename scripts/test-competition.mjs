import test from "node:test";
import assert from "node:assert/strict";
import { competitionId, competitionKey, competitions } from "../packages/feed/competition.ts";

const first = { source: "opendota", titleId: "dota-2", competitionId: "45", tournament: "Summer Cup" };
const key = "opendota:dota-2:45";
test("name collisions cannot merge competitions or split a renamed one", () => {
  const rows = [first, {...first, tournament: "New name"}, {...first, competitionId: "46"},
    {...first, source: "pandascore"}, {...first, titleId: "cs2"}, {...first, competitionId: undefined}];
  const { options, selected } = competitions(rows, key);
  assert.equal(options.length, 4);
  assert.equal(new Set(options.map(o => o.label)).size, 4);
  assert.equal(selected, key);
  assert.deepEqual(rows.filter(r => competitionKey(r) === selected), rows.slice(0, 2));
});
test("untrusted, repeated or stale choices fall back to the whole board", () => {
  for (const value of [0, -1, 1.2, 2 ** 53, "", " 1", "001", "0", "ps-1", null, [], true]) {
    assert.equal(competitionId(value), undefined);
  }
  assert.equal(competitionId(45), competitionId("45"));
  for (const query of [[key], [key,key], "Summer Cup", "opendota:dota-2:99", undefined]) {
    assert.equal(competitions([first], query).selected, undefined);
  }
  assert.deepEqual(competitions([], key), { options: [], selected: undefined });
  assert.equal(competitionKey({...first, competitionId: undefined}), undefined);
});
