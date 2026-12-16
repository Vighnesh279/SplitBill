import {
  MODE_SINGLE,
  MODE_EQUAL,
  MODE_EXACT,
  MODE_PERCENT,
  MODE_SHARES,
  PAYER_MODES,
  SPLIT_MODES,
  modeHasValues,
  MAX_NAME_LENGTH,
  MIN_MEMBERS,
  MAX_AMOUNT
} from "./constants.js";

// RULE FOR THIS FILE: no function changes the group it is given.
// A function that changes something returns a NEW group.
//   - It can fail:      { success: true, group } or { success: false, error }
//   - It cannot fail:   the new group itself (deleteExpense)

// ---------- Money helpers ----------
// All calculations use whole paise (₹1 = 100 paise) so nothing is lost to decimals.

export function toPaise(rupees) {
  return Math.round(rupees * 100);
}

function rupeesText(paise) {
  return "₹" + (paise / 100).toLocaleString("en-IN");
}

// Shares out totalPaise in proportion to the weights.
// Each person gets the rounded-down amount; the leftover paise go one by one
// to the people with the biggest fractions, so the result always adds up exactly.
export function allocateByWeights(totalPaise, weights) {
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  const exact = weights.map(w => (totalPaise * w) / totalWeight);
  const result = exact.map(value => Math.floor(value));

  let leftover = totalPaise - result.reduce((sum, v) => sum + v, 0);

  const order = exact
    .map((value, index) => ({ index: index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);

  for (let i = 0; leftover > 0; i++) {
    result[order[i % order.length].index] += 1;
    leftover--;
  }

  return result;
}

// Turns entries into exact amounts in paise.
// Returns { success: true, paise: { memberId: amount } } or { success: false, error }.
export function resolveShares(total, mode, entries) {
  const totalPaise = toPaise(total);
  let amounts;

  if (mode === MODE_SINGLE) {
    amounts = [totalPaise];
  } else if (mode === MODE_EQUAL) {
    amounts = allocateByWeights(totalPaise, entries.map(() => 1));
  } else if (mode === MODE_EXACT) {
    amounts = entries.map(entry => toPaise(entry.value));
    const sum = amounts.reduce((s, v) => s + v, 0);
    if (sum !== totalPaise) {
      return {
        success: false,
        error: "The amounts add up to " + rupeesText(sum) +
          ", but the expense is " + rupeesText(totalPaise) + "."
      };
    }
  } else if (mode === MODE_PERCENT) {
    const sum = entries.reduce((s, entry) => s + entry.value, 0);
    if (Math.round(sum * 100) !== 10000) {
      return {
        success: false,
        error: "The percentages add up to " + Math.round(sum * 100) / 100 +
          "%, but they must add up to 100%."
      };
    }
    amounts = allocateByWeights(totalPaise, entries.map(entry => entry.value));
  } else if (mode === MODE_SHARES) {
    amounts = allocateByWeights(totalPaise, entries.map(entry => entry.value));
  } else {
    return { success: false, error: "Unknown option." };
  }

  const paise = {};
  entries.forEach(function (entry, index) {
    paise[entry.id] = amounts[index];
  });
  return { success: true, paise: paise };
}

// ---------- Ids ----------

// The next free id for a list of items that have an id: highest plus 1.
// (Not "length plus 1", which could reuse an id after a delete.)
export function nextId(items) {
  return items.length > 0 ? Math.max(...items.map(item => item.id)) + 1 : 1;
}

// ---------- Validation ----------

// Checks a list of { id, value? } entries. Returns an error message, or null if fine.
function checkEntries(group, entries, mode, emptyMessage) {
  if (!Array.isArray(entries) || entries.length === 0) {
    return emptyMessage;
  }

  const seen = new Set();
  for (const entry of entries) {
    if (!entry || typeof entry.id !== "number") {
      return "Invalid member.";
    }
    if (!group.members.some(member => member.id === entry.id)) {
      return "All members must belong to this group.";
    }
    if (seen.has(entry.id)) {
      return "A member is listed more than once.";
    }
    seen.add(entry.id);

    if (modeHasValues(mode)) {
      if (typeof entry.value !== "number" || !Number.isFinite(entry.value) || entry.value <= 0) {
        return "Every value must be a number greater than 0.";
      }
    }
        if (modeHasValues(mode)) {
      if (typeof entry.value !== "number" || !Number.isFinite(entry.value) || entry.value <= 0) {
        return "Every value must be a number greater than 0.";
      }
      if (entry.value > MAX_AMOUNT) {
        return "Every value must be at most " + MAX_AMOUNT.toLocaleString("en-IN") + ".";
      }
    }
  }

  if (mode === MODE_SINGLE && entries.length !== 1) {
    return "Choose exactly one payer.";
  }

  return null;
}

// Keeps only what is needed: { id } for single/equal, { id, value } for the other modes
function cleanEntries(entries, mode) {
  const hasValue = modeHasValues(mode);
  return entries.map(entry =>
    hasValue ? { id: entry.id, value: entry.value } : { id: entry.id }
  );
}

// Checks an expense. On success returns { success: true, value: cleanExpense },
// on failure returns { success: false, error }. It never changes anything.
function validateExpense(group, expense) {
  // 1. Description
  if (typeof expense.description !== "string" || expense.description.trim() === "") {
    return { success: false, error: "Description is required." };
  }

  // 2. Amount: a positive number with at most 2 decimal places
  if (typeof expense.amount !== "number" || Number.isNaN(expense.amount) || expense.amount <= 0) {
    return { success: false, error: "Amount must be a number greater than 0." };
  }
    if (expense.amount > MAX_AMOUNT) {
    return {
      success: false,
      error: "Amount cannot be more than ₹" + MAX_AMOUNT.toLocaleString("en-IN") + "."
    };
  }
  if (Math.abs(expense.amount * 100 - Math.round(expense.amount * 100)) > 0.000001) {
    return { success: false, error: "Amount can have at most 2 decimal places." };
  }

  // 3. Modes
  if (!PAYER_MODES.includes(expense.payerMode)) {
    return { success: false, error: "Invalid payer option." };
  }
  if (!SPLIT_MODES.includes(expense.splitMode)) {
    return { success: false, error: "Invalid split option." };
  }

  // 4. Entries
  const payerProblem = checkEntries(
    group, expense.payers, expense.payerMode, "Payer is required."
  );
  if (payerProblem) {
    return { success: false, error: payerProblem };
  }

  const splitProblem = checkEntries(
    group, expense.splits, expense.splitMode,
    "Expense must be split between at least one member."
  );
  if (splitProblem) {
    return { success: false, error: splitProblem };
  }

  // 5. The totals must match the expense amount
  const paid = resolveShares(expense.amount, expense.payerMode, expense.payers);
  if (!paid.success) {
    return { success: false, error: "Paid by: " + paid.error };
  }

  const owed = resolveShares(expense.amount, expense.splitMode, expense.splits);
  if (!owed.success) {
    return { success: false, error: "Split: " + owed.error };
  }

  return {
    success: true,
    value: {
      description: expense.description.trim(),
      amount: expense.amount,
      payerMode: expense.payerMode,
      payers: cleanEntries(expense.payers, expense.payerMode),
      splitMode: expense.splitMode,
      splits: cleanEntries(expense.splits, expense.splitMode)
    }
  };
}

// ---------- Expenses ----------

export function addExpense(group, expense) {
  const check = validateExpense(group, expense);
  if (!check.success) {
    return check;
  }

  const newExpense = { id: nextId(group.expenses), ...check.value };

  return {
    success: true,
    group: { ...group, expenses: [...group.expenses, newExpense] }
  };
}

// Replaces the details of an existing expense. Its id and position stay the same.
export function updateExpense(group, expenseId, expense) {
  if (!group.expenses.some(e => e.id === expenseId)) {
    return { success: false, error: "Expense not found." };
  }

  const check = validateExpense(group, expense);
  if (!check.success) {
    return check;
  }

  return {
    success: true,
    group: {
      ...group,
      expenses: group.expenses.map(e =>
        e.id === expenseId ? { id: e.id, ...check.value } : e
      )
    }
  };
}

// Returns the new group without that expense
export function deleteExpense(group, expenseId) {
  return {
    ...group,
    expenses: group.expenses.filter(expense => expense.id !== expenseId)
  };
}

// True if the member paid for, or shares in, this expense
export function expenseInvolves(expense, memberId) {
  return (
    expense.payers.some(entry => entry.id === memberId) ||
    expense.splits.some(entry => entry.id === memberId)
  );
}

// ---------- Balances and settlement ----------

// Returns { memberId: balance }. Object keys are always text, so ids come back as "1", "2", ...
export function calculateBalances(group) {
  const paise = {};

  for (const member of group.members) {
    paise[member.id] = 0;
  }

  for (const expense of group.expenses) {
    const paid = resolveShares(expense.amount, expense.payerMode, expense.payers);
    const owed = resolveShares(expense.amount, expense.splitMode, expense.splits);

    if (!paid.success || !owed.success) {
      console.warn("Skipped an expense that does not add up:", expense);
      continue;
    }

    for (const id in paid.paise) {
      paise[id] += paid.paise[id];
    }
    for (const id in owed.paise) {
      paise[id] -= owed.paise[id];
    }
  }

  const balances = {};
  for (const id in paise) {
    balances[id] = paise[id] / 100;
  }
  return balances;
}

// Turns an id (number or text) into the member's name
export function getMemberName(group, id) {
  const member = group.members.find(m => m.id === Number(id));
  return member ? member.name : "Unknown";
}

// Turns balances ({ memberId: rupees }) into a short list of payments.
// Works in whole paise, so nobody is ever left owing a fraction of a paisa.
export function calculateSettlements(balances) {
  const payers = [];      // people who owe (stored as positive paise)
  const receivers = [];   // people who are owed
  const transfers = [];   // the result

  for (const id in balances) {
    const paise = toPaise(balances[id]);

    if (paise < 0) {
      payers.push({ id: id, paise: -paise });
    } else if (paise > 0) {
      receivers.push({ id: id, paise: paise });
    }
  }

  payers.sort((a, b) => b.paise - a.paise);
  receivers.sort((a, b) => b.paise - a.paise);

  let p = 0;  // position in payers
  let r = 0;  // position in receivers

  while (p < payers.length && r < receivers.length) {
    const amount = Math.min(payers[p].paise, receivers[r].paise);

    transfers.push({
      from: payers[p].id,
      to: receivers[r].id,
      amount: amount / 100
    });

    payers[p].paise -= amount;
    receivers[r].paise -= amount;

    if (payers[p].paise === 0) p++;
    if (receivers[r].paise === 0) r++;
  }

  return transfers;
}

// ---------- Members ----------

// "  Rahul   Sharma " -> "Rahul Sharma"
function cleanName(text) {
  return text.trim().replace(/\s+/g, " ");
}

// "Rahul, Priya" -> ["Rahul", "Priya"]. Spaces inside a name are kept.
function parseNames(text) {
  return text
    .split(/[,\n]/)
    .map(cleanName)
    .filter(name => name !== "");
}

// Checks one cleaned name. takenNames must be in lowercase.
// Returns an error message, or null if the name is fine.
function checkName(name, takenNames) {
  if (name === "") {
    return "Name is required.";
  }
  if (name.length > MAX_NAME_LENGTH) {
    return '"' + name + '" is too long (maximum ' + MAX_NAME_LENGTH + " characters).";
  }
  if (takenNames.includes(name.toLowerCase())) {
    return name + " already exists.";
  }
  return null;
}

// Adds every name in the text, or none if any of them is invalid
export function addMembers(group, text) {
  const names = parseNames(text);

  if (names.length === 0) {
    return { success: false, error: "Name is required." };
  }

  const taken = group.members.map(member => member.name.toLowerCase());

  for (const name of names) {
    const problem = checkName(name, taken);
    if (problem) {
      return { success: false, error: problem };
    }
    taken.push(name.toLowerCase()); // also catches "Rahul, rahul" in one entry
  }

  const firstId = nextId(group.members);
  const added = names.map((name, index) => ({ id: firstId + index, name: name }));

  return {
    success: true,
    group: { ...group, members: [...group.members, ...added] }
  };
}

// Renames a member. The member's own current name does not count as a duplicate.
export function renameMember(group, memberId, newText) {
  if (!group.members.some(m => m.id === memberId)) {
    return { success: false, error: "Member not found." };
  }

  const newName = cleanName(newText);
  const taken = group.members
    .filter(m => m.id !== memberId)
    .map(m => m.name.toLowerCase());

  const problem = checkName(newName, taken);
  if (problem) {
    return { success: false, error: problem };
  }

  return {
    success: true,
    group: {
      ...group,
      members: group.members.map(m =>
        m.id === memberId ? { ...m, name: newName } : m
      )
    }
  };
}

// Can this member be removed? It changes nothing, so the screen can ask "are you sure?" in between.
export function checkRemoveMember(group, memberId) {
  const member = group.members.find(m => m.id === memberId);
  if (!member) {
    return { success: false, error: "Member not found." };
  }
  if (group.members.length <= MIN_MEMBERS) {
    return { success: false, error: "A group needs at least " + MIN_MEMBERS + " members." };
  }
  if (group.expenses.some(expense => expenseInvolves(expense, memberId))) {
    return {
      success: false,
      error: member.name + " is part of an expense. Delete those expenses first."
    };
  }
  return { success: true };
}

export function removeMember(group, memberId) {
  const check = checkRemoveMember(group, memberId);
  if (!check.success) {
    return check;
  }

  return {
    success: true,
    group: { ...group, members: group.members.filter(m => m.id !== memberId) }
  };
}

// Can this draft group be created? (nameText is what the user typed)
export function checkNewGroup(group, nameText) {
  if (nameText.trim() === "") {
    return { success: false, error: "Group name is required." };
  }
  if (group.members.length < MIN_MEMBERS) {
    return { success: false, error: "Add at least " + MIN_MEMBERS + " members." };
  }
  return { success: true };
}

// ---------- Totals ----------

// The sum of all expenses, in rupees, added up in whole paise
export function totalExpenses(group) {
  const paise = group.expenses.reduce((sum, expense) => sum + toPaise(expense.amount), 0);
  return paise / 100;
}