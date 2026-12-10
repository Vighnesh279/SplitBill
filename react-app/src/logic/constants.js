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

// ---------- localStorage keys ----------
export const STORAGE_KEY = "splitbill-data";
export const OLD_STORAGE_KEY = "splitbill-group";
export const BACKUP_KEY = "splitbill-backup-v2";
export const BACKUP_KEY_V3 = "splitbill-backup-v3";
export const BACKUP_KEY_V5 = "splitbill-backup-v5";
export const THEME_KEY = "splitbill-theme";