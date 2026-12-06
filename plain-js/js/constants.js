// ---------- Expense modes ----------
// WARNING: never change the text of these values without writing a data migration.
// Saved expenses in localStorage contain these exact words.
const MODE_SINGLE = "single";
const MODE_EQUAL = "equal";
const MODE_EXACT = "exact";
const MODE_PERCENT = "percent";
const MODE_SHARES = "shares";

const PAYER_MODES = [MODE_SINGLE, MODE_EXACT, MODE_PERCENT, MODE_SHARES];
const SPLIT_MODES = [MODE_EQUAL, MODE_EXACT, MODE_PERCENT, MODE_SHARES];

// True for the modes where each person types a number (an amount, a percentage or shares)
function modeHasValues(mode) {
  return mode !== MODE_SINGLE && mode !== MODE_EQUAL;
}

// ---------- localStorage keys ----------
const STORAGE_KEY = "splitbill-data";
const OLD_STORAGE_KEY = "splitbill-group";
const BACKUP_KEY = "splitbill-backup-v2";
const BACKUP_KEY_V3 = "splitbill-backup-v3";
const THEME_KEY = "splitbill-theme";