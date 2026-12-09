import { getMemberName } from "./logic/logic.js";
import { MODE_EXACT, MODE_PERCENT, MODE_SHARES } from "./logic/constants.js";

export function formatMoney(value) {
  return "₹" + value.toLocaleString("en-IN");
}

// "Rahul", "Rahul ₹800", "Rahul 60%" or "Rahul ×2", depending on the mode
export function describeEntries(group, entries, mode) {
  return entries
    .map(function (entry) {
      const name = getMemberName(group, entry.id);
      if (mode === MODE_EXACT) {
        return name + " " + formatMoney(entry.value);
      }
      if (mode === MODE_PERCENT) {
        return name + " " + entry.value + "%";
      }
      if (mode === MODE_SHARES) {
        return name + " ×" + entry.value;
      }
      return name;
    })
    .join(", ");
}