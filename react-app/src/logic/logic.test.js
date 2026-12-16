import { describe, test, expect } from "vitest";
import {
  MODE_SINGLE,
  MODE_EQUAL,
  MODE_EXACT,
  MODE_PERCENT,
  MODE_SHARES
} from "./constants.js";
import {
  toPaise,
  allocateByWeights,
  resolveShares,
  addExpense,
  updateExpense,
  deleteExpense,
  expenseInvolves,
  calculateBalances,
  calculateSettlements,
  getMemberName,
  addMembers,
  renameMember,
  checkRemoveMember,
  removeMember,
  checkNewGroup,
  totalExpenses
} from "./logic.js";
import { deepFreeze } from "../test/deepFreeze.js";

// ---------- Helpers for building test data ----------

function makeGroup(count) {
  const names = ["A", "B", "C", "D", "E", "F", "G", "H"];
  const members = [];
  for (let i = 0; i < count; i++) {
    members.push({ id: i + 1, name: names[i] });
  }
  return { id: 1, name: "Test", members: members, expenses: [] };
}

// One payer, equal split
function simpleExpense(amount, payerId, splitIds) {
  return {
    description: "Test",
    amount: amount,
    payerMode: MODE_SINGLE,
    payers: [{ id: payerId }],
    splitMode: MODE_EQUAL,
    splits: splitIds.map(id => ({ id: id }))
  };
}

// A fresh valid expense every time it is called
const good = () => simpleExpense(1200, 1, [1, 2, 3]);

// Adds an expense and returns the NEW group. Throws if the logic refuses it.
function mustAdd(group, expense) {
  const result = addExpense(group, expense);
  if (!result.success) {
    throw new Error("Could not add the expense: " + result.error);
  }
  return result.group;
}

// Sample trip: A paid 8000 for all four, B paid 1600 for B and C
function makeSampleGroup() {
  let g = makeGroup(4);
  g = mustAdd(g, simpleExpense(8000, 1, [1, 2, 3, 4]));
  g = mustAdd(g, simpleExpense(1600, 2, [2, 3]));
  return g;
}

function emptyGroup() {
  return { id: 1, name: "T", members: [], expenses: [] };
}

// The result must be a failure, and (if given) the error must contain the text
function expectFailure(result, textInError) {
  expect(result.success).toBe(false);
  if (textInError !== undefined) {
    expect(result.error).toContain(textInError);
  }
}

function sumPaise(balances) {
  let total = 0;
  for (const id in balances) {
    total += toPaise(balances[id]);
  }
  return total;
}

// Applies every payment and returns what each person still owes or is owed, in paise
function afterPayments(balances, transfers) {
  const net = {};
  for (const id in balances) {
    net[id] = toPaise(balances[id]);
  }
  for (const t of transfers) {
    net[t.from] += toPaise(t.amount);
    net[t.to] -= toPaise(t.amount);
  }
  return net;
}

function allZero(net) {
  return Object.values(net).every(value => value === 0);
}

