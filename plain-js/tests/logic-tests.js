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

// Adds an expense, and throws if the logic refuses it
function mustAdd(group, expense) {
  const result = addExpense(group, expense);
  if (!result.success) {
    throw new Error("Could not add the expense: " + result.error);
  }
}

// Sample trip: A paid 8000 for all four, B paid 1600 for B and C
function makeSampleGroup() {
  const g = makeGroup(4);
  mustAdd(g, simpleExpense(8000, 1, [1, 2, 3, 4]));
  mustAdd(g, simpleExpense(1600, 2, [2, 3]));
  return g;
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
describe("Money helpers");

test("toPaise converts rupees to whole paise", function () {
  assertEqual(toPaise(1200), 120000);
  assertEqual(toPaise(19.99), 1999);
  assertEqual(toPaise(0.1 + 0.2), 30);
});

test("allocateByWeights hands the leftover paisa to the first person", function () {
  assertEqual(allocateByWeights(100000, [1, 1, 1]), [33334, 33333, 33333]);
});

test("allocateByWeights follows the weights", function () {
  assertEqual(allocateByWeights(1000, [2, 1, 1]), [500, 250, 250]);
});

test("allocateByWeights always adds up to the total", function () {
  const totals = [1, 7, 99, 10001, 123457];
  const weightSets = [[1, 1, 1], [1, 2, 3], [5, 5], [1, 1, 1, 1, 1, 1, 1]];
  for (const total of totals) {
    for (const weights of weightSets) {
      const sum = allocateByWeights(total, weights).reduce((s, v) => s + v, 0);
      assertEqual(sum, total);
    }
  }
});

// ---------- resolveShares ----------
describe("Sharing money (resolveShares)");

test("single payer pays everything", function () {
  assertEqual(resolveShares(500, MODE_SINGLE, [{ id: 1 }]).paise, { 1: 50000 });
});

test("equal split of 1000 between 3 adds up exactly", function () {
  const r = resolveShares(1000, MODE_EQUAL, [{ id: 1 }, { id: 2 }, { id: 3 }]);
  assertEqual(r.paise, { 1: 33334, 2: 33333, 3: 33333 });
});

test("exact amounts that match the total are accepted", function () {
  const r = resolveShares(1000, MODE_EXACT, [{ id: 1, value: 700 }, { id: 2, value: 300 }]);
  assertEqual(r.paise, { 1: 70000, 2: 30000 });
});

test("exact amounts that do not match the total are rejected", function () {
  const r = resolveShares(1000, MODE_EXACT, [{ id: 1, value: 700 }, { id: 2, value: 200 }]);
  assertFails(r, "900");
});

test("percentages that total 100 are accepted", function () {
  const r = resolveShares(1000, MODE_PERCENT, [
    { id: 1, value: 50 }, { id: 2, value: 30 }, { id: 3, value: 20 }
  ]);
  assertEqual(r.paise, { 1: 50000, 2: 30000, 3: 20000 });
});

test("percentages that do not total 100 are rejected", function () {
  const r = resolveShares(1000, MODE_PERCENT, [{ id: 1, value: 50 }, { id: 2, value: 30 }]);
  assertFails(r, "80%");
});

test("share ratio 2:1:1 splits 1000 as 500, 250, 250", function () {
  const r = resolveShares(1000, MODE_SHARES, [
    { id: 1, value: 2 }, { id: 2, value: 1 }, { id: 3, value: 1 }
  ]);
  assertEqual(r.paise, { 1: 50000, 2: 25000, 3: 25000 });
});

test("an unknown mode is rejected", function () {
  assertFails(resolveShares(100, "bogus", [{ id: 1 }]), "Unknown");
});

// ---------- Validation ----------
describe("Validation (addExpense)");

const good = () => simpleExpense(1200, 1, [1, 2, 3]);

test("a valid expense is added", function () {
  const g = makeGroup(3);
  assertEqual(addExpense(g, good()), { success: true });
  assertEqual(g.expenses.length, 1);
});

test("empty description is rejected", function () {
  assertFails(addExpense(makeGroup(3), { ...good(), description: "   " }), "Description");
});

test("amount 0 is rejected", function () {
  assertFails(addExpense(makeGroup(3), { ...good(), amount: 0 }), "greater than 0");
});

test("negative amount is rejected", function () {
  assertFails(addExpense(makeGroup(3), { ...good(), amount: -50 }), "greater than 0");
});

test("amount that is not a number is rejected", function () {
  assertFails(addExpense(makeGroup(3), { ...good(), amount: NaN }), "greater than 0");
  assertFails(addExpense(makeGroup(3), { ...good(), amount: "100" }), "greater than 0");
});

test("more than 2 decimal places is rejected", function () {
  assertFails(addExpense(makeGroup(3), { ...good(), amount: 10.005 }), "2 decimal");
});

test("no payer is rejected", function () {
  assertFails(addExpense(makeGroup(3), { ...good(), payers: [] }), "Payer is required");
});

test("a payer who is not in the group is rejected", function () {
  assertFails(addExpense(makeGroup(3), { ...good(), payers: [{ id: 99 }] }), "belong");
});

test("nobody to split with is rejected", function () {
  assertFails(addExpense(makeGroup(3), { ...good(), splits: [] }), "at least one");
});

test("a participant who is not in the group is rejected", function () {
  assertFails(addExpense(makeGroup(3), { ...good(), splits: [{ id: 1 }, { id: 99 }] }), "belong");
});

test("the same participant twice is rejected", function () {
  assertFails(addExpense(makeGroup(3), { ...good(), splits: [{ id: 1 }, { id: 1 }] }), "more than once");
});

test("an unknown payer or split option is rejected", function () {
  assertFails(addExpense(makeGroup(3), { ...good(), payerMode: "bogus" }), "Invalid payer");
  assertFails(addExpense(makeGroup(3), { ...good(), splitMode: "bogus" }), "Invalid split");
});

test("payer amounts that do not match the total are rejected with 'Paid by'", function () {
  const bad = {
    ...good(),
    payerMode: MODE_EXACT,
    payers: [{ id: 1, value: 800 }, { id: 2, value: 300 }]
  };
  const result = addExpense(makeGroup(3), bad);
  assertFails(result);
  assertTrue(result.error.startsWith("Paid by:"), "Error should start with 'Paid by:' but was: " + result.error);
});

test("a rejected expense changes nothing", function () {
  const g = makeGroup(3);
  addExpense(g, { ...good(), amount: 0 });
  assertEqual(g.expenses.length, 0);
});

// ---------- Balances ----------
describe("Balances (calculateBalances)");

test("Case 1: one person pays 1000 for four people", function () {
  const g = makeGroup(4);
  mustAdd(g, simpleExpense(1000, 1, [1, 2, 3, 4]));
  assertEqual(calculateBalances(g), { 1: 750, 2: -250, 3: -250, 4: -250 });
});

test("Case 2: several expenses with different payers", function () {
  const g = makeGroup(3);
  mustAdd(g, simpleExpense(900, 1, [1, 2, 3]));
  mustAdd(g, simpleExpense(600, 2, [1, 2, 3]));
  assertEqual(calculateBalances(g), { 1: 400, 2: 100, 3: -500 });
});

test("Case 3: only some members share the expense", function () {
  const g = makeGroup(4);
  mustAdd(g, simpleExpense(1000, 1, [1, 2]));
  assertEqual(calculateBalances(g), { 1: 500, 2: -500, 3: 0, 4: 0 });
});

test("two people paying for one dinner (exact amounts)", function () {
  const g = makeGroup(3);
  mustAdd(g, {
    description: "Dinner", amount: 1200,
    payerMode: MODE_EXACT, payers: [{ id: 1, value: 800 }, { id: 2, value: 400 }],
    splitMode: MODE_EQUAL, splits: [{ id: 1 }, { id: 2 }, { id: 3 }]
  });
  assertEqual(calculateBalances(g), { 1: 400, 2: 0, 3: -400 });
});

test("exact payers combined with a share-ratio split", function () {
  const g = makeGroup(3);
  mustAdd(g, {
    description: "Trip", amount: 1200,
    payerMode: MODE_EXACT, payers: [{ id: 1, value: 800 }, { id: 2, value: 400 }],
    splitMode: MODE_SHARES, splits: [{ id: 1, value: 2 }, { id: 2, value: 1 }, { id: 3, value: 1 }]
  });
  assertEqual(calculateBalances(g), { 1: 200, 2: 100, 3: -300 });
});

test("percentage split", function () {
  const g = makeGroup(3);
  mustAdd(g, {
    description: "Taxi", amount: 1000,
    payerMode: MODE_SINGLE, payers: [{ id: 1 }],
    splitMode: MODE_PERCENT, splits: [{ id: 1, value: 50 }, { id: 2, value: 30 }, { id: 3, value: 20 }]
  });
  assertEqual(calculateBalances(g), { 1: 500, 2: -300, 3: -200 });
});

test("100 rupees in three equal shares: balances add up to exactly zero", function () {
  const g = makeGroup(3);
  mustAdd(g, simpleExpense(100, 1, [1, 2, 3]));
  assertEqual(calculateBalances(g), { 1: 66.66, 2: -33.33, 3: -33.33 });
  assertEqual(sumPaise(calculateBalances(g)), 0);
});

test("a member in no expense has a balance of 0", function () {
  assertEqual(calculateBalances(makeGroup(3))[3], 0);
});

test("Case 4: deleting an expense updates the balances", function () {
  const g = makeGroup(3);
  mustAdd(g, simpleExpense(900, 1, [1, 2, 3]));
  mustAdd(g, simpleExpense(300, 2, [1, 2, 3]));
  deleteExpense(g, 1);
  assertEqual(calculateBalances(g), { 1: -100, 2: 200, 3: -100 });
  deleteExpense(g, 2);
  assertEqual(calculateBalances(g), { 1: 0, 2: 0, 3: 0 });
});

// ---------- Editing ----------
describe("Editing and ids");

test("ids go up by one and are not reused after a delete", function () {
  const g = makeGroup(3);
  mustAdd(g, good());
  mustAdd(g, good());
  deleteExpense(g, 1);
  mustAdd(g, good());
  assertEqual(g.expenses.map(e => e.id), [2, 3]);
});

test("updateExpense keeps the id and the position", function () {
  const g = makeGroup(3);
  mustAdd(g, good());
  mustAdd(g, good());
  const result = updateExpense(g, 1, { ...good(), amount: 600 });
  assertEqual(result, { success: true });
  assertEqual(g.expenses.length, 2);
  assertEqual(g.expenses[0].id, 1);
  assertEqual(g.expenses[0].amount, 600);
});

test("updateExpense with invalid data changes nothing", function () {
  const g = makeGroup(3);
  mustAdd(g, good());
  assertFails(updateExpense(g, 1, { ...good(), amount: -5 }), "greater than 0");
  assertEqual(g.expenses[0].amount, 1200);
});

test("updateExpense on an unknown id fails", function () {
  assertFails(updateExpense(makeGroup(3), 42, good()), "not found");
});

test("expenseInvolves finds payers and participants", function () {
  const g = makeGroup(4);
  mustAdd(g, simpleExpense(100, 1, [1, 2]));
  const expense = g.expenses[0];
  assertTrue(expenseInvolves(expense, 1));
  assertTrue(expenseInvolves(expense, 2));
  assertTrue(!expenseInvolves(expense, 3));
});

// ---------- Members ----------
describe("Members");

const emptyGroup = () => ({ id: 1, name: "T", members: [], expenses: [] });

test("commas add several members at once", function () {
  const g = emptyGroup();
  assertEqual(addMembers(g, "Rahul, Priya, Amit"), { success: true });
  assertEqual(g.members.map(m => m.name), ["Rahul", "Priya", "Amit"]);
  assertEqual(g.members.map(m => m.id), [1, 2, 3]);
});

test("a full name with a space stays one member", function () {
  const g = emptyGroup();
  addMembers(g, "Rahul Sharma");
  assertEqual(g.members.length, 1);
  assertEqual(g.members[0].name, "Rahul Sharma");
});

test("extra spaces are cleaned up", function () {
  const g = emptyGroup();
  addMembers(g, "  Rahul    Sharma ,  Priya ");
  assertEqual(g.members.map(m => m.name), ["Rahul Sharma", "Priya"]);
});

test("a duplicate inside one entry adds nobody", function () {
  const g = emptyGroup();
  assertFails(addMembers(g, "Neha, neha"), "already exists");
  assertEqual(g.members.length, 0);
});

test("a duplicate of an existing member is rejected (any capitals)", function () {
  const g = emptyGroup();
  addMembers(g, "Rahul");
  assertFails(addMembers(g, "RAHUL"), "already exists");
  assertEqual(g.members.length, 1);
});

test("a name longer than 30 characters is rejected", function () {
  assertFails(addMembers(emptyGroup(), "x".repeat(31)), "too long");
});

test("an empty entry is rejected", function () {
  assertFails(addMembers(emptyGroup(), " , ,"), "Name is required");
});

test("renaming changes only the name", function () {
  const g = emptyGroup();
  addMembers(g, "Rahul, Priya");
  assertEqual(renameMember(g, 1, "Rahul Sharma"), { success: true });
  assertEqual(g.members[0], { id: 1, name: "Rahul Sharma" });
});

test("a member can change the capitals of their own name", function () {
  const g = emptyGroup();
  addMembers(g, "Rahul, Priya");
  assertEqual(renameMember(g, 1, "RAHUL"), { success: true });
});

test("renaming to another member's name is rejected", function () {
  const g = emptyGroup();
  addMembers(g, "Rahul, Priya");
  assertFails(renameMember(g, 1, "priya"), "already exists");
});

test("renaming keeps expenses pointing at the same person", function () {
  const g = makeGroup(3);
  mustAdd(g, simpleExpense(900, 1, [1, 2, 3]));
  renameMember(g, 1, "Renamed");
  assertEqual(calculateBalances(g), { 1: 600, 2: -300, 3: -300 });
  assertEqual(getMemberName(g, 1), "Renamed");
});

test("a member in an expense cannot be removed", function () {
  const g = makeGroup(3);
  mustAdd(g, simpleExpense(100, 1, [1, 2]));
  assertFails(checkRemoveMember(g, 1), "part of an expense");
});

test("a member in no expense can be removed", function () {
  const g = makeGroup(3);
  mustAdd(g, simpleExpense(100, 1, [1, 2]));
  assertEqual(removeMember(g, 3), { success: true });
  assertEqual(g.members.length, 2);
});

test("a group keeps at least 2 members", function () {
  assertFails(removeMember(makeGroup(2), 1), "at least 2");
});

test("a new group needs a name and 2 members", function () {
  assertFails(checkNewGroup(makeGroup(3), "   "), "name is required");
  assertFails(checkNewGroup(makeGroup(1), "Goa"), "at least 2");
  assertEqual(checkNewGroup(makeGroup(2), "Goa"), { success: true });
});

// ---------- Settlement ----------
describe("Settlement (calculateSettlements)");

test("one receiver, two payers", function () {
  assertEqual(calculateSettlements({ 1: 500, 2: -300, 3: -200 }), [
    { from: "2", to: "1", amount: 300 },
    { from: "3", to: "1", amount: 200 }
  ]);
});

test("the sample trip needs 3 payments, biggest payer first", function () {
  const g = makeSampleGroup();
  assertEqual(calculateBalances(g), { 1: 6000, 2: -1200, 3: -2800, 4: -2000 });
  assertEqual(calculateSettlements(calculateBalances(g)), [
    { from: "3", to: "1", amount: 2800 },
    { from: "4", to: "1", amount: 2000 },
    { from: "2", to: "1", amount: 1200 }
  ]);
});

test("everyone at zero gives no payments", function () {
  assertEqual(calculateSettlements({ 1: 0, 2: 0 }), []);
});

test("a balance of exactly 1 paisa is not lost", function () {
  assertEqual(calculateSettlements({ 1: 0.01, 2: -0.01 }), [
    { from: "2", to: "1", amount: 0.01 }
  ]);
});

test("after the payments everyone is at exactly zero (sample trip)", function () {
  const balances = calculateBalances(makeSampleGroup());
  assertTrue(allZero(afterPayments(balances, calculateSettlements(balances))));
});

test("after the payments everyone is at exactly zero (100 rupees in thirds)", function () {
  const g = makeGroup(3);
  mustAdd(g, simpleExpense(100, 1, [1, 2, 3]));
  const balances = calculateBalances(g);
  assertTrue(allZero(afterPayments(balances, calculateSettlements(balances))));
});

// ---------- Random checks ----------
describe("Random checks");

test("200 random groups: balances add up to zero and the settlement clears everyone", function () {
  for (let round = 0; round < 200; round++) {
    const g = makeGroup(randomInt(2, 6));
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
      mustAdd(g, expense);
    }

    const balances = calculateBalances(g);
    assertEqual(sumPaise(balances), 0);

    const transfers = calculateSettlements(balances);
    assertTrue(
      allZero(afterPayments(balances, transfers)),
      "Round " + round + ": someone is not settled"
    );
    assertTrue(
      transfers.length <= g.members.length - 1,
      "Round " + round + ": more payments than needed"
    );
  }
});

renderResults();