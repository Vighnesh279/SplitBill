import { STORAGE_KEY, OLD_STORAGE_KEY, BACKUP_KEY_V5 } from "./logic/constants.js";
import { migrateGroup } from "./migrate.js";

// A fresh object every time, so nobody shares one array by accident
function emptyData() {
  return { groups: [], currentGroupId: null };
}

// The very first version saved one group under its own key.
// It becomes group 1 and the current group. Returns app data, never throws.
function dataFromOldGroup(oldText) {
  if (oldText === null) {
    return emptyData();
  }

  try {
    const old = JSON.parse(oldText);
    if (!old || typeof old.name !== "string" || old.name === "") {
      return emptyData();
    }

    const result = migrateGroup({
      id: 1,
      name: old.name,
      members: old.members,
      expenses: old.expenses
    });

    return result === null
      ? emptyData()
      : { groups: [result.group], currentGroupId: 1 };
  } catch {
    return emptyData();
  }
}

// Turns saved text into app data. It never throws.
// Returns { data, backup }. backup is true when something was converted, skipped
// or unreadable, which means the original text should be kept before it is overwritten.
// oldText is the text of the very old single-group key; it is only used when
// there is no saved text under the current key.
export function parseSavedData(text, oldText = null) {
  if (text === null) {
    return { data: dataFromOldGroup(oldText), backup: false };
  }

  try {
    const raw = JSON.parse(text);
    if (!raw || !Array.isArray(raw.groups)) {
      return { data: emptyData(), backup: true };
    }

    let backup = false;
    const groups = [];

    for (const item of raw.groups) {
      const result = migrateGroup(item);

      if (result === null) {
        backup = true; // a damaged group is skipped
        continue;
      }
      if (result.changed) {
        backup = true;
      }
      groups.push(result.group);
    }

    const currentExists = groups.some(group => group.id === raw.currentGroupId);

    return {
      data: {
        groups: groups,
        currentGroupId: currentExists ? raw.currentGroupId : null
      },
      backup: backup
    };
  } catch {
    return { data: emptyData(), backup: true };
  }
}

// Reads the saved data. If it has to be converted or repaired, the original text is
// kept first (once) under BACKUP_KEY_V5. This has to happen here: App saves right after
// the first draw, and that save would overwrite the original.
export function loadAppData() {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    const oldText = text === null ? localStorage.getItem(OLD_STORAGE_KEY) : null;
    const { data, backup } = parseSavedData(text, oldText);

    if (backup && text !== null && localStorage.getItem(BACKUP_KEY_V5) === null) {
      localStorage.setItem(BACKUP_KEY_V5, text);
    }

    return data;
  } catch (error) {
    console.error("Could not load data:", error);
    return emptyData();
  }
}

export function saveAppData(appData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
  } catch (error) {
    console.error("Could not save data:", error);
  }
}