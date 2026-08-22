import { describe, expect, it } from "vitest";
import {
  addPaise,
  paise,
  percentageHalfUp,
  serializePaise,
} from "../src/common/money";

describe("money", () => {
  it("never uses floating point and serializes bigint safely", () => {
    expect(serializePaise(addPaise(paise(100n), paise(25n)))).toBe("125");
  });

  it("rounds percentages half-up in paise", () => {
    expect(percentageHalfUp(paise(105n), 1_000)).toBe(11n);
  });

  it("rejects negative money", () => {
    expect(() => paise(-1n)).toThrow(RangeError);
  });
});

