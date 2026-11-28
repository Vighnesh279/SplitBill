// 1. Add an expense to the passed-in group
function addExpense(group, expense) {
  group.expenses.push(expense);
  return group;
}

// 2. Remove the expense matching expenseId using .filter()
function deleteExpense(group, expenseId) {
  group.expenses = group.expenses.filter(expense => expense.id !== expenseId);
  return group;
}