# Changelog

## v6.0

- The final version: only the React app is published; the plain versions (v1.0 to v4.1) stay in Git and can be opened from their tags
- Tests for every screen and route, drawn like a user would use them (226 tests in total)
- Amounts and number-box values are limited to ₹1,00,00,000, which fixes broken balances for absurdly large numbers
- Own icon, page description, footer with a privacy note, and a 404 page
- Long names wrap instead of pushing the page sideways
- Removed starter files, unused code and dead styles, and shared one test helper
- The workflow publishes `react-app/dist` directly (the old step copied a folder that no longer exists)

## v5.1

- React version: every screen has its own address (React Router with `HashRouter`), so the Back button works, a refresh keeps your place, and links can be opened in a new tab
- Navigation uses links instead of buttons; a "Not found" screen covers unknown addresses and missing groups
- The last opened group is remembered also when a group is opened from an address
- `paths.js` holds the address rules as pure functions, with tests
- GitHub Pages is now published by the workflow (the setting was still on "Deploy from a branch" when v5.0 was tagged, so the React app only went live during this version)

## v5.0

- The app rebuilt in React with Vite, in `react-app/`; the plain version stays in `plain-js/`
- Logic functions no longer change the group they are given: they return a new group (tests with frozen objects prove it)
- Payer and split options use one shared component instead of duplicated code
- Data saved by v1 to v4 is converted automatically, with a backup kept before the first save
- Saving happens in one place, after every change
- GitHub Actions lints, tests and builds the React app on every pull request, and publishes the React app with the plain version on GitHub Pages
- The root `index.html` redirect was removed; the React app is now the front page and the plain version is at `/plain-js/`

## v4.1

- Rules about members (names, duplicates, rename, removal) moved from the page code into `logic.js`
- Mode names and storage keys gathered in `constants.js`
- Settlement now works in whole paise (fixes a bug where a balance of exactly 1 paisa was skipped)
- Automated test page (`tests.html`)

## v4.0

- Multiple payers: "Paid by" can be one person, exact amounts, percentages or share ratio
- Custom splits: "Split between" can be equal, exact amounts, percentages or share ratio
- Money is calculated in whole paise, so splits always add up exactly and balances sum to zero
- Copy the settlement as text from the Settlement screen
- Dark mode with a saved preference (follows the device setting on the first visit)
- Saved data is migrated automatically to the new expense format, with a one-time backup

## v3.0

- Expenses now store member ids instead of names (saved data is migrated automatically, with a one-time backup)
- Members can be renamed from the Dashboard
- Expenses can be edited with the Add Expense form
- Validation shared between adding and editing an expense

## v2.0

- Data saved in the browser with localStorage
- Separate screens: My Groups, Create Group, Dashboard and Settlement
- Multiple groups
- Members can be added several at a time with commas
- Members can be added and removed from the Dashboard

## v1.0

- First working version: group with members, expenses, equal split, balances, settlement, validation and responsive layout