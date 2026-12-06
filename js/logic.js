// ---------- Money helpers ----------
// All calculations use whole paise (₹1 = 100 paise) so nothing is lost to decimals.

const PAYER_MODES = ["single", "exact", "percent", "shares"];
const SPLIT_MODES = ["equal", "exact", "percent", "shares"];

function toPaise(rupees) {
  return Math.round(rupees * 100);
}

function rupeesText(paise) {
  return "₹" + (paise / 100).toLocaleString("en-IN");
}

// Shares out totalPaise in proportion to the weights.
// Each person gets the rounded-down amount; the leftover paise go one by one
// to the people with the biggest fractions, so the result always adds up exactly.
function allocateByWeights(totalPaise, weights) {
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
function resolveShares(total, mode, entries) {
  const totalPaise = toPaise(total);
  let amounts;

  if (mode === "single") {
    amounts = [totalPaise];
  } else if (mode === "equal") {
    amounts = allocateByWeights(totalPaise, entries.map(() => 1));
  } else if (mode === "exact") {
    amounts = entries.map(entry => toPaise(entry.value));
    const sum = amounts.reduce((s, v) => s + v, 0);
    if (sum !== totalPaise) {
      return {
        success: false,
        error: "The amounts add up to " + rupeesText(sum) +
          ", but the expense is " + rupeesText(totalPaise) + "."
      };
    }
  } else if (mode === "percent") {
    const sum = entries.reduce((s, entry) => s + entry.value, 0);
    if (Math.round(sum * 100) !== 10000) {
      return {
        success: false,
        error: "The percentages add up to " + Math.round(sum * 100) / 100 +
          "%, but they must add up to 100%."
      };
    }
    amounts = allocateByWeights(totalPaise, entries.map(entry => entry.value));
  } else if (mode === "shares") {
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

    if (mode !== "single" && mode !== "equal") {
      if (typeof entry.value !== "number" || !Number.isFinite(entry.value) || entry.value <= 0) {
        return "Every value must be a number greater than 0.";
      }
    }
  }

  if (mode === "single" && entries.length !== 1) {
    return "Choose exactly one payer.";
  }

  return null;
}

// Keeps only what is needed: { id } for single/equal, { id, value } for the other modes
function cleanEntries(entries, mode) {
  const hasValue = mode !== "single" && mode !== "equal";
  return entries.map(entry =>
    hasValue ? { id: entry.id, value: entry.value } : { id: entry.id }
  );
}

// Checks an expense. On success returns { success: true, value: cleanExpense },
// on failure returns { success: false, error }. It never changes the group.
function validateExpense(group, expense) {
  // 1. Description
  if (typeof expense.description !== "string" || expense.description.trim() === "") {
    return { success: false, error: "Description is required." };
  }

  // 2. Amount: a positive number with at most 2 decimal places
  if (typeof expense.amount !== "number" || Number.isNaN(expense.amount) || expense.amount <= 0) {
    return { success: false, error: "Amount must be a number greater than 0." };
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

function addExpense(group, expense) {
  const check = validateExpense(group, expense);
  if (!check.success) {
    return check;
  }

  // Unique id: highest existing id + 1
  const newId = group.expenses.length > 0
    ? Math.max(...group.expenses.map(e => e.id)) + 1
    : 1;

  group.expenses.push({ id: newId, ...check.value });
  return { success: true };
}

// Replaces the details of an existing expense. Its id and position stay the same.
function updateExpense(group, expenseId, expense) {
  const target = group.expenses.find(e => e.id === expenseId);
  if (!target) {
    return { success: false, error: "Expense not found." };
  }

  const check = validateExpense(group, expense);
  if (!check.success) {
    return check;
  }

  Object.assign(target, check.value);
  return { success: true };
}

function deleteExpense(group, expenseId) {
  group.expenses = group.expenses.filter(expense => expense.id !== expenseId);
  return group;
}

// True if the member paid for, or shares in, this expense
function expenseInvolves(expense, memberId) {
  return (
    expense.payers.some(entry => entry.id === memberId) ||
    expense.splits.some(entry => entry.id === memberId)
  );
}

// ---------- Balances and settlement ----------

// Returns { memberId: balance }. Object keys are always text, so ids come back as "1", "2", ...
function calculateBalances(group) {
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
function getMemberName(group, id) {
  const member = group.members.find(m => m.id === Number(id));
  return member ? member.name : "Unknown";
}

function calculateSettlements(balances) {
  const payers = [];      // people who owe (we'll store them as positive amounts)
  const receivers = [];   // people who are owed
  const transfers = [];   // the result

  for (const name in balances) {
    if (balances[name] < -0.01) {
      payers.push({ name: name, amount: -balances[name] });
    } else if (balances[name] > 0.01) {
      receivers.push({ name: name, amount: balances[name] });
    }
  }

  payers.sort((a, b) => b.amount - a.amount);
  receivers.sort((a, b) => b.amount - a.amount);

  let p = 0;  // position in payers
  let r = 0;  // position in receivers

  while (p < payers.length && r < receivers.length) {
    const amount = Math.min(payers[p].amount, receivers[r].amount);

    transfers.push({
      from: payers[p].name,
      to: receivers[r].name,
      amount: Math.round(amount * 100) / 100
    });

    payers[p].amount -= amount;
    receivers[r].amount -= amount;

    if (payers[p].amount < 0.01) p++;
    if (receivers[r].amount < 0.01) r++;
  }

  return transfers;
}

// ---------- Members ----------

const MAX_NAME_LENGTH = 30;
const MIN_MEMBERS = 2;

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

function nextMemberId(group) {
  return group.members.length > 0
    ? Math.max(...group.members.map(m => m.id)) + 1
    : 1;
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
function addMembers(group, text) {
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

  let nextId = nextMemberId(group);
  for (const name of names) {
    group.members.push({ id: nextId, name: name });
    nextId++;
  }

  return { success: true };
}

// Renames a member. The member's own current name does not count as a duplicate.
function renameMember(group, memberId, newText) {
  const member = group.members.find(m => m.id === memberId);
  if (!member) {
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

  member.name = newName;
  return { success: true };
}

// Can this member be removed? It changes nothing, so the UI can ask "are you sure?" in between.
function checkRemoveMember(group, memberId) {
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

function removeMember(group, memberId) {
  const check = checkRemoveMember(group, memberId);
  if (!check.success) {
    return check;
  }

  group.members = group.members.filter(m => m.id !== memberId);
  return { success: true };
}

// Can this draft group be created? (nameText is what the user typed)
function checkNewGroup(group, nameText) {
  if (nameText.trim() === "") {
    return { success: false, error: "Group name is required." };
  }
  if (group.members.length < MIN_MEMBERS) {
    return { success: false, error: "Add at least " + MIN_MEMBERS + " members." };
  }
  return { success: true };
}