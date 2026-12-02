const STORAGE_KEY = "splitbill-group";

function saveGroup(group) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(group));
  } catch (error) {
    console.error("Could not save data:", error);
  }
}

function loadGroup(group) {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === null) {
      return;
    }

    const data = JSON.parse(saved);
    group.name = typeof data.name === "string" ? data.name : "";
    group.members = Array.isArray(data.members) ? data.members : [];
    group.expenses = Array.isArray(data.expenses) ? data.expenses : [];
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