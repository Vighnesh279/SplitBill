import {
  getMemberName,
  calculateBalances,
  calculateSettlements
} from "./logic/logic.js";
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

// "Rahul gets back ₹100", "Amit owes ₹100" or "Priya is settled"
export function describeBalance(name, value) {
  if (value > 0) {
    return name + " gets back " + formatMoney(value);
  }
  if (value < 0) {
    return name + " owes " + formatMoney(-value);
  }
  return name + " is settled";
}

// The settlement as plain text, for pasting into a chat
export function buildSettlementText(group) {
  const transfers = calculateSettlements(calculateBalances(group));
  const lines = ["SplitBill: " + group.name, ""];

  if (transfers.length === 0) {
    lines.push("All settled up!");
  } else {
    for (const transfer of transfers) {
      lines.push(
        getMemberName(group, transfer.from) + " pays " +
        getMemberName(group, transfer.to) + " " + formatMoney(transfer.amount)
      );
    }
  }

  return lines.join("\n");
}