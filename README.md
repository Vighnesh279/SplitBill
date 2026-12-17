# SplitBill

A web app that helps a group of friends split shared expenses and see who owes whom.

SplitBill started as plain HTML, CSS and JavaScript and was rebuilt in React. This repository keeps the whole story: every version is tagged, and every version lists what I learned and what was still wrong with it.

I built this project with guidance from an AI assistant (Claude), which explained the ideas and suggested code step by step. I set up the repository, ran and merged every pull request, tested each feature, debugged the problems, and made the decisions about scope and versions. Where I am still working through a concept, the notes below say so.

**Live demo:** [https://vighnesh279.github.io/SplitBill/](https://vighnesh279.github.io/SplitBill/)

The plain JavaScript versions (v1.0 to v4.1) are no longer on the live site, but they are kept in Git. To run one, download the zip of its tag, for example [v4.1](https://github.com/Vighnesh279/SplitBill/tree/v4.1), and open its `index.html` in a browser.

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
- Data saved by older versions is converted automatically, with a backup kept
- Light and dark mode, remembered between visits
- Separate screens: My Groups, Create Group, Dashboard and Settlement
- Responsive layout that works on phones
- Automated tests
- Amounts up to ₹1,00,00,000 (one crore) per expense

## Screenshots

| My Groups | Dashboard | Settlement |
| --- | --- | --- |
| ![My Groups](screenshots/groups.png) | ![Dashboard](screenshots/dashboard.png) | ![Settlement](screenshots/settlement.png) |

| Payer options | Split options | Dark mode |
| --- | --- | --- |
| ![Payer options](screenshots/payer-options.png) | ![Split options](screenshots/split-options.png) | ![Dark mode](screenshots/dark.png) |

These screenshots were taken from the plain version (v4.0). The React version uses the same stylesheet and looks the same, apart from the footer.

## Project Journey

The project was built step by step: one branch and one pull request per feature, a Git tag for every version, and tests added once the logic had grown. Click a version to open the code as it was at that point.

| Version | What it added |
| --- | --- |
| [v1.0](https://github.com/Vighnesh279/SplitBill/tree/v1.0) | Groups, members, expenses with one payer and an equal split, balances, settlement, validation, responsive layout |
| [v2.0](https://github.com/Vighnesh279/SplitBill/tree/v2.0) | Saved data (localStorage), separate screens, multiple groups, members added with commas |
| [v3.0](https://github.com/Vighnesh279/SplitBill/tree/v3.0) | Members referenced by id, renaming members, editing expenses |
| [v4.0](https://github.com/Vighnesh279/SplitBill/tree/v4.0) | Multiple payers, custom splits, copy settlement, dark mode, money in whole paise |
| [v4.1](https://github.com/Vighnesh279/SplitBill/tree/v4.1) | Refactoring, constants, settlement in whole paise, automated tests |
| [v5.0](https://github.com/Vighnesh279/SplitBill/tree/v5.0) | The same app rebuilt in React with Vite, logic that never changes data in place, data migrations, automated checks and a deployment workflow for both versions |
| [v5.1](https://github.com/Vighnesh279/SplitBill/tree/v5.1) | Real navigation in the React version: every screen has its own address, Back and refresh work, links open in a new tab |
| [v6.0](https://github.com/Vighnesh279/SplitBill/tree/v6.0) | The final version: tests for every screen, limits on amounts, a full code review, a cleaned-up repository, and only the React app on the live site |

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

**Problems at the time:** see the table under "Known Problems" below.

</details>

<details>
<summary><strong>v5.0: the React version</strong></summary>

**What I learned**
- Setting up a modern JavaScript project: Node.js, npm, Vite, and running tests and the linter from the terminal
- Splitting an app into components that receive data and functions as props (still learning)
- Why React needs new objects instead of changed ones, and rewriting my logic so that no function changes the group it is given
- Working out values (totals, hints, balances) when needed instead of storing them (still learning)
- Using an effect to save after every change, and to clear a message after a timer (still learning)
- Converting saved data from three older formats in one pass, and keeping a backup before the first save overwrites it
- A GitHub Actions workflow that lints, tests and builds, and publishes two versions of the app on one website
- Reading a failing test and checking by hand whether the test or the code is wrong

**Problems at the time:** see "Known Problems" below.

</details>

<details>
<summary><strong>v5.1: real navigation</strong></summary>

**What I learned**
- How an address maps to a screen: routes, and a route parameter (`:groupId`) that is read from the address (still learning)
- The difference between a link and a button: a link can be opened in a new tab or shared, a button cannot
- Why a site on GitHub Pages needs `HashRouter`: a refresh on an address like `/groups/3` asks the server for a file that does not exist
- Checking everything that comes from the address bar before using it, because anyone can type anything there
- Finding a package installed in the wrong folder: `git status` showed a `package.json` in the project root, `npm ls` did not list the router, and the "Invalid hook call" error meant two copies of React
- Reading a deployment log to see which workflow really ran: the Jekyll log showed that GitHub Pages was still on the old "Deploy from a branch" setting

**Problems at the time**
- The React app was not actually live when v5.0 was tagged. The workflow was in place, but the Pages setting was still on "Deploy from a branch", so the site showed the README. It was fixed during v5.1.
- See "Known Problems" below for the rest.

</details>

<details>
<summary><strong>v6.0: tests for the screens, review and cleanup</strong></summary>

**What I learned**
- Testing a screen the way a user uses it: open an address, type, click, and check what is on the screen (still learning)
- Faking browser features in tests (`confirm`, `prompt` and the clipboard) (still learning)
- Reading a failed pipeline log and tracing it to the exact line: a deployment step still copied a folder I had deleted, and a leftover duplicate declaration failed the lint step
- Removing a feature safely: the tags keep the old versions, and I checked that nothing used a file before deleting it
- Trying hostile input on my own code (an amount of `1e300`, a share of `1e308`) found a real bug that no test had covered
- Reviewing a whole project and writing the remaining limits down honestly instead of hiding them

**Problems at the time:** see "Known Problems" below.

</details>

## Known Problems

These are the problems that exist in the final version (v6.0). The first table follows the 13 problems of the plain version (v4.1). The list below it holds the problems found in the React version.

### What happened to the problems of v4.1

| # | Problem in v4.1 (plain JavaScript) | In the final version (v6.0) |
| --- | --- | --- |
| 1 | `ui.js` is one large file | **Fixed.** The page is split into components |
| 2 | Duplicated payer and split code | **Fixed.** One `ValueRows` component and shared helpers serve both |
| 3 | Global variables and a shared scope | **Fixed.** Every file states what it imports and exports |
| 4 | Saving is manual | **Fixed.** One effect saves after every change |
| 5 | Logic functions change the group they are given | **Fixed.** They return a new group, and tests with frozen objects prove it |
| 6 | The settlement is not guaranteed to use the fewest payments | **Still exists.** It matches the biggest debtor with the biggest receiver. It never needs more than (people − 1) payments, but a smaller number can sometimes exist |
| 7 | Only part of the code is tested | **Mostly fixed.** The logic, saving, converting, formatting, addresses and every screen are tested (226 tests). Not tested: real browser behaviour (layout, the real clipboard, storage limits) and the deployed site |
| 8 | Data lives in one browser only, with no export or import | **Still exists.** Clearing the browser's data deletes every group, and the backup key `splitbill-backup-v5` is never removed |
| 9 | A member who is part of an expense cannot be removed | **Still exists** |
| 10 | The page uses browser pop-ups (`prompt`, `confirm`) | **Still exists.** Renaming a member and deleting a group or member still use them |
| 11 | Only rupees | **Still exists.** The ₹ sign and the Indian number format are written in the code |
| 12 | Accessibility has not been audited | **Still exists.** No screen reader test, no proper keyboard-only test, no contrast measurement |
| 13 | No undo | **Still exists.** Deleting a group or an expense is permanent |

### Problems of the React version

1. **Saving problems are invisible.** If the browser refuses to save (storage full, private mode), the error is only written to the Console and the user is never told. The same applies to loading.
2. **Two tabs open at once can overwrite each other.** Each keeps its own copy in memory and saves all of it, so the last save wins. There is no listener for changes made in another tab.
3. **The safety net for old data is limited.** Only the first backup is kept, damaged expenses are dropped without telling the user, and the old key of the very first version is never deleted.
4. **A saved expense in the newest format is not checked against the group's members.** If browser storage were edited by hand, balances could show `NaN`, and **Edit** on an expense with an empty payer list would crash the page.
5. **There is no error boundary.** A crash while drawing a screen shows a blank page, and a reload does not help if the saved data is the cause.
6. **Props are not checked.** There is no TypeScript or PropTypes, so a wrong prop only shows up when the app runs.
7. **Addresses contain a `#`.** The app uses `HashRouter` (`.../#/groups/3`), because GitHub Pages cannot rewrite addresses, so an address without the `#` would be a 404 after a refresh.
8. **A shared link does not share the group.** The data lives in the browser of the person who made it, so someone who opens `.../#/groups/3` on another device sees "This group does not exist."
9. **Leaving a screen throws away what you typed there.** The expense form survives a trip to the Settlement screen, but not a trip to My Groups, and the Create Group form is emptied if you leave it.
10. **Changing screens is not announced.** The page title stays "SplitBill", the focus does not move to the new screen, and a screen reader is not told that the screen changed.
11. **Group names and expense descriptions have no length limit,** and group names do not have to be unique. Long text wraps, but it is still shown in full.
12. **Amounts above ₹1,00,00,000 are refused.** This is a deliberate limit that keeps the paise calculations exact.
13. **Updates are manual.** Packages and the versions of the actions in the workflow are not updated automatically.
14. **Small differences from the plain version.** The cursor does not jump back to the input after adding a member.

## How the Tests Were Used

The tests are not shown in the app, but they shaped it. They run on every pull request, and a version is only published when they pass. Real examples from this project:

- **A bug that hid in a threshold.** The settlement skipped a balance of exactly 1 paisa, because it compared decimals against `0.01`. It came up while the settlement was moved to whole paise, and a test now covers it.
- **Money that always adds up.** A random test builds 200 groups and checks that all balances sum to exactly zero and that the settlement leaves everyone at zero.
- **A crash that every test missed.** Installing the router in the wrong folder made the page blank, but all 140 tests still passed, because they only tested functions. That led to tests that draw the whole app at every address and click through it like a user.
- **A wrong test, not wrong code.** A test expected ₹450 where the app said ₹300. Working it out by hand showed the test's own data was split between three people, not two.
- **A test has to be able to fail.** I broke the code on purpose to see the tests turn red. Once the test page stayed green after a deliberate break, so I did not trust it until I had shown that it could fail.
- **Extreme input found a real bug.** A review tried `1e300` as an amount and `1e308` as a share. Both were accepted, and a balance could become `NaN`. A limit and tests for it were added.
- **The pipeline caught a leftover.** A duplicate declaration failed the lint step in a pull request before it could be merged.

## Tech Stack

- React, React Router (`HashRouter`) and Vite
- Vitest, React Testing Library and jsdom for the tests, ESLint for the code check
- Browser localStorage (no server, database or login)
- GitHub Actions and GitHub Pages for checking and publishing

## How to Run

1. Install [Node.js](https://nodejs.org).
2. Clone the repository and start the app:
   ```
   git clone https://github.com/Vighnesh279/SplitBill.git
   cd SplitBill/react-app
   npm install
   npm run dev
   ```
3. Open `http://localhost:5173/SplitBill/`.

## Running the Tests

In `react-app`:

```
npm test         # runs the 226 tests once
npm run lint     # checks the code
npm run build    # builds the site that is published
```

The same three steps run on GitHub for every pull request. The site is published only when they pass on `main`.

## How It Works

1. **Balance** for each person = amount they paid − their share of every expense they took part in.
2. A positive balance means the person should receive money. A negative balance means they should pay.
3. **Settlement** repeatedly matches the person who owes the most with the person who is owed the most. The transfer is the smaller of the two amounts. This continues until everyone is at zero.
4. **Money is calculated in whole paise** (₹1 = 100 paise). When an amount does not divide evenly, the leftover paise are handed out one by one, so every split adds up exactly and all balances sum to zero.
5. Each expense stores a **payer mode** and a **split mode** (single or equal, exact amounts, percentage, share ratio) together with what the user typed. One function turns any mode into exact amounts, and the form rejects totals that do not match.
6. Expenses refer to members by **id**, not by name. This is why a member can be renamed and every expense, balance and settlement updates automatically.
7. All groups are stored as JSON in the browser's localStorage and loaded when the page opens. A group is only saved once you click **Create Group**.
8. Data saved by older versions is converted automatically when the page opens, and a backup of the old data is kept once.
9. No logic function changes the group it is given: each returns a new group. The totals, balances, settlement and live hints are calculated from the group every time a screen is drawn and are never stored.
10. Each screen has an address handled by React Router (for example `#/groups/3/settlement`). The `#` is needed on GitHub Pages. Everything that comes from the address is checked before it is used, and a group or page that does not exist shows a "Not found" screen. Opening a group's address also records it as the last opened group.
11. Amounts are limited to ₹1,00,00,000, so every amount can be turned into whole paise without error.

## Project Structure

```
SplitBill/
├── react-app/
│   ├── index.html            Page, icon and description
│   ├── vite.config.js        Build and test settings (including the site address)
│   ├── package.json          Packages and commands (dev, test, lint, build)
│   ├── public/               The icon and the 404 page
│   └── src/
│       ├── main.jsx          Starts the app
│       ├── App.jsx           Holds the saved data and the routes
│       ├── index.css         Styling, themes and responsive layout
│       ├── paths.js          Addresses of the screens and how to read them
│       ├── storage.js        Reading and writing localStorage
│       ├── migrate.js        Converts data saved by older versions
│       ├── format.js         Money and sentences shown on screen
│       ├── entries.js        Turns typed numbers into entries, and the live hints
│       ├── components/       The screens and their parts
│       ├── hooks/            useTheme
│       ├── logic/            Rules and calculations (never change data in place)
│       ├── test/             Helpers for the tests (fake data, drawing the app at an address)
│       └── *.test.js(x)      The 226 tests
├── .github/workflows/        Checks the code and publishes the site
├── screenshots/              Images used in this README
├── CHANGELOG.md              What each version added
└── README.md
```

The logic never touches the page or the browser storage, so it could move from the plain version into the React version with only small changes.

## Roadmap

This is the final version of the project. Ideas that would come next:

- Export and import of data, so a group can be moved to another device
- Showing the user when saving fails, and an undo for deletes
- A proper dialog instead of `prompt` and `confirm`, and a changing page title with focus handling
- TypeScript, and expense categories with charts
- Login and syncing across devices (needs a backend)

Each new version would add its own "what I learned" and "problems at the time" notes, as before.

## Contributors

- [Vighnesh](https://github.com/Vighnesh279)
