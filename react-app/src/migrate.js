import { MODE_SINGLE, MODE_EQUAL } from "./logic/constants.js";

function isObject(value) {
  return value !== null && typeof value === "object";
}

function isMember(member) {
  return (
    isObject(member) &&
    typeof member.id === "number" &&
    typeof member.name === "string"
  );
}

// The parts every expense has, in every version
function hasBasics(expense) {
  return (
    isObject(expense) &&
    typeof expense.id === "number" &&
    typeof expense.description === "string" &&
    typeof expense.amount === "number" &&
    Number.isFinite(expense.amount)
  );
}

// A member id from an id (number) or a name (text), ignoring capitals and spaces.
// Returns null if there is no such member.
function findMemberId(members, value) {
  if (typeof value === "number") {
    return members.some(member => member.id === value) ? value : null;
  }
  if (typeof value === "string") {
    const lower = value.trim().toLowerCase();
    const found = members.find(member => member.name.trim().toLowerCase() === lower);
    return found ? found.id : null;
  }
  return null;
}

// Turns one saved expense into the newest format.
// Returns { expense, changed }, or null if the expense is damaged and cannot be converted.
function convertExpense(expense, members) {
  if (!hasBasics(expense)) {
    return null;
  }

  // Newest format (v4): nothing to do
  if (Array.isArray(expense.payers) && Array.isArray(expense.splits)) {
    return { expense: expense, changed: false };
  }

  // Older formats (v1 to v3): one payer (a name or an id) and a list of people
  if (!Array.isArray(expense.splitBetween)) {
    return null;
  }

  const payerId = findMemberId(members, expense.paidBy);
  const peopleIds = [
    ...new Set(
      expense.splitBetween
        .map(value => findMemberId(members, value))
        .filter(id => id !== null)
    )
  ];

  if (payerId === null || peopleIds.length === 0) {
    return null;
  }

  return {
    expense: {
      id: expense.id,
      description: expense.description,
      amount: expense.amount,
      payerMode: MODE_SINGLE,
      payers: [{ id: payerId }],
      splitMode: MODE_EQUAL,
      splits: peopleIds.map(id => ({ id: id }))
    },
    changed: true
  };
}

// Brings one saved group up to the newest format. It never changes the group it is given.
// Returns { group, changed }, or null if the group is damaged and has to be skipped.
// When nothing needs converting, group is the very same object that was passed in.
export function migrateGroup(item) {
  if (
    !isObject(item) ||
    typeof item.id !== "number" ||
    typeof item.name !== "string" ||
    !Array.isArray(item.members) ||
    !Array.isArray(item.expenses) ||
    !item.members.every(isMember)
  ) {
    return null;
  }

  let changed = false;
  const expenses = [];

  for (const expense of item.expenses) {
    const result = convertExpense(expense, item.members);

    if (result === null) {
      changed = true; // a damaged expense is dropped
      continue;
    }
    if (result.changed) {
      changed = true;
    }
    expenses.push(result.expense);
  }

  return {
    group: changed ? { ...item, expenses: expenses } : item,
    changed: changed
  };
}