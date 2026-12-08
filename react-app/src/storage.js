import { STORAGE_KEY } from "./logic/constants.js";

const EMPTY_DATA = { groups: [], currentGroupId: null };

function isValidExpense(expense) {
  return (
    expense !== null &&
    typeof expense === "object" &&
    typeof expense.id === "number" &&
    Array.isArray(expense.payers) &&
    Array.isArray(expense.splits)
  );
}

function isValidGroup(item) {
  return (
    item !== null &&
    typeof item === "object" &&
    typeof item.id === "number" &&
    typeof item.name === "string" &&
    Array.isArray(item.members) &&
    Array.isArray(item.expenses) &&
    item.expenses.every(isValidExpense)
  );
}

// Turns saved text into app data. It never throws: unreadable data gives empty data.
// Groups that are not in the current (v4) format are skipped.
export function parseSavedData(text) {
  if (text === null) {
    return { ...EMPTY_DATA };
  }

  try {
    const data = JSON.parse(text);
    if (!data || !Array.isArray(data.groups)) {
      return { ...EMPTY_DATA };
    }

    const groups = data.groups.filter(isValidGroup);
    const currentExists = groups.some(group => group.id === data.currentGroupId);

    return {
      groups: groups,
      currentGroupId: currentExists ? data.currentGroupId : null
    };
  } catch {
    return { ...EMPTY_DATA };
  }
}

export function loadAppData() {
  try {
    return parseSavedData(localStorage.getItem(STORAGE_KEY));
  } catch (error) {
    console.error("Could not load data:", error);
    return { ...EMPTY_DATA };
  }
}

export function saveAppData(appData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
  } catch (error) {
    console.error("Could not save data:", error);
  }
}