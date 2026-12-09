import {
  MODE_SINGLE,
  MODE_EQUAL,
  MODE_EXACT,
  MODE_PERCENT,
  MODE_SHARES
} from "./logic/constants.js";

export const PAYER_OPTIONS = [
  { value: MODE_SINGLE, label: "One person" },
  { value: MODE_EXACT, label: "Exact amounts" },
  { value: MODE_PERCENT, label: "Percentage" },
  { value: MODE_SHARES, label: "Share ratio" }
];

export const SPLIT_OPTIONS = [
  { value: MODE_EQUAL, label: "Equally" },
  { value: MODE_EXACT, label: "Exact amounts" },
  { value: MODE_PERCENT, label: "Percentage" },
  { value: MODE_SHARES, label: "Share ratio" }
];

// The faded hint inside an empty number box
export function placeholderFor(mode) {
  if (mode === MODE_EXACT) {
    return "₹";
  }
  if (mode === MODE_PERCENT) {
    return "%";
  }
  return "shares";
}