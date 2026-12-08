import { describe, test, expect } from "vitest";
import { parseSavedData } from "./storage.js";

const emptyData = { groups: [], currentGroupId: null };

const goodExpense = {
  id: 1,
  description: "Dinner",
  amount: 100,
  payerMode: "single",
  payers: [{ id: 1 }],
  splitMode: "equal",
  splits: [{ id: 1 }, { id: 2 }]
};

const goodGroup = {
  id: 1,
  name: "Goa",
  members: [{ id: 1, name: "A" }, { id: 2, name: "B" }],
  expenses: [goodExpense]
};

describe("Reading saved data (parseSavedData)", function () {
  test("nothing saved gives empty data", function () {
    expect(parseSavedData(null)).toEqual(emptyData);
  });

  test("text that is not JSON gives empty data", function () {
    expect(parseSavedData("not json")).toEqual(emptyData);
  });

  test("JSON of the wrong shape gives empty data", function () {
    expect(parseSavedData("null")).toEqual(emptyData);
    expect(parseSavedData('{"groups": 5}')).toEqual(emptyData);
  });

  test("saved data is read back exactly", function () {
    const data = { groups: [goodGroup], currentGroupId: 1 };
    expect(parseSavedData(JSON.stringify(data))).toEqual(data);
  });

  test("a damaged group is skipped and the good one is kept", function () {
    const data = { groups: [{ id: 2, name: 5 }, goodGroup], currentGroupId: 1 };
    expect(parseSavedData(JSON.stringify(data)).groups).toEqual([goodGroup]);
  });

  test("a group with expenses in an old format is skipped", function () {
    const oldExpense = { id: 1, description: "x", amount: 10, paidBy: 1, splitBetween: [1, 2] };
    const oldGroup = { ...goodGroup, expenses: [oldExpense] };
    const data = { groups: [oldGroup], currentGroupId: 1 };
    expect(parseSavedData(JSON.stringify(data))).toEqual(emptyData);
  });

  test("a current group that does not exist becomes null", function () {
    const data = { groups: [goodGroup], currentGroupId: 99 };
    expect(parseSavedData(JSON.stringify(data)).currentGroupId).toBeNull();
  });
});