// Repeatable "random" numbers, so a failing round can be found again
let seed = 12345;
function random() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
function randomInt(min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

// ---------- Money helpers ----------
describe("Money helpers", function () {
  test("toPaise converts rupees to whole paise", function () {
    expect(toPaise(1200)).toBe(120000);
    expect(toPaise(19.99)).toBe(1999);
    expect(toPaise(0.1 + 0.2)).toBe(30);
  });

  test("allocateByWeights hands the leftover paisa to the first person", function () {
    expect(allocateByWeights(100000, [1, 1, 1])).toEqual([33334, 33333, 33333]);
  });

  test("allocateByWeights follows the weights", function () {
    expect(allocateByWeights(1000, [2, 1, 1])).toEqual([500, 250, 250]);
  });

  test("allocateByWeights always adds up to the total", function () {
    const totals = [1, 7, 99, 10001, 123457];
    const weightSets = [[1, 1, 1], [1, 2, 3], [5, 5], [1, 1, 1, 1, 1, 1, 1]];
    for (const total of totals) {
      for (const weights of weightSets) {
        const sum = allocateByWeights(total, weights).reduce((s, v) => s + v, 0);
        expect(sum).toBe(total);
      }
    }
  });
});

// ---------- resolveShares ----------
describe("Sharing money (resolveShares)", function () {
  test("single payer pays everything", function () {
    expect(resolveShares(500, MODE_SINGLE, [{ id: 1 }]).paise).toEqual({ 1: 50000 });
  });

  test("equal split of 1000 between 3 adds up exactly", function () {
    const r = resolveShares(1000, MODE_EQUAL, [{ id: 1 }, { id: 2 }, { id: 3 }]);
    expect(r.paise).toEqual({ 1: 33334, 2: 33333, 3: 33333 });
  });

  test("exact amounts that match the total are accepted", function () {
    const r = resolveShares(1000, MODE_EXACT, [{ id: 1, value: 700 }, { id: 2, value: 300 }]);
    expect(r.paise).toEqual({ 1: 70000, 2: 30000 });
  });

  test("exact amounts that do not match the total are rejected", function () {
    const r = resolveShares(1000, MODE_EXACT, [{ id: 1, value: 700 }, { id: 2, value: 200 }]);
    expectFailure(r, "900");
  });

  test("percentages that total 100 are accepted", function () {
    const r = resolveShares(1000, MODE_PERCENT, [
      { id: 1, value: 50 }, { id: 2, value: 30 }, { id: 3, value: 20 }
    ]);
    expect(r.paise).toEqual({ 1: 50000, 2: 30000, 3: 20000 });
  });

  test("percentages that do not total 100 are rejected", function () {
    const r = resolveShares(1000, MODE_PERCENT, [{ id: 1, value: 50 }, { id: 2, value: 30 }]);
    expectFailure(r, "80%");
  });

  test("share ratio 2:1:1 splits 1000 as 500, 250, 250", function () {
    const r = resolveShares(1000, MODE_SHARES, [
      { id: 1, value: 2 }, { id: 2, value: 1 }, { id: 3, value: 1 }
    ]);
    expect(r.paise).toEqual({ 1: 50000, 2: 25000, 3: 25000 });
  });

  test("an unknown mode is rejected", function () {
    expectFailure(resolveShares(100, "bogus", [{ id: 1 }]), "Unknown");
  });
});

// ---------- Validation ----------
describe("Validation (addExpense)", function () {
  test("a valid expense is added", function () {
    const g = makeGroup(3);
    const result = addExpense(g, good());
    expect(result.success).toBe(true);
    expect(result.group.expenses).toHaveLength(1);
  });

  test("empty description is rejected", function () {
    expectFailure(addExpense(makeGroup(3), { ...good(), description: "   " }), "Description");
  });

  test("amount 0 is rejected", function () {
    expectFailure(addExpense(makeGroup(3), { ...good(), amount: 0 }), "greater than 0");
  });

  test("negative amount is rejected", function () {
    expectFailure(addExpense(makeGroup(3), { ...good(), amount: -50 }), "greater than 0");
  });

  test("amount that is not a number is rejected", function () {
    expectFailure(addExpense(makeGroup(3), { ...good(), amount: NaN }), "greater than 0");
    expectFailure(addExpense(makeGroup(3), { ...good(), amount: "100" }), "greater than 0");
  });

  test("more than 2 decimal places is rejected", function () {
    expectFailure(addExpense(makeGroup(3), { ...good(), amount: 10.005 }), "2 decimal");
  });

  test("an amount above the limit is rejected, the limit itself is accepted", function () {
    expectFailure(addExpense(makeGroup(3), { ...good(), amount: 10000001 }), "cannot be more than");
    expectFailure(addExpense(makeGroup(3), { ...good(), amount: 1e300 }), "cannot be more than");
    expectFailure(addExpense(makeGroup(3), { ...good(), amount: Infinity }), "cannot be more than");
    expect(addExpense(makeGroup(3), { ...good(), amount: 10000000 }).success).toBe(true);
  });

  test("a huge share value is rejected instead of producing broken balances", function () {
    const huge = {
      ...good(),
      splitMode: MODE_SHARES,
      splits: [{ id: 1, value: 1e308 }, { id: 2, value: 1 }]
    };
    expectFailure(addExpense(makeGroup(3), huge), "at most");
  });

  test("no payer is rejected", function () {
    expectFailure(addExpense(makeGroup(3), { ...good(), payers: [] }), "Payer is required");
  });

  test("a payer who is not in the group is rejected", function () {
    expectFailure(addExpense(makeGroup(3), { ...good(), payers: [{ id: 99 }] }), "belong");
  });

  test("nobody to split with is rejected", function () {
    expectFailure(addExpense(makeGroup(3), { ...good(), splits: [] }), "at least one");
  });

  test("a participant who is not in the group is rejected", function () {
    expectFailure(
      addExpense(makeGroup(3), { ...good(), splits: [{ id: 1 }, { id: 99 }] }),
      "belong"
    );
  });

  test("the same participant twice is rejected", function () {
    expectFailure(
      addExpense(makeGroup(3), { ...good(), splits: [{ id: 1 }, { id: 1 }] }),
      "more than once"
    );
  });

  test("an unknown payer or split option is rejected", function () {
    expectFailure(addExpense(makeGroup(3), { ...good(), payerMode: "bogus" }), "Invalid payer");
    expectFailure(addExpense(makeGroup(3), { ...good(), splitMode: "bogus" }), "Invalid split");
  });

  test("payer amounts that do not match the total are rejected with 'Paid by'", function () {
    const bad = {
      ...good(),
      payerMode: MODE_EXACT,
      payers: [{ id: 1, value: 800 }, { id: 2, value: 300 }]
    };
    const result = addExpense(makeGroup(3), bad);
    expectFailure(result);
    expect(result.error).toMatch(/^Paid by:/);
  });

  test("a rejected expense gives back no group", function () {
    const result = addExpense(makeGroup(3), { ...good(), amount: 0 });
    expect(result.success).toBe(false);
    expect(result.group).toBeUndefined();
  });
});

// ---------- Balances ----------
describe("Balances (calculateBalances)", function () {
  test("Case 1: one person pays 1000 for four people", function () {
    const g = mustAdd(makeGroup(4), simpleExpense(1000, 1, [1, 2, 3, 4]));
    expect(calculateBalances(g)).toEqual({ 1: 750, 2: -250, 3: -250, 4: -250 });
  });

  test("Case 2: several expenses with different payers", function () {
    let g = makeGroup(3);
    g = mustAdd(g, simpleExpense(900, 1, [1, 2, 3]));
    g = mustAdd(g, simpleExpense(600, 2, [1, 2, 3]));
    expect(calculateBalances(g)).toEqual({ 1: 400, 2: 100, 3: -500 });
  });

  test("Case 3: only some members share the expense", function () {
    const g = mustAdd(makeGroup(4), simpleExpense(1000, 1, [1, 2]));
    expect(calculateBalances(g)).toEqual({ 1: 500, 2: -500, 3: 0, 4: 0 });
  });

  test("two people paying for one dinner (exact amounts)", function () {
    const g = mustAdd(makeGroup(3), {
      description: "Dinner",
      amount: 1200,
      payerMode: MODE_EXACT,
      payers: [{ id: 1, value: 800 }, { id: 2, value: 400 }],
      splitMode: MODE_EQUAL,
      splits: [{ id: 1 }, { id: 2 }, { id: 3 }]
    });
    expect(calculateBalances(g)).toEqual({ 1: 400, 2: 0, 3: -400 });
  });

  test("exact payers combined with a share-ratio split", function () {
    const g = mustAdd(makeGroup(3), {
      description: "Trip",
      amount: 1200,
      payerMode: MODE_EXACT,
      payers: [{ id: 1, value: 800 }, { id: 2, value: 400 }],
      splitMode: MODE_SHARES,
      splits: [{ id: 1, value: 2 }, { id: 2, value: 1 }, { id: 3, value: 1 }]
    });
    expect(calculateBalances(g)).toEqual({ 1: 200, 2: 100, 3: -300 });
  });

  test("percentage split", function () {
    const g = mustAdd(makeGroup(3), {
      description: "Taxi",
      amount: 1000,
      payerMode: MODE_SINGLE,
      payers: [{ id: 1 }],
      splitMode: MODE_PERCENT,
      splits: [{ id: 1, value: 50 }, { id: 2, value: 30 }, { id: 3, value: 20 }]
    });
    expect(calculateBalances(g)).toEqual({ 1: 500, 2: -300, 3: -200 });
  });

  test("100 rupees in three equal shares: balances add up to exactly zero", function () {
    const g = mustAdd(makeGroup(3), simpleExpense(100, 1, [1, 2, 3]));
    expect(calculateBalances(g)).toEqual({ 1: 66.66, 2: -33.33, 3: -33.33 });
    expect(sumPaise(calculateBalances(g))).toBe(0);
  });

  test("a member in no expense has a balance of 0", function () {
    expect(calculateBalances(makeGroup(3))[3]).toBe(0);
  });

  test("Case 4: deleting an expense updates the balances", function () {
    let g = makeGroup(3);
    g = mustAdd(g, simpleExpense(900, 1, [1, 2, 3]));
    g = mustAdd(g, simpleExpense(300, 2, [1, 2, 3]));
    g = deleteExpense(g, 1);
    expect(calculateBalances(g)).toEqual({ 1: -100, 2: 200, 3: -100 });
    g = deleteExpense(g, 2);
    expect(calculateBalances(g)).toEqual({ 1: 0, 2: 0, 3: 0 });
  });
});

// ---------- Editing and ids ----------
describe("Editing and ids", function () {
  test("ids go up by one and are not reused after a delete", function () {
    let g = makeGroup(3);
    g = mustAdd(g, good());
    g = mustAdd(g, good());
    g = deleteExpense(g, 1);
    g = mustAdd(g, good());
    expect(g.expenses.map(e => e.id)).toEqual([2, 3]);
  });

  test("updateExpense keeps the id and the position", function () {
    let g = makeGroup(3);
    g = mustAdd(g, good());
    g = mustAdd(g, good());

    const result = updateExpense(g, 1, { ...good(), amount: 600 });
    expect(result.success).toBe(true);
    expect(result.group.expenses).toHaveLength(2);
    expect(result.group.expenses[0].id).toBe(1);
    expect(result.group.expenses[0].amount).toBe(600);
  });

  test("updateExpense with invalid data changes nothing", function () {
    const g = mustAdd(makeGroup(3), good());
    expectFailure(updateExpense(g, 1, { ...good(), amount: -5 }), "greater than 0");
    expect(g.expenses[0].amount).toBe(1200);
  });

  test("updateExpense on an unknown id fails", function () {
    expectFailure(updateExpense(makeGroup(3), 42, good()), "not found");
  });

  test("expenseInvolves finds payers and participants", function () {
    const g = mustAdd(makeGroup(4), simpleExpense(100, 1, [1, 2]));
    const expense = g.expenses[0];
    expect(expenseInvolves(expense, 1)).toBe(true);
    expect(expenseInvolves(expense, 2)).toBe(true);
    expect(expenseInvolves(expense, 3)).toBe(false);
  });
});

// ---------- Members ----------
describe("Members", function () {
  test("commas add several members at once", function () {
    const result = addMembers(emptyGroup(), "Rahul, Priya, Amit");
    expect(result.success).toBe(true);
    expect(result.group.members.map(m => m.name)).toEqual(["Rahul", "Priya", "Amit"]);
    expect(result.group.members.map(m => m.id)).toEqual([1, 2, 3]);
  });

  test("a full name with a space stays one member", function () {
    const result = addMembers(emptyGroup(), "Rahul Sharma");
    expect(result.group.members).toHaveLength(1);
    expect(result.group.members[0].name).toBe("Rahul Sharma");
  });

  test("extra spaces are cleaned up", function () {
    const result = addMembers(emptyGroup(), "  Rahul    Sharma ,  Priya ");
    expect(result.group.members.map(m => m.name)).toEqual(["Rahul Sharma", "Priya"]);
  });

  test("a duplicate inside one entry adds nobody", function () {
    expectFailure(addMembers(emptyGroup(), "Neha, neha"), "already exists");
  });

  test("a duplicate of an existing member is rejected (any capitals)", function () {
    const g = addMembers(emptyGroup(), "Rahul").group;
    expectFailure(addMembers(g, "RAHUL"), "already exists");
  });

  test("a name longer than 30 characters is rejected", function () {
    expectFailure(addMembers(emptyGroup(), "x".repeat(31)), "too long");
  });

  test("an empty entry is rejected", function () {
    expectFailure(addMembers(emptyGroup(), " , ,"), "Name is required");
  });

  test("renaming changes only the name", function () {
    const g = addMembers(emptyGroup(), "Rahul, Priya").group;
    const result = renameMember(g, 1, "Rahul Sharma");
    expect(result.success).toBe(true);
    expect(result.group.members[0]).toEqual({ id: 1, name: "Rahul Sharma" });
  });

  test("a member can change the capitals of their own name", function () {
    const g = addMembers(emptyGroup(), "Rahul, Priya").group;
    expect(renameMember(g, 1, "RAHUL").success).toBe(true);
  });

  test("renaming to another member's name is rejected", function () {
    const g = addMembers(emptyGroup(), "Rahul, Priya").group;
    expectFailure(renameMember(g, 1, "priya"), "already exists");
  });

  test("renaming keeps expenses pointing at the same person", function () {
    const g = mustAdd(makeGroup(3), simpleExpense(900, 1, [1, 2, 3]));
    const renamed = renameMember(g, 1, "Renamed");
    expect(renamed.success).toBe(true);
    expect(calculateBalances(renamed.group)).toEqual({ 1: 600, 2: -300, 3: -300 });
    expect(getMemberName(renamed.group, 1)).toBe("Renamed");
  });

  test("a member in an expense cannot be removed", function () {
    const g = mustAdd(makeGroup(3), simpleExpense(100, 1, [1, 2]));
    expectFailure(checkRemoveMember(g, 1), "part of an expense");
  });

  test("a member in no expense can be removed", function () {
    const g = mustAdd(makeGroup(3), simpleExpense(100, 1, [1, 2]));
    const result = removeMember(g, 3);
    expect(result.success).toBe(true);
    expect(result.group.members).toHaveLength(2);
  });

  test("a group keeps at least 2 members", function () {
    expectFailure(removeMember(makeGroup(2), 1), "at least 2");
  });

  test("a new group needs a name and 2 members", function () {
    expectFailure(checkNewGroup(makeGroup(3), "   "), "name is required");
    expectFailure(checkNewGroup(makeGroup(1), "Goa"), "at least 2");
    expect(checkNewGroup(makeGroup(2), "Goa")).toEqual({ success: true });
  });
});

// ---------- Settlement ----------
describe("Settlement (calculateSettlements)", function () {
  test("one receiver, two payers", function () {
    expect(calculateSettlements({ 1: 500, 2: -300, 3: -200 })).toEqual([
      { from: "2", to: "1", amount: 300 },
      { from: "3", to: "1", amount: 200 }
    ]);
  });

  test("the sample trip needs 3 payments, biggest payer first", function () {
    const g = makeSampleGroup();
    expect(calculateBalances(g)).toEqual({ 1: 6000, 2: -1200, 3: -2800, 4: -2000 });
    expect(calculateSettlements(calculateBalances(g))).toEqual([
      { from: "3", to: "1", amount: 2800 },
      { from: "4", to: "1", amount: 2000 },
      { from: "2", to: "1", amount: 1200 }
    ]);
  });

  test("everyone at zero gives no payments", function () {
    expect(calculateSettlements({ 1: 0, 2: 0 })).toEqual([]);
  });

  test("a balance of exactly 1 paisa is not lost", function () {
    expect(calculateSettlements({ 1: 0.01, 2: -0.01 })).toEqual([
      { from: "2", to: "1", amount: 0.01 }
    ]);
  });

  test("after the payments everyone is at exactly zero (sample trip)", function () {
    const balances = calculateBalances(makeSampleGroup());
    expect(allZero(afterPayments(balances, calculateSettlements(balances)))).toBe(true);
  });

  test("after the payments everyone is at exactly zero (100 rupees in thirds)", function () {
    const g = mustAdd(makeGroup(3), simpleExpense(100, 1, [1, 2, 3]));
    const balances = calculateBalances(g);
    expect(allZero(afterPayments(balances, calculateSettlements(balances)))).toBe(true);
  });
});

// ---------- Nothing is changed in place (new in the React version) ----------
describe("Nothing is changed in place", function () {
  test("addExpense returns a new group and leaves the old one alone", function () {
    const g = deepFreeze(makeGroup(3));
    const result = addExpense(g, good());
    expect(result.success).toBe(true);
    expect(result.group).not.toBe(g);
    expect(g.expenses).toHaveLength(0);
    expect(result.group.expenses).toHaveLength(1);
  });

  test("parts that did not change are shared, not copied", function () {
    const g = deepFreeze(makeGroup(3));
    const result = addExpense(g, good());
    expect(result.group.members).toBe(g.members);
  });

  test("updateExpense leaves the old group alone", function () {
    const g = deepFreeze(mustAdd(makeGroup(3), good()));
    const result = updateExpense(g, 1, { ...good(), amount: 600 });
    expect(result.success).toBe(true);
    expect(g.expenses[0].amount).toBe(1200);
    expect(result.group.expenses[0].amount).toBe(600);
  });

  test("deleteExpense leaves the old group alone", function () {
    const g = deepFreeze(mustAdd(makeGroup(3), good()));
    const after = deleteExpense(g, 1);
    expect(g.expenses).toHaveLength(1);
    expect(after.expenses).toHaveLength(0);
  });

  test("addMembers leaves the old group alone", function () {
    const g = deepFreeze(emptyGroup());
    const result = addMembers(g, "Rahul, Priya");
    expect(g.members).toHaveLength(0);
    expect(result.group.members).toHaveLength(2);
  });

  test("renameMember leaves the old group alone", function () {
    const g = deepFreeze(addMembers(emptyGroup(), "Rahul, Priya").group);
    const result = renameMember(g, 1, "Renamed");
    expect(g.members[0].name).toBe("Rahul");
    expect(result.group.members[0].name).toBe("Renamed");
  });

  test("removeMember leaves the old group alone", function () {
    const g = deepFreeze(makeGroup(3));
    const result = removeMember(g, 3);
    expect(g.members).toHaveLength(3);
    expect(result.group.members).toHaveLength(2);
  });

  test("the calculations do not change the group either", function () {
    const g = deepFreeze(makeSampleGroup());
    const balances = calculateBalances(g);
    expect(calculateSettlements(balances).length).toBeGreaterThan(0);
  });
});

// ---------- Random checks ----------
describe("Random checks", function () {
  test("200 random groups: balances add up to zero and the settlement clears everyone", function () {
    for (let round = 0; round < 200; round++) {
      let g = makeGroup(randomInt(2, 6));
      const expenseCount = randomInt(1, 5);

      for (let i = 0; i < expenseCount; i++) {
        const amount = randomInt(1, 500000) / 100;
        const payer = randomInt(1, g.members.length);
        const people = g.members.map(m => m.id).filter(() => random() < 0.6);
        if (people.length === 0) {
          people.push(randomInt(1, g.members.length));
        }

        const expense = simpleExpense(amount, payer, people);
        if (random() < 0.5) {
          expense.splitMode = MODE_SHARES;
          expense.splits = people.map(id => ({ id: id, value: randomInt(1, 5) }));
        }
        g = mustAdd(g, expense);
      }

      const balances = calculateBalances(g);
      expect(sumPaise(balances)).toBe(0);

      const transfers = calculateSettlements(balances);
      expect(allZero(afterPayments(balances, transfers))).toBe(true);
      expect(transfers.length).toBeLessThanOrEqual(g.members.length - 1);
    }
  });
});

// ---------- Totals ----------
describe("Totals (totalExpenses)", function () {
  test("a group with no expenses totals 0", function () {
    expect(totalExpenses(makeGroup(3))).toBe(0);
  });

  test("the expenses are added up", function () {
    let g = makeGroup(3);
    g = mustAdd(g, simpleExpense(1200, 1, [1, 2, 3]));
    g = mustAdd(g, simpleExpense(800, 2, [1, 2]));
    expect(totalExpenses(g)).toBe(2000);
  });

  test("it avoids decimal errors (0.1 + 0.2 is exactly 0.3)", function () {
    let g = makeGroup(2);
    g = mustAdd(g, simpleExpense(0.1, 1, [1, 2]));
    g = mustAdd(g, simpleExpense(0.2, 1, [1, 2]));
    expect(totalExpenses(g)).toBe(0.3);
  });
});