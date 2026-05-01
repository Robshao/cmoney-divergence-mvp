import assert from "node:assert/strict";
import { backtestRows, rawStocks } from "../src/data.js";
import { scoreStocks, summarizeBacktest } from "../src/scoring.js";

const scored = scoreStocks(rawStocks);

assert.equal(scored.length, rawStocks.length);
assert.equal(scored[0].ticker, "2330");
assert.ok(scored[0].isAlert);
assert.equal(scored[0].alertType, "retailBull");

const tsmc = scored.find((stock) => stock.ticker === "2330");
const fubon = scored.find((stock) => stock.ticker === "2881");

assert.ok(tsmc.divergenceScore < -1.5);
assert.ok(fubon.divergenceScore > 1.5);

const summary = summarizeBacktest(backtestRows.filter((row) => row.label !== "低背離對照組"));

assert.equal(summary.totalSignals, 43);
assert.ok(summary.weightedFiveDay < 0);

console.log("Scoring tests passed.");
