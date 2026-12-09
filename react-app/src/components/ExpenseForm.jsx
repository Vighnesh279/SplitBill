import { useState } from "react";
import { addExpense, updateExpense } from "../logic/logic.js";
import { MODE_SINGLE, MODE_EQUAL } from "../logic/constants.js";
import { entriesFromValues, valuesFromEntries, hintText } from "../entries.js";
import { PAYER_OPTIONS, SPLIT_OPTIONS, placeholderFor } from "../modeOptions.js";
import ValueRows from "./ValueRows.jsx";

// The starting values of the form: empty, or copied from the expense being edited
function startingFields(group, editing) {
  if (!editing) {
    return {
      description: "",
      amount: "",
      payerMode: MODE_SINGLE,
      payer: "",
      payerValues: {},
      splitMode: MODE_EQUAL,
      splitValues: {},
      unticked: []
    };
  }

  const singlePayer = editing.payerMode === MODE_SINGLE;
  const equalSplit = editing.splitMode === MODE_EQUAL;

  return {
    description: editing.description,
    amount: String(editing.amount),
    payerMode: editing.payerMode,
    payer: singlePayer ? String(editing.payers[0].id) : "",
    payerValues: singlePayer ? {} : valuesFromEntries(editing.payers),
    splitMode: editing.splitMode,
    splitValues: equalSplit ? {} : valuesFromEntries(editing.splits),
    unticked: equalSplit
      ? group.members
          .filter(member => !editing.splits.some(entry => entry.id === member.id))
          .map(member => member.id)
      : []
  };
}

// The "key" given to this component decides when it starts again with fresh values
function ExpenseForm({ group, editing, onSaved, onCancel }) {
  const [form, setForm] = useState(() => startingFields(group, editing));
  const [error, setError] = useState("");

  // Everything below is worked out on every draw and never stored
  const ticked = group.members.filter(member => !form.unticked.includes(member.id));
  const payer = group.members.some(member => String(member.id) === form.payer)
    ? form.payer
    : "";
  const payerEntries = entriesFromValues(group.members, form.payerValues);
  const splitEntries = entriesFromValues(group.members, form.splitValues);
  const amount = parseFloat(form.amount);
  const payerHint = hintText(form.payerMode, payerEntries, amount, "did not pay");
  const splitHint = hintText(form.splitMode, splitEntries, amount, "is not part of it");

  function setField(name, value) {
    setForm(current => ({ ...current, [name]: value }));
  }

  // listName is "payerValues" or "splitValues"
  function setValue(listName, memberId, text) {
    setForm(current => ({
      ...current,
      [listName]: { ...current[listName], [memberId]: text }
    }));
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
    let payers;
    if (form.payerMode === MODE_SINGLE) {
      payers = payer === "" ? [] : [{ id: Number(payer) }];
    } else {
      payers = payerEntries;
    }

    const splits =
      form.splitMode === MODE_EQUAL
        ? ticked.map(member => ({ id: member.id }))
        : splitEntries;

    const data = {
      description: form.description,
      amount: amount,
      payerMode: form.payerMode,
      payers: payers,
      splitMode: form.splitMode,
      splits: splits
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

      <label htmlFor="payerMode">Paid by</label>
      <select
        id="payerMode"
        value={form.payerMode}
        onChange={event => setField("payerMode", event.target.value)}
      >
        {PAYER_OPTIONS.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      {form.payerMode === MODE_SINGLE ? (
        <select
          id="expensePaidBy"
          aria-label="Who paid"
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
      ) : (
        <div id="payerValues">
          <ValueRows
            members={group.members}
            values={form.payerValues}
            placeholder={placeholderFor(form.payerMode)}
            ariaPrefix="Amount for"
            onChange={(id, text) => setValue("payerValues", id, text)}
          />
        </div>
      )}
      <p id="payerHint" className="hint">
        {payerHint}
      </p>

      <label htmlFor="splitMode">Split between</label>
      <select
        id="splitMode"
        value={form.splitMode}
        onChange={event => setField("splitMode", event.target.value)}
      >
        {SPLIT_OPTIONS.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      {form.splitMode === MODE_EQUAL ? (
        <fieldset id="splitEqualBox">
          <legend>Who shared it</legend>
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
      ) : (
        <div id="splitValues">
          <ValueRows
            members={group.members}
            values={form.splitValues}
            placeholder={placeholderFor(form.splitMode)}
            ariaPrefix="Share for"
            onChange={(id, text) => setValue("splitValues", id, text)}
          />
        </div>
      )}
      <p id="splitHint" className="hint">
        {splitHint}
      </p>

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