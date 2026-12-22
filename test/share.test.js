import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeShare, encodeShare } from "../site/share.js";

const entries = [{ number: "00091", stake: 2.5 }, { number: "46081", stake: 20 }];

test("a shared link round-trips numbers and stakes", () => {
  assert.deepEqual(decodeShare(encodeShare(entries)), entries);
});

test("invalid parts of a link are ignored", () => {
  assert.deepEqual(decodeShare("#n=91-20_abcde-5_12345-0_12345-x_46081-20"), [entries[1]]);
  assert.deepEqual(decodeShare("#other"), []);
});
