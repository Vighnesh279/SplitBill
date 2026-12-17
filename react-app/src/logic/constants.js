// ---------- Expense modes ----------
// WARNING: never change the text of these values without writing a data migration.
// Saved expenses in localStorage contain these exact words.
export const MODE_SINGLE = "single";
export const MODE_EQUAL = "equal";
export const MODE_EXACT = "exact";
export const MODE_PERCENT = "percent";
export const MODE_SHARES = "shares";

export const PAYER_MODES = [MODE_SINGLE, MODE_EXACT, MODE_PERCENT, MODE_SHARES];
export const SPLIT_MODES = [MODE_EQUAL, MODE_EXACT, MODE_PERCENT, MODE_SHARES];

// True for the modes where each person types a number (an amount, a percentage or shares)
export function modeHasValues(mode) {
  return mode !== MODE_SINGLE && mode !== MODE_EQUAL;
}

// ---------- Rules about members ----------
export const MAX_NAME_LENGTH = 30;
export const MIN_MEMBERS = 2;

// ---------- Limit for amounts and numbers typed in the number boxes ----------
// Far below the point where decimals lose accuracy (about 90 trillion rupees), so
// every amount can be turned into whole paise without error.
export const MAX_AMOUNT = 10000000; // ₹1,00,00,000 (one crore)

// ---------- localStorage keys ----------
export const STORAGE_KEY = "splitbill-data";
export const OLD_STORAGE_KEY = "splitbill-group";
export const BACKUP_KEY_V5 = "splitbill-backup-v5";
export const THEME_KEY = "splitbill-theme";