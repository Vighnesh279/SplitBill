const STORAGE_KEY = "splitbill-data";
const OLD_STORAGE_KEY = "splitbill-group";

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
      return;
    }

    // First run of this version: move the old single group into the new format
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
        appData.groups.push({
          id: 1,
          name: oldGroup.name,
          members: oldGroup.members,
          expenses: oldGroup.expenses
        });
        appData.currentGroupId = 1;
        saveData();
      }
      localStorage.removeItem(OLD_STORAGE_KEY);
    }
  } catch (error) {
    console.error("Could not load data:", error);
  }
}