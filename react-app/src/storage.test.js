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

// The same group as saved by an older version (an id-based payer, no payers or splits)
const oldExpense = {
  id: 1,
  description: "Dinner",
  amount: 100,
  paidBy: 1,
  splitBetween: [1, 2]
};

const text = value => JSON.stringify(value);

describe("Reading saved data (parseSavedData)", function () {
  test("nothing saved gives empty data and needs no backup", function () {
    expect(parseSavedData(null)).toEqual({ data: emptyData, backup: false });
  });

  test("text that is not JSON gives empty data and asks for a backup", function () {
    expect(parseSavedData("not json")).toEqual({ data: emptyData, backup: true });
  });

  test("JSON of the wrong shape gives empty data and asks for a backup", function () {
    expect(parseSavedData("null")).toEqual({ data: emptyData, backup: true });
    expect(parseSavedData('{"groups": 5}')).toEqual({ data: emptyData, backup: true });
  });

  test("saved data is read back exactly, with no backup", function () {
    const data = { groups: [goodGroup], currentGroupId: 1 };
    expect(parseSavedData(text(data))).toEqual({ data: data, backup: false });
  });

  test("a damaged group is skipped, the good one is kept, and a backup is asked for", function () {
    const data = { groups: [{ id: 2, name: 5 }, goodGroup], currentGroupId: 1 };
    const result = parseSavedData(text(data));
    expect(result.data.groups).toEqual([goodGroup]);
    expect(result.backup).toBe(true);
  });

  test("a group in an older format is converted, not skipped", function () {
    const oldGroup = { ...goodGroup, expenses: [oldExpense] };
    const result = parseSavedData(text({ groups: [oldGroup], currentGroupId: 1 }));
    expect(result.data.groups[0].expenses).toEqual([goodExpense]);
    expect(result.backup).toBe(true);
  });

  test("a current group that does not exist becomes null", function () {
    const data = { groups: [goodGroup], currentGroupId: 99 };
    const result = parseSavedData(text(data));
    expect(result.data.currentGroupId).toBeNull();
    expect(result.backup).toBe(false);
  });

  test("converted data needs no backup the second time", function () {
    const oldGroup = { ...goodGroup, expenses: [oldExpense] };
    const first = parseSavedData(text({ groups: [oldGroup], currentGroupId: 1 }));
    const second = parseSavedData(text(first.data));
    expect(first.backup).toBe(true);
    expect(second.backup).toBe(false);
    expect(second.data).toEqual(first.data);
  });
});

describe("The very old single-group key", function () {
  const oldGroup = {
    name: "Goa",
    members: goodGroup.members,
    expenses: []
  };

  test("an old group becomes group 1 and the current group", function () {
    const result = parseSavedData(null, text(oldGroup));
    expect(result.data.groups).toEqual([{ id: 1, name: "Goa", members: goodGroup.members, expenses: [] }]);
    expect(result.data.currentGroupId).toBe(1);
    expect(result.backup).toBe(false);
  });

  test("its expenses are converted, including ones that use names", function () {
    const withNames = {
      ...oldGroup,
      members: [{ id: 1, name: "Rahul" }, { id: 2, name: "Priya" }],
      expenses: [
        { id: 1, description: "Lunch", amount: 200, paidBy: "Priya", splitBetween: ["Rahul", "Priya"] }
      ]
    };
    const result = parseSavedData(null, text(withNames));
    expect(result.data.groups[0].expenses[0].payers).toEqual([{ id: 2 }]);
    expect(result.data.groups[0].expenses[0].splits).toEqual([{ id: 1 }, { id: 2 }]);
  });

  test("it is ignored when the current key has saved text", function () {
    const data = { groups: [goodGroup], currentGroupId: 1 };
    const result = parseSavedData(text(data), text(oldGroup));
    expect(result.data).toEqual(data);
  });

  test("an old group without a name is ignored", function () {
    expect(parseSavedData(null, text({ ...oldGroup, name: "" })).data).toEqual(emptyData);
  });

  test("an old key that is not JSON gives empty data", function () {
    expect(parseSavedData(null, "not json").data).toEqual(emptyData);
  });
});