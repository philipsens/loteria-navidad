import { test } from "node:test";
import assert from "node:assert/strict";
import { check, normalize } from "../site/check.js";

const results = { status: "1", year: "2026", 91: "1000", 46081: "60000" };
const during = { year: 2026, status: 1 };

test("normalize pads to five digits and rejects other input", () => {
  assert.equal(normalize(" 91 "), "00091");
  assert.equal(normalize("123456"), null);
  assert.equal(normalize("12a"), null);
});

test("prize is proportional to the stake, including leading-zero numbers", () => {
  assert.deepEqual(check("46081", 20, results, during), { state: "won", euros: 6000 });
  assert.deepEqual(check("00091", 5, results, during), { state: "won", euros: 25 });
});

test("a missing number is only final after the draw", () => {
  assert.equal(check("12345", 20, results, during).state, "none-yet");
  assert.equal(check("12345", 20, results, { year: 2026, status: 2 }).state, "none");
});

test("metadata keys and stale years never count as a result", () => {
  assert.equal(check("46081", 20, results, { year: 2027, status: 0 }).state, "pending");
  assert.equal(check("46081", 20, { ...results, year: "2025" }, during).state, "pending");
});
