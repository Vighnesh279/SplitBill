import { useState } from "react";
import { addExpense, updateExpense } from "../logic/logic.js";
import { MODE_SINGLE, MODE_EQUAL } from "../logic/constants.js";

// The starting values of the form: empty, or copied from the expense being edited
function startingFields(group, editing) {
  if (!editing) {
    return { description: "", amount: "", payer: "", unticked: [] };
  }

  return {
    description: editing.description,
    amount: String(editing.amount),
    payer: String(editing.payers[0].id),
    unticked: group.members
      .filter(member => !editing.splits.some(entry => entry.id === member.id))
      .map(member => member.id)
  };
}

// The "key" given to this component decides when it starts again with fresh values
function ExpenseForm({ group, editing, onSaved, onCancel }) {
  const [form, setForm] = useState(() => startingFields(group, editing));
  const [error, setError] = useState("");

  // Worked out on every draw, never stored:
  // everyone is ticked unless they were unticked, so a new member starts ticked
  const ticked = group.members.filter(member => !form.unticked.includes(member.id));
  const payer = group.members.some(member => String(member.id) === form.payer)
    ? form.payer
    : "";

  function setField(name, value) {
    setForm(current => ({ ...current, [name]: value }));
  }

  function toggleMember(id) {
    setForm(current => ({
      ...current,
      unticked: current.unticked.includes(id)
        ? current.unticked.filter(other => other !== id)
        : [...current.unticked, id]
    }));
  }

  function handleSubmit() {
    const data = {
      description: form.description,
      amount: parseFloat(form.amount),
      payerMode: MODE_SINGLE,
      payers: payer === "" ? [] : [{ id: Number(payer) }],
      splitMode: MODE_EQUAL,
      splits: ticked.map(member => ({ id: member.id }))
    };

    const result = editing
      ? updateExpense(group, editing.id, data)
      : addExpense(group, data);

    if (!result.success) {
      setError(result.error);
      return;
    }

    onSaved(result.group);
  }

  return (
    <section>
      <h2 id="expenseFormTitle">{editing ? "Edit Expense" : "Add Expense"}</h2>

      <label htmlFor="expenseDescription">Description</label>
      <input
        type="text"
        id="expenseDescription"
        placeholder="e.g. Dinner"
        value={form.description}
        onChange={event => setField("description", event.target.value)}
      />

      <label htmlFor="expenseAmount">Amount (₹)</label>
      <input
        type="number"
        id="expenseAmount"
        min="0"
        step="0.01"
        placeholder="e.g. 1200"
        value={form.amount}
        onChange={event => setField("amount", event.target.value)}
      />

      <label htmlFor="expensePaidBy">Paid by</label>
      <select
        id="expensePaidBy"
        value={payer}
        onChange={event => setField("payer", event.target.value)}
      >
        <option value="">Select payer</option>
        {group.members.map(member => (
          <option key={member.id} value={member.id}>
            {member.name}
          </option>
        ))}
      </select>

      <fieldset>
        <legend>Split between</legend>
        <div id="participantList">
          {group.members.map(member => (
            <div key={member.id}>
              <label>
                <input
                  type="checkbox"
                  checked={!form.unticked.includes(member.id)}
                  onChange={() => toggleMember(member.id)}
                />{" "}
                {member.name}
              </label>
            </div>
          ))}
        </div>
      </fieldset>

      <button id="addExpenseBtn" onClick={handleSubmit}>
        {editing ? "Save Changes" : "Add Expense"}
      </button>
      {editing && (
        <button className="full secondary" onClick={onCancel}>
          Cancel
        </button>
      )}
      <p id="expenseError">{error}</p>
    </section>
  );
}

export default ExpenseForm;