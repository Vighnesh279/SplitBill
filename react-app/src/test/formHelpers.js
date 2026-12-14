import { screen } from "@testing-library/react";

// Types into the basic fields of the expense form. Leave a field out to skip it.
export async function fillExpense(user, { description, amount, payer } = {}) {
  if (description !== undefined) {
    await user.type(screen.getByLabelText("Description"), description);
  }
  if (amount !== undefined) {
    await user.type(screen.getByLabelText("Amount (₹)"), amount);
  }
  if (payer !== undefined) {
    await user.selectOptions(screen.getByLabelText("Who paid"), payer);
  }
}

export function addExpenseButton() {
  return screen.getByRole("button", { name: "Add Expense" });
}

// The list item of an expense, found by part of its text
export function expenseRow(pattern) {
  return screen.getByText(pattern).closest("li");
}