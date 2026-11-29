function addExpense(group, expense) {
  // 1. Check description is a non-empty string
  if (typeof expense.description !== "string" || expense.description.trim() === "") {
    return { success: false, error: "Description is required." };
  }

  // 2. Check amount is a real number greater than 0
  if (typeof expense.amount !== "number" || Number.isNaN(expense.amount) || expense.amount <= 0) {
    return { success: false, error: "Amount must be a number greater than 0." };
  }

  // 3. Check paidBy is a non-empty string
  if (typeof expense.paidBy !== "string" || expense.paidBy.trim() === "") {
    return { success: false, error: "Payer (paidBy) is required." };
  }

  const trimmedPayer = expense.paidBy.trim();

  // 4. Check splitBetween is a non-empty array
  if (!Array.isArray(expense.splitBetween) || expense.splitBetween.length === 0) {
    return { success: false, error: "Expense must be split between at least one member." };
  }

  // 5. Check paidBy is an actual member of the group
  const isPayerMember = group.members.some(member => member.name === trimmedPayer);
  if (!isPayerMember) {
    return { success: false, error: `${trimmedPayer} is not a member of this group.` };
  }

  // 6. Check every participant in splitBetween is an actual member of the group
  const allValidParticipants = expense.splitBetween.every(name =>
    typeof name === "string" && group.members.some(member => member.name === name.trim())
  );
  if (!allValidParticipants) {
    return { success: false, error: "All participants must be members of this group." };
  }

  // Generate unique ID internally (highest existing id + 1)
  const newId = group.expenses.length > 0
    ? Math.max(...group.expenses.map(e => e.id)) + 1
    : 1;

  const newExpense = {
    id: newId,
    description: expense.description.trim(),
    amount: expense.amount,
    paidBy: trimmedPayer,
    splitBetween: expense.splitBetween.map(name => name.trim())
  };

  group.expenses.push(newExpense);
  return { success: true };
}

function deleteExpense(group, expenseId) {
  group.expenses = group.expenses.filter(expense => expense.id !== expenseId);
  return group;
}

function calculateBalances(group) {
  const balances = {};

  for (const member of group.members) {
    balances[member.name] = 0;
  }

  for (const expense of group.expenses) {
    balances[expense.paidBy] += expense.amount;

    const share = expense.amount / expense.splitBetween.length;

    for (const person of expense.splitBetween) {
      balances[person] -= share;
    }
  }

  for (const name in balances) {
    balances[name] = Math.round(balances[name] * 100) / 100;
  }

  return balances;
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
