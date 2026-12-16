import { describe, test, expect } from "vitest";
import { migrateGroup } from "./migrate.js";
import { calculateBalances } from "./logic/logic.js";
import { MODE_SINGLE, MODE_EQUAL } from "./logic/constants.js";
import { deepFreeze } from "./test/deepFreeze.js";

const members = [
  { id: 1, name: "Rahul" },
  { id: 2, name: "Priya" },
  { id: 3, name: "Amit" }
];

function groupWith(expenses) {
  return { id: 1, name: "Goa", members: members, expenses: expenses };
}

// The newest format (v4)
const newest = {
  id: 1,
  description: "Dinner",
  amount: 900,
  payerMode: MODE_SINGLE,
  payers: [{ id: 1 }],
  splitMode: MODE_EQUAL,
  splits: [{ id: 1 }, { id: 2 }, { id: 3 }]
};

// The format of v3 (ids) and of v1 and v2 (names)
const v3 = { id: 1, description: "Dinner", amount: 900, paidBy: 1, splitBetween: [1, 2, 3] };
const v2 = {
  id: 1,
  description: "Dinner",
  amount: 900,
  paidBy: "Rahul",
  splitBetween: ["Rahul", "Priya", "Amit"]
};

// Freezes an object and everything inside it, so any attempt to change it throws
function deepFreeze(value) {
  Object.freeze(value);
  for (const key of Object.keys(value)) {
    const inner = value[key];
    if (typeof inner === "object" && inner !== null && !Object.isFrozen(inner)) {
      deepFreeze(inner);
    }
  }
  return value;
}

describe("Expenses in the newest format", function () {
  test("nothing changes, and the very same group object comes back", function () {
    const g = groupWith([newest]);
    const result = migrateGroup(g);
    expect(result.changed).toBe(false);
    expect(result.group).toBe(g);
  });
});

describe("Expenses from older versions", function () {
  test("v3 (ids) becomes the newest format", function () {
    const result = migrateGroup(groupWith([v3]));
    expect(result.changed).toBe(true);
    expect(result.group.expenses).toEqual([newest]);
  });

  test("v1 and v2 (names) become the newest format", function () {
    const result = migrateGroup(groupWith([v2]));
    expect(result.changed).toBe(true);
    expect(result.group.expenses).toEqual([newest]);
  });

  test("names are matched ignoring capitals and spaces", function () {
    const odd = { ...v2, paidBy: "  rahul ", splitBetween: ["PRIYA"] };
    const result = migrateGroup(groupWith([odd]));
    expect(result.group.expenses[0].payers).toEqual([{ id: 1 }]);
    expect(result.group.expenses[0].splits).toEqual([{ id: 2 }]);
  });

  test("ids and names can be mixed", function () {
    const mixed = { ...v2, paidBy: 2, splitBetween: [1, "Amit"] };
    const result = migrateGroup(groupWith([mixed]));
    expect(result.group.expenses[0].payers).toEqual([{ id: 2 }]);
    expect(result.group.expenses[0].splits).toEqual([{ id: 1 }, { id: 3 }]);
  });

  test("a person listed twice is counted once", function () {
    const twice = { ...v2, splitBetween: ["Rahul", "rahul", "Priya"] };
    const result = migrateGroup(groupWith([twice]));
    expect(result.group.expenses[0].splits).toEqual([{ id: 1 }, { id: 2 }]);
  });

  test("a name that matches nobody is left out of the split", function () {
    const ghost = { ...v2, splitBetween: ["Rahul", "Ghost"] };
    const result = migrateGroup(groupWith([ghost]));
    expect(result.group.expenses[0].splits).toEqual([{ id: 1 }]);
  });

  test("converted old data works with the calculations", function () {
    const result = migrateGroup(groupWith([v2]));
    expect(calculateBalances(result.group)).toEqual({ 1: 600, 2: -300, 3: -300 });
  });
});

describe("Damaged expenses", function () {
  test("an unknown payer drops the expense", function () {
    const result = migrateGroup(groupWith([{ ...v2, paidBy: "Ghost" }]));
    expect(result.changed).toBe(true);
    expect(result.group.expenses).toEqual([]);
  });

  test("a payer id that is not a member drops the expense", function () {
    const result = migrateGroup(groupWith([{ ...v3, paidBy: 99 }]));
    expect(result.group.expenses).toEqual([]);
  });

  test("an empty split, or a split of strangers, drops the expense", function () {
    expect(migrateGroup(groupWith([{ ...v3, splitBetween: [] }])).group.expenses).toEqual([]);
    expect(migrateGroup(groupWith([{ ...v2, splitBetween: ["Ghost"] }])).group.expenses).toEqual([]);
  });

  test("an expense in neither format is dropped", function () {
    const odd = { id: 1, description: "x", amount: 10 };
    expect(migrateGroup(groupWith([odd])).group.expenses).toEqual([]);
  });

  test("an expense with a damaged description or amount is dropped", function () {
    expect(migrateGroup(groupWith([{ ...newest, description: 5 }])).group.expenses).toEqual([]);
    expect(migrateGroup(groupWith([{ ...newest, amount: "900" }])).group.expenses).toEqual([]);
  });

  test("the good expenses are kept when one is dropped", function () {
    const result = migrateGroup(groupWith([v3, { ...v3, id: 2, paidBy: 99 }]));
    expect(result.group.expenses).toHaveLength(1);
    expect(result.group.expenses[0].id).toBe(1);
  });
});

describe("Damaged groups", function () {
  test("things that are not groups give null", function () {
    expect(migrateGroup(null)).toBeNull();
    expect(migrateGroup("text")).toBeNull();
    expect(migrateGroup({ id: 1, name: "x", members: [] })).toBeNull();
    expect(migrateGroup({ id: "1", name: "x", members: [], expenses: [] })).toBeNull();
    expect(migrateGroup({ id: 1, name: 5, members: [], expenses: [] })).toBeNull();
  });

  test("a damaged member gives null", function () {
    expect(migrateGroup({ id: 1, name: "x", members: [{ id: 1 }], expenses: [] })).toBeNull();
    expect(migrateGroup({ id: 1, name: "x", members: [members[0], null], expenses: [] })).toBeNull();
  });
});

describe("Safety", function () {
  test("the group that was passed in is not changed", function () {
    const g = deepFreeze(groupWith([v3, { ...v2, id: 2 }]));
    const result = migrateGroup(g);
    expect(result.group.expenses).toHaveLength(2);
    expect(g.expenses[0].paidBy).toBe(1);
  });

  test("converting twice changes nothing the second time", function () {
    const first = migrateGroup(groupWith([v2, { ...v3, id: 2 }]));
    const second = migrateGroup(first.group);
    expect(first.changed).toBe(true);
    expect(second.changed).toBe(false);
    expect(second.group).toBe(first.group);
  });

  test("the other fields of the group are kept", function () {
    const g = { ...groupWith([v3]), extra: "keep" };
    const result = migrateGroup(g);
    expect(result.group.extra).toBe("keep");
    expect(result.group.members).toBe(members);
    expect(result.group.name).toBe("Goa");
  });
});