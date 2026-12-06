# SplitBill

A simple web app that helps a group of friends split shared expenses and see who owes whom.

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
- Settlement list showing who pays whom, using as few payments as practical
- Copy the settlement as text, ready to paste into a chat

**General**
- Data is saved automatically in the browser (localStorage)
- Light and dark mode, remembered between visits
- Separate screens: My Groups, Create Group, Dashboard and Settlement
- Responsive layout that works on phones

## Screenshots

| My Groups | Dashboard | Settlement |
| --- | --- | --- |
| ![My Groups](screenshots/groups.png) | ![Dashboard](screenshots/dashboard.png) | ![Settlement](screenshots/settlement.png) |

| Payer options | Payer options | Dark mode |
| --- | --- | --- |
| ![Payer options](screenshots/7.%20ExpensePayerSelection.png) | ![Split Options](screenshots/8.%20ExpenseSplitSelection.png) | ![Dark mode](screenshots/dark.png) |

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

Open `tests.html` in a browser. It runs automated checks on the calculation logic (`logic.js`) and shows a ✓ or ✗ for each one, including 200 randomly generated groups. All of them should pass. No installation is needed.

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
├── index.html        Page structure and the four screens
├── tests.html        Open in a browser to run the automated tests
├── css/
│   └── style.css     Styling, themes and responsive layout
├── js/
│   ├── constants.js  Mode names and storage keys
│   ├── theme.js      Light and dark mode
│   ├── state.js      Data structures (group, app data)
│   ├── logic.js      Rules and calculations: members, validation, shares, balances, settlements
│   ├── storage.js    Saving, loading and migrating data (localStorage)
│   └── ui.js         Reads input, calls the logic, updates the page
├── tests/
│   ├── runner.js     A tiny test runner
│   └── logic-tests.js  Tests for logic.js
├── screenshots/      Images used in this README
├── CHANGELOG.md      What each version added
└── README.md
```

The logic in `logic.js` never touches the page or the browser storage. This keeps it reusable if the interface is later rebuilt (for example in React).

A React version of the app will be added to this repository as a separate folder, so the project shows the same app built first with plain web technology and then with React.

## Known Limitations

- Data lives in one browser on one device. It is not synced and is lost if the browser data is cleared.
- A member who is part of an expense cannot be removed until those expenses are deleted.
- All amounts are in rupees (₹).
- There are no user accounts.

## Contributors

- [Vighnesh](https://github.com/Vighnesh279)

## Future Improvements

- Expense categories and charts
- Export to a file or share as an image
- Login, registration and syncing across devices (needs a backend)
- Rebuild the interface in React