import { describe, test, expect } from "vitest";
import { entriesFromValues, valuesFromEntries, hintText } from "./entries.js";
import { addExpense, calculateBalances } from "./logic/logic.js";
import {
  MODE_SINGLE,
  MODE_EQUAL,
  MODE_EXACT,
  MODE_PERCENT,
  MODE_SHARES
} from "./logic/constants.js";

const members = [{ id: 1, name: "A" }, { id: 2, name: "B" }, { id: 3, name: "C" }];
const group = { id: 1, name: "T", members: members, expenses: [] };

describe("Reading the number boxes (entriesFromValues)", function () {
  test("filled boxes become entries with numbers, in member order", function () {
    expect(entriesFromValues(members, { 2: "400", 1: "800" })).toEqual([
      { id: 1, value: 800 },
      { id: 2, value: 400 }
    ]);
  });

  test("blank, zero and spaces-only boxes are skipped", function () {
    expect(entriesFromValues(members, { 1: "", 2: "0", 3: "   " })).toEqual([]);
  });

  test("decimals are kept", function () {
    expect(entriesFromValues(members, { 1: "12.5" })).toEqual([{ id: 1, value: 12.5 }]);
  });

  test("boxes of members who are no longer in the group are ignored", function () {
    expect(entriesFromValues(members, { 9: "100" })).toEqual([]);
  });

  test("a negative value is kept, so the logic can reject it", function () {
    const entries = entriesFromValues(members, { 1: "-5" });
    expect(entries).toEqual([{ id: 1, value: -5 }]);

    const result = addExpense(group, {
      description: "x",
      amount: 100,
      payerMode: MODE_SHARES,
      payers: entries,
      splitMode: MODE_EQUAL,
      splits: [{ id: 1 }]
    });
    expect(result.success).toBe(false);
    expect(result.error).toContain("greater than 0");
  });
});

describe("Filling the number boxes (valuesFromEntries)", function () {
  test("entries become text", function () {
    expect(valuesFromEntries([{ id: 1, value: 800 }, { id: 2, value: 12.5 }])).toEqual({
      1: "800",
      2: "12.5"
    });
  });

  test("filling the boxes and reading them again gives the same entries", function () {
    const entries = [{ id: 1, value: 800 }, { id: 3, value: 150.75 }];
    expect(entriesFromValues(members, valuesFromEntries(entries))).toEqual(entries);
  });
});

describe("Hints (hintText)", function () {
  test("single and equal show nothing", function () {
    expect(hintText(MODE_SINGLE, [{ id: 1 }], 100, "x")).toBe("");
    expect(hintText(MODE_EQUAL, [{ id: 1 }], 100, "x")).toBe("");
  });

  test("exact amounts show the total against the expense amount", function () {
    const entries = [{ id: 1, value: 800 }, { id: 2, value: 300 }];
    expect(hintText(MODE_EXACT, entries, 1200, "x")).toBe("Entered: ₹1,100 of ₹1,200");
  });

  test("exact amounts without an expense amount show only the total", function () {
    expect(hintText(MODE_EXACT, [{ id: 1, value: 800 }], NaN, "x")).toBe("Entered: ₹800");
  });

  test("percentages show the total against 100", function () {
    const entries = [{ id: 1, value: 50 }, { id: 2, value: 30 }];
    expect(hintText(MODE_PERCENT, entries, 1000, "x")).toBe("Entered: 80% of 100%");
  });

  test("share ratio shows the number of shares and finishes the sentence", function () {
    const entries = [{ id: 1, value: 2 }, { id: 2, value: 1 }];
    expect(hintText(MODE_SHARES, entries, 1000, "did not pay")).toBe(
      "Total shares: 3. Leave blank for anyone who did not pay."
    );
  });

  test("the total avoids decimal errors", function () {
    const entries = [{ id: 1, value: 0.1 }, { id: 2, value: 0.2 }];
    expect(hintText(MODE_EXACT, entries, 1, "x")).toBe("Entered: ₹0.3 of ₹1");
  });
});

describe("From typed text to balances", function () {
  test("the two-payer dinner with a share-ratio split", function () {
    const result = addExpense(group, {
      description: "Dinner",
      amount: 1200,
      payerMode: MODE_EXACT,
      payers: entriesFromValues(members, { 1: "800", 2: "400" }),
      splitMode: MODE_SHARES,
      splits: entriesFromValues(members, { 1: "2", 2: "1", 3: "1" })
    });

    expect(result.success).toBe(true);
    expect(calculateBalances(result.group)).toEqual({ 1: 200, 2: 100, 3: -300 });
  });
});