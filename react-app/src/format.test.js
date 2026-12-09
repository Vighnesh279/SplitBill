import { describe, test, expect } from "vitest";
import { formatMoney, describeEntries } from "./format.js";
import { MODE_SINGLE, MODE_EQUAL, MODE_EXACT, MODE_PERCENT, MODE_SHARES } from "./logic/constants.js";

const group = {
  id: 1,
  name: "T",
  members: [{ id: 1, name: "A" }, { id: 2, name: "B" }],
  expenses: []
};

describe("formatMoney", function () {
  test("adds the rupee sign", function () {
    expect(formatMoney(0)).toBe("₹0");
    expect(formatMoney(1200)).toBe("₹1,200");
  });

  test("uses the Indian digit grouping", function () {
    expect(formatMoney(1234567)).toBe("₹12,34,567");
  });
});

describe("describeEntries", function () {
  const withValues = [{ id: 1, value: 800 }, { id: 2, value: 400 }];

  test("single and equal show names only", function () {
    expect(describeEntries(group, [{ id: 1 }], MODE_SINGLE)).toBe("A");
    expect(describeEntries(group, [{ id: 1 }, { id: 2 }], MODE_EQUAL)).toBe("A, B");
  });

  test("exact amounts show rupees", function () {
    expect(describeEntries(group, withValues, MODE_EXACT)).toBe("A ₹800, B ₹400");
  });

  test("percentages show a percent sign", function () {
    expect(describeEntries(group, [{ id: 1, value: 60 }, { id: 2, value: 40 }], MODE_PERCENT))
      .toBe("A 60%, B 40%");
  });

  test("shares show a multiplier", function () {
    expect(describeEntries(group, [{ id: 1, value: 2 }, { id: 2, value: 1 }], MODE_SHARES))
      .toBe("A ×2, B ×1");
  });
});