import { describe, test, expect } from "vitest";
import { formatMoney, describeEntries, describeBalance, buildSettlementText } from "./format.js";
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

describe("describeBalance", function () {
  test("a positive balance gets money back", function () {
    expect(describeBalance("A", 1200)).toBe("A gets back ₹1,200");
  });

  test("a negative balance owes money", function () {
    expect(describeBalance("A", -50)).toBe("A owes ₹50");
  });

  test("a zero balance is settled", function () {
    expect(describeBalance("A", 0)).toBe("A is settled");
  });
});

describe("buildSettlementText", function () {
  const trip = {
    id: 1,
    name: "Goa",
    members: [{ id: 1, name: "A" }, { id: 2, name: "B" }, { id: 3, name: "C" }],
    expenses: [
      {
        id: 1,
        description: "Villa",
        amount: 900,
        payerMode: MODE_SINGLE,
        payers: [{ id: 1 }],
        splitMode: MODE_EQUAL,
        splits: [{ id: 1 }, { id: 2 }, { id: 3 }]
      }
    ]
  };

  test("lists who pays whom, under the group name", function () {
    expect(buildSettlementText(trip)).toBe(
      "SplitBill: Goa\n\nB pays A ₹300\nC pays A ₹300"
    );
  });

  test("says so when everyone is settled", function () {
    expect(buildSettlementText({ ...trip, expenses: [] })).toBe(
      "SplitBill: Goa\n\nAll settled up!"
    );
  });

  test("works for a group of two", function () {
    const pair = {
      ...group,
      name: "T",
      expenses: [
        {
          id: 1,
          description: "Villa",
          amount: 900,
          payerMode: MODE_SINGLE,
          payers: [{ id: 1 }],
          splitMode: MODE_EQUAL,
          splits: [{ id: 1 }, { id: 2 }]
        }
      ]
    };
    expect(buildSettlementText(pair)).toBe("SplitBill: T\n\nB pays A ₹450");
  });
});