import { describeEntries, formatMoney } from "../format.js";

function ExpenseList({ group, editingId, onEdit, onDelete }) {
  return (
    <section>
      <h2>Expenses</h2>

      <ul id="expenseList">
        {group.expenses.map(expense => (
          <li
            key={expense.id}
            className={expense.id === editingId ? "editing" : undefined}
          >
            {expense.description} — {formatMoney(expense.amount)} (paid by{" "}
            {describeEntries(group, expense.payers, expense.payerMode)}, split between{" "}
            {describeEntries(group, expense.splits, expense.splitMode)}){" "}
            <button className="edit" onClick={() => onEdit(expense.id)}>
              Edit
            </button>
            <button onClick={() => onDelete(expense.id)}>Delete</button>
          </li>
        ))}
      </ul>

      {group.expenses.length === 0 && <p id="emptyExpenses">No expenses yet.</p>}
    </section>
  );
}

export default ExpenseList;