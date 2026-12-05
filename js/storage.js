const STORAGE_KEY = "splitbill-data";
const OLD_STORAGE_KEY = "splitbill-group";
const BACKUP_KEY = "splitbill-backup-v2";
const BACKUP_KEY_V3 = "splitbill-backup-v3";

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
  } catch (error) {
    console.error("Could not save data:", error);
  }
}

function isValidGroup(item) {
  return (
    item !== null &&
    typeof item === "object" &&
    typeof item.id === "number" &&
    typeof item.name === "string" &&
    Array.isArray(item.members) &&
    Array.isArray(item.expenses)
  );
}

// Step 1: expenses that store names ("Rahul") -> expenses that store member ids (1).
// Returns true if anything was changed. Safe to run on data that is already converted.
function migrateGroupToIds(item) {
  let changed = false;

  function findId(name) {
    const lower = String(name).trim().toLowerCase();
    const member = item.members.find(m => String(m.name).toLowerCase() === lower);
    return member ? member.id : null;
  }

  const kept = [];

  for (const expense of item.expenses) {
    // Already in the newest format: leave it alone
    if (Array.isArray(expense.payers) && Array.isArray(expense.splits)) {
      kept.push(expense);
      continue;
    }

    if (!Array.isArray(expense.splitBetween)) {
      changed = true;
      console.warn("Dropped a damaged expense:", expense);
      continue;
    }

    const alreadyIds =
      typeof expense.paidBy === "number" &&
      expense.splitBetween.every(value => typeof value === "number");

    if (alreadyIds) {
      kept.push(expense);
      continue;
    }

    changed = true;

    const paidBy = typeof expense.paidBy === "number" ? expense.paidBy : findId(expense.paidBy);
    const people = expense.splitBetween
      .map(value => (typeof value === "number" ? value : findId(value)))
      .filter(id => id !== null);

    if (paidBy === null || people.length === 0) {
      console.warn("Dropped an expense that could not be converted:", expense);
      continue;
    }

    kept.push({
      id: expense.id,
      description: expense.description,
      amount: expense.amount,
      paidBy: paidBy,
      splitBetween: [...new Set(people)]
    });
  }

  item.expenses = kept;
  return changed;
}

// Step 2: { paidBy, splitBetween } -> { payerMode, payers, splitMode, splits }.
// Returns true if anything was changed. Safe to run on data that is already converted.
function migrateGroupToModes(item) {
  let changed = false;
  const kept = [];

  for (const expense of item.expenses) {
    if (Array.isArray(expense.payers) && Array.isArray(expense.splits)) {
      kept.push(expense);
      continue;
    }

    changed = true;

    if (
      typeof expense.paidBy !== "number" ||
      !Array.isArray(expense.splitBetween) ||
      expense.splitBetween.length === 0
    ) {
      console.warn("Dropped an expense that could not be converted:", expense);
      continue;
    }

    kept.push({
      id: expense.id,
      description: expense.description,
      amount: expense.amount,
      payerMode: "single",
      payers: [{ id: expense.paidBy }],
      splitMode: "equal",
      splits: expense.splitBetween.map(id => ({ id: id }))
    });
  }

  item.expenses = kept;
  return changed;
}

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved !== null) {
      const data = JSON.parse(saved);
      if (data && Array.isArray(data.groups)) {
        appData.groups = data.groups.filter(isValidGroup);
        appData.currentGroupId =
          typeof data.currentGroupId === "number" ? data.currentGroupId : null;
      }

      let idsChanged = false;
      let modesChanged = false;

      for (const item of appData.groups) {
        if (migrateGroupToIds(item)) {
          idsChanged = true;
        }
        if (migrateGroupToModes(item)) {
          modesChanged = true;
        }
      }

      // Keep a copy of the data from before each migration, once
      if (idsChanged && localStorage.getItem(BACKUP_KEY) === null) {
        localStorage.setItem(BACKUP_KEY, saved);
      }
      if (modesChanged && localStorage.getItem(BACKUP_KEY_V3) === null) {
        localStorage.setItem(BACKUP_KEY_V3, saved);
      }
      if (idsChanged || modesChanged) {
        saveData();
      }
      return;
    }

    // Very old format: a single group under the old key
    const old = localStorage.getItem(OLD_STORAGE_KEY);
    if (old !== null) {
      const oldGroup = JSON.parse(old);
      if (
        oldGroup &&
        typeof oldGroup.name === "string" &&
        oldGroup.name !== "" &&
        Array.isArray(oldGroup.members) &&
        Array.isArray(oldGroup.expenses)
      ) {
        const converted = {
          id: 1,
          name: oldGroup.name,
          members: oldGroup.members,
          expenses: oldGroup.expenses
        };
        migrateGroupToIds(converted);
        migrateGroupToModes(converted);
        appData.groups.push(converted);
        appData.currentGroupId = 1;
        saveData();
      }
      localStorage.removeItem(OLD_STORAGE_KEY);
    }
  } catch (error) {
    console.error("Could not load data:", error);
  }
}

function clearSavedGroup() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error("Could not clear data:", error);
  }
}