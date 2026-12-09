import { formatMoney } from "./format.js";
import {
  MODE_SINGLE,
  MODE_EQUAL,
  MODE_EXACT,
  MODE_PERCENT
} from "./logic/constants.js";

// Reads the number boxes. values is { memberId: "text typed" }.
// Blank or 0 means "this person is not part of it". Members who have left are ignored.
export function entriesFromValues(members, values) {
  const entries = [];

  for (const member of members) {
    const raw = (values[member.id] ?? "").trim();
    if (raw === "" || Number(raw) === 0) {
      continue;
    }
    entries.push({ id: member.id, value: Number(raw) });
  }

  return entries;
}

// The other way round: fills the boxes from a saved expense
export function valuesFromEntries(entries) {
  const values = {};
  for (const entry of entries) {
    values[entry.id] = String(entry.value);
  }
  return values;
}

// The running total shown under the boxes. blankMeans finishes the sentence
// "Leave blank for anyone who ..." in the share-ratio mode.
export function hintText(mode, entries, amount, blankMeans) {
  if (mode === MODE_SINGLE || mode === MODE_EQUAL) {
    return "";
  }

  const sum = entries.reduce(
    (total, entry) => total + (Number.isFinite(entry.value) ? entry.value : 0),
    0
  );
  const rounded = Math.round(sum * 100) / 100;

  if (mode === MODE_EXACT) {
    return Number.isNaN(amount)
      ? "Entered: " + formatMoney(rounded)
      : "Entered: " + formatMoney(rounded) + " of " + formatMoney(amount);
  }

  if (mode === MODE_PERCENT) {
    return "Entered: " + rounded + "% of 100%";
  }

  return "Total shares: " + rounded + ". Leave blank for anyone who " + blankMeans + ".";
}