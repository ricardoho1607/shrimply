"use strict";

const { isDeepStrictEqual } = require("node:util");

const OVERWATCH_ONLY_POND_FIELDS = new Set(["latestPlanktonOverwatch", "updatedAt"]);

const onlyOverwatchPondFieldsChanged = (before, after) => {
  if (!before || !after) return false;
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const key of keys) {
    if (OVERWATCH_ONLY_POND_FIELDS.has(key)) continue;
    if (!isDeepStrictEqual(before[key], after[key])) return false;
  }
  return true;
};

module.exports = { onlyOverwatchPondFieldsChanged };
