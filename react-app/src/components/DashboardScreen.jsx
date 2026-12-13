import { useState } from "react";
import { deleteExpense, totalExpenses } from "../logic/logic.js";
import { formatMoney } from "../format.js";
import MembersPanel from "./MembersPanel.jsx";
import ExpenseForm from "./ExpenseForm.jsx";
import ExpenseList from "./ExpenseList.jsx";
import { Link } from "react-router";
import { GROUPS_PATH, settlementPath } from "../paths.js";

function DashboardScreen({ group, onChange }) {
  // Shared by the form, the list and the members panel, so it lives here
  const [editingId, setEditingId] = useState(null);
  const [formKey, setFormKey] = useState(0);

  const editing = group.expenses.find(expense => expense.id === editingId) || null;

  function handleSaved(newGroup) {
    onChange(newGroup);
    if (editing) {
      setEditingId(null);
    } else {
      setFormKey(key => key + 1); // a new key gives an empty form
    }
  }

  function handleDelete(expenseId) {
    onChange(deleteExpense(group, expenseId));
    if (expenseId === editingId) {
      setEditingId(null);
    }
  }

  return (
    <>
      <section>
        <h2>{group.name}</h2>

        <MembersPanel group={group} locked={editing !== null} onChange={onChange} />

        <p>
          Total expenses: <strong id="totalAmount">{formatMoney(totalExpenses(group))}</strong>
        </p>

        <div className="row buttons">
          <Link className="button" to={settlementPath(group.id)}>
            View Settlement
          </Link>
          <Link className="button secondary" to={GROUPS_PATH}>
            My Groups
          </Link>
        </div>
      </section>

      <ExpenseForm
        key={editing ? "edit-" + editing.id : "new-" + formKey}
        group={group}
        editing={editing}
        onSaved={handleSaved}
        onCancel={() => setEditingId(null)}
      />

      <ExpenseList
        group={group}
        editingId={editingId}
        onEdit={setEditingId}
        onDelete={handleDelete}
      />
    </>
  );
}

export default DashboardScreen;