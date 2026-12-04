// Checks an expense. On success returns { success: true, value: cleanExpense },
// on failure returns { success: false, error }. It never changes the group.
function validateExpense(group, expense) {
  // 1. Description
  if (typeof expense.description !== "string" || expense.description.trim() === "") {
    return { success: false, error: "Description is required." };
  }

  // 2. Amount
  if (typeof expense.amount !== "number" || Number.isNaN(expense.amount) || expense.amount <= 0) {
    return { success: false, error: "Amount must be a number greater than 0." };
  }

  // 3. Payer: a member id
  if (typeof expense.paidBy !== "number") {
    return { success: false, error: "Payer is required." };
  }
  const isPayerMember = group.members.some(member => member.id === expense.paidBy);
  if (!isPayerMember) {
    return { success: false, error: "Payer is not a member of this group." };
  }

  // 4. Participants: a non-empty list of member ids
  if (!Array.isArray(expense.splitBetween) || expense.splitBetween.length === 0) {
    return { success: false, error: "Expense must be split between at least one member." };
  }

  const allValidParticipants = expense.splitBetween.every(id =>
    group.members.some(member => member.id === id)
  );
  if (!allValidParticipants) {
    return { success: false, error: "All participants must be members of this group." };
  }

  if (new Set(expense.splitBetween).size !== expense.splitBetween.length) {
    return { success: false, error: "A participant is listed more than once." };
  }

  return {
    success: true,
    value: {
      description: expense.description.trim(),
      amount: expense.amount,
      paidBy: expense.paidBy,
      splitBetween: [...expense.splitBetween]
    }
  };
}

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

  target.description = check.value.description;
  target.amount = check.value.amount;
  target.paidBy = check.value.paidBy;
  target.splitBetween = check.value.splitBetween;
  return { success: true };
}

function deleteExpense(group, expenseId) {
  group.expenses = group.expenses.filter(expense => expense.id !== expenseId);
  return group;
}

// Returns { memberId: balance }. Object keys are always text, so ids come back as "1", "2", ...
function calculateBalances(group) {
  const balances = {};

  for (const member of group.members) {
    balances[member.id] = 0;
  }

  for (const expense of group.expenses) {
    balances[expense.paidBy] += expense.amount;

    const share = expense.amount / expense.splitBetween.length;

    for (const id of expense.splitBetween) {
      balances[id] -= share;
    }
  }

  for (const id in balances) {
    balances[id] = Math.round(balances[id] * 100) / 100;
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
