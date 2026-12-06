# SplitBill

A web app that helps a group of friends split shared expenses and see who owes whom.

This repository shows one project growing from plain HTML, CSS and JavaScript towards a modern React app. Every version is tagged, and every version lists what I learned and what was still wrong with it.

**Live demo (plain JavaScript version):** [https://vighnesh279.github.io/SplitBill/](https://vighnesh279.github.io/SplitBill/)

## About

SplitBill takes the expenses a group has shared and works out each person's balance. It then generates a short list of payments that settles everyone up. It runs entirely in the browser, with no server, database or login. Your data is saved in your own browser.

Example: four friends go out for dinner. Rahul paid ₹1,200 and the others paid nothing. SplitBill shows that Arjun, Priya and Sneha each owe Rahul ₹300.

## Features

**Groups and members**
- Create multiple groups and switch between them
- Add members several at a time with commas (`Rahul, Priya, Amit`)
- Add, rename and remove members after a group is created
- Duplicate member names are blocked (case-insensitive)

**Expenses**
- Add, edit and delete expenses
- **Paid by:** one person, exact amounts, percentages or share ratio
- **Split between:** equally, exact amounts, percentages or share ratio
- The two options can be combined freely (for example, two people paid exact amounts and the cost is split 2:1:1)
- Live totals while typing, and clear errors when the numbers do not add up

**Balances and settlement**
- Balance for every member (gets back / owes / settled)
- Settlement list showing who pays whom
- Copy the settlement as text, ready to paste into a chat

**General**
- Data is saved automatically in the browser (localStorage)
- Light and dark mode, remembered between visits
- Separate screens: My Groups, Create Group, Dashboard and Settlement
- Responsive layout that works on phones
- Automated tests for the calculation logic

## Screenshots

| My Groups | Dashboard | Settlement |
| --- | --- | --- |
| ![My Groups](screenshots/groups.png) | ![Dashboard](screenshots/dashboard.png) | ![Settlement](screenshots/settlement.png) |

| Payer options | Split options | Dark mode |
| --- | --- | --- |
| ![Payer options](screenshots/7.%20ExpensePayerSelection.png) | ![Split Options](screenshots/8.%20ExpenseSplitSelection.png) | ![Dark mode](screenshots/dark.png) |

## Project Journey

The project was built step by step: one branch and one pull request per feature, a Git tag for every version, and tests added once the logic had grown. Click a version to open the code as it was at that point.

| Version | What it added |
| --- | --- |
| [v1.0](https://github.com/Vighnesh279/SplitBill/tree/v1.0) | Groups, members, expenses with one payer and an equal split, balances, settlement, validation, responsive layout |
| [v2.0](https://github.com/Vighnesh279/SplitBill/tree/v2.0) | Saved data (localStorage), separate screens, multiple groups, members added with commas |
| [v3.0](https://github.com/Vighnesh279/SplitBill/tree/v3.0) | Members referenced by id, renaming members, editing expenses |
| [v4.0](https://github.com/Vighnesh279/SplitBill/tree/v4.0) | Multiple payers, custom splits, copy settlement, dark mode, money in whole paise |
| [v4.1](https://github.com/Vighnesh279/SplitBill/tree/v4.1) | Refactoring, constants, settlement in whole paise, automated tests |

<details>
<summary><strong>v1.0: the first working version</strong></summary>

**What I learned**
- The Git and GitHub workflow: branch, commit, push, pull request, review the diff, merge, and clean up branches
- How a balance is worked out (paid minus share) and how a settlement matches payers with receivers
- Why calculation code is kept separate from the code that draws the page
- Reading input from a form, handling clicks and redrawing a list on the page
- Objects, arrays and loops (still learning the details)

**Problems at the time**
- Data disappeared when the page was refreshed
- Expenses stored member **names**, so two members with the same name would have been merged into one. The app blocked duplicate names as a workaround
- One payer and an equal split only
- Balances were rounded to 2 decimals, so a difference of 1 paisa could appear
- The settlement code could skip a balance of exactly 1 paisa (found much later, fixed in v4.1)

</details>

<details>
<summary><strong>v2.0: saving, screens and multiple groups</strong></summary>

**What I learned**
- Saving data in the browser with `localStorage`, and converting it to and from text with JSON (still learning)
- Showing and hiding screens inside one page
- Upgrading old saved data to a new format without losing it (a migration)
- Reading a red error in the Console: a blank page turned out to be a `const` that had to be a `let`
- Fixing Git mistakes: a commit made on the wrong branch, and a stash that carried changes to a new branch

**Problems at the time**
- Expenses still stored names, so a member could not be renamed
- Expenses could not be edited, only deleted
- Data lived in one browser only

</details>

<details>
<summary><strong>v3.0: member ids, rename and edit</strong></summary>

**What I learned**
- Why an id is safer than a name: a name can change, an id stays the same
- Migrating saved data with a one-time backup, so the upgrade can be checked and undone
- One form that works in two modes (add and edit), controlled by a single variable
- Finding a duplicate id in the HTML by searching the file, after the page showed two "Add Expense" buttons
- Fixing a push that GitHub rejected because of my private email address

**Problems at the time**
- Still one payer and an equal split
- Rounding differences of 1 paisa were still possible

</details>

<details>
<summary><strong>v4.0: flexible expenses, copy and dark mode</strong></summary>

**What I learned**
- Money is safer as whole paise (integers) than as decimals (still learning the details)
- Splitting a bill in four ways (equal, exact amounts, percentages, share ratio) and checking that the totals add up
- Light and dark themes with CSS variables
- Copying text to the clipboard from a page
- Following a missing element through the Console error ("cannot read properties of null") back to a line deleted from the HTML

**Problems at the time**
- The page code (`ui.js`) had grown very large and contained duplicated code
- The rules for members still lived in the page code
- Mode names such as `"exact"` were typed by hand in many places
- No automated tests, only checks typed into the Console

</details>

<details>
<summary><strong>v4.1: refactoring and tests</strong></summary>

**What I learned**
- What a refactor is: changing how the code is organised without changing what it does, in small steps, each in its own pull request
- Named constants instead of repeated text
- Why automated tests matter, and that a test page has to be able to fail before it can be trusted
- Checking my own work with commands (`git log`, `git tag`, `git status`) instead of assuming
- Writing tests and random tests myself (still learning)

**Problems at the time:** see "Known Problems" below.

</details>

## Known Problems

These are the problems that still exist in the latest plain JavaScript version (v4.1). Two of them were deliberately left unfixed because the React version replaces that code.

1. **`ui.js` is one large file.** It handles all four screens, groups, members, expenses, the settlement and the clipboard. It is hard to find things in it. I decided not to split it, because it will be rewritten in React.
2. **Duplicated payer and split code.** Four pairs of functions are near copies of each other (`renderPayerRows` and `renderSplitRows`, `readPayerEntries` and `readSplitEntries`, `updatePayerHint` and `updateSplitHint`, `updatePayerView` and `updateSplitView`). A change has to be made twice.
3. **Global variables and a shared scope.** `group`, `editingExpenseId` and dozens of element references are top-level variables, and every script file can see the names in the others. Two files declaring the same name causes an "already declared" error.
4. **Saving is manual.** Every action has to remember to call `saveData()`. If one is forgotten, the change is not saved and there is no error.
5. **Most logic functions change the object they are given.** `addMembers`, `renameMember`, `removeMember`, `addExpense`, `updateExpense` and `deleteExpense` modify the group in place. Only `resolveShares`, `calculateBalances` and `calculateSettlements` are pure. React needs new objects instead of changed ones, so this has to change.
6. **The settlement is not guaranteed to use the fewest payments.** It repeatedly matches the biggest debtor with the biggest receiver. The tests confirm it never needs more than (people − 1) payments, but a smaller number can sometimes exist. Finding the true minimum is a much harder problem.
7. **Only part of the code is tested.** The 62 tests cover `logic.js`. The page code (`ui.js`), saving and loading (`storage.js`), the data migrations and the theme (`theme.js`) have no automated tests. The test helper compares results with `JSON.stringify`, which can miss differences such as key order.
8. **Data lives in one browser only.** There is no sync, no export and no import. Clearing the browser's data deletes every group. The backup copies made during migrations (`splitbill-backup-v2` and `splitbill-backup-v3`) are never removed.
9. **A member who is part of an expense cannot be removed** until those expenses are deleted.
10. **The page uses browser pop-ups.** Renaming uses `prompt()`, and deleting a group or removing a member uses `confirm()`. They cannot be styled and are limited on some devices.
11. **Only rupees.** The ₹ sign and the Indian number format are written directly into the code.
12. **Accessibility has not been audited.** Labels and `aria-label` text are in place, but I have not tested with a screen reader, tested keyboard-only use properly, or measured the colour contrast in both themes.
13. **No undo.** Deleting a group or an expense is permanent.

## Tech Stack

- HTML
- CSS (CSS variables for theming, flexbox, media queries)
- JavaScript (no frameworks or libraries)
- Browser localStorage
- Git and GitHub, deployed with GitHub Pages

## How to Run

1. Clone the repository:
   ```
   git clone https://github.com/Vighnesh279/SplitBill.git
   ```
2. Open the project folder.
3. Open `plain-js/index.html` in any modern browser. No installation or build step is needed.

## Running the Tests

Open `plain-js/tests.html` in a browser. It runs automated checks on the calculation logic (`logic.js`) and shows a ✓ or ✗ for each one, including 200 randomly generated groups. All of them should pass. No installation is needed.

## How It Works

1. **Balance** for each person = amount they paid − their share of every expense they took part in.
2. A positive balance means the person should receive money. A negative balance means they should pay.
3. **Settlement** repeatedly matches the person who owes the most with the person who is owed the most. The transfer is the smaller of the two amounts. This continues until everyone is at zero.
4. **Money is calculated in whole paise** (₹1 = 100 paise). When an amount does not divide evenly, the leftover paise are handed out one by one, so every split adds up exactly and all balances sum to zero.
5. Each expense stores a **payer mode** and a **split mode** (single or equal, exact amounts, percentage, share ratio) together with what the user typed. One function turns any mode into exact amounts, and the form rejects totals that do not match.
6. Expenses refer to members by **id**, not by name. This is why a member can be renamed and every expense, balance and settlement updates automatically.
7. All groups are stored as JSON in the browser's localStorage and loaded when the page opens. A group is only saved once you click **Create Group**.
8. Data saved by older versions is converted automatically when the page opens, and a backup of the old data is kept once.

## Project Structure

```
SplitBill/
├── plain-js/             The plain HTML, CSS and JavaScript version (v1.0 to v4.1)
│   ├── index.html        Page structure and the four screens
│   ├── tests.html        Open in a browser to run the automated tests
│   ├── css/
│   │   └── style.css     Styling, themes and responsive layout
│   ├── js/
│   │   ├── constants.js  Mode names and storage keys
│   │   ├── theme.js      Light and dark mode
│   │   ├── state.js      Data structures (group, app data)
│   │   ├── logic.js      Rules and calculations
│   │   ├── storage.js    Saving, loading and migrating data (localStorage)
│   │   └── ui.js         Reads input, calls the logic, updates the page
│   └── tests/
│       ├── runner.js     A tiny test runner
│       └── logic-tests.js  Tests for logic.js
├── screenshots/          Images used in this README
├── index.html            Redirects to the plain version
├── CHANGELOG.md          What each version added
└── README.md
```

The logic in `logic.js` never touches the page or the browser storage. This keeps it reusable if the interface is rebuilt.

## Roadmap

- **Next:** rebuild the interface in React inside this same repository, as a separate folder, reusing `logic.js` and its tests. The same sections (what I learned, known problems) will be added for each React version.
- **Later ideas:** expense categories and charts, export and import of data, login and syncing across devices (needs a backend).

## Contributors

- [Vighnesh](https://github.com/Vighnesh279)