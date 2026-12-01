# SplitBill

A simple web app that helps a group of friends split shared expenses and see who owes whom.

**Live demo:** [https://vighnesh279.github.io/SplitBill/](https://vighnesh279.github.io/SplitBill/)

## About

SplitBill takes the expenses a group has shared and works out each person's balance. It then generates a short list of payments that settles everyone up. It runs entirely in the browser, with no server, database or login.

Example: four friends go out for dinner. Rahul paid ₹1,200 and the others paid nothing. SplitBill shows that Arjun, Priya and Sneha each owe Rahul ₹300.

## Features

- Create a group and add members (duplicate names are blocked)
- Add expenses with a description, amount, payer and participants
- Equal split between the selected participants
- Dashboard with the group name, total expenses and expense list
- Delete an expense, with balances updating immediately
- Balance for every member (gets back / owes / settled)
- Settlement list showing who pays whom, using as few payments as practical
- Input validation with clear error messages
- Responsive layout that works on phones

## Screenshots

![alt text](image.png)

## Tech Stack

- HTML
- CSS
- JavaScript (no frameworks or libraries)
- Git and GitHub

## How to Run

1. Clone the repository:
   ```
   git clone https://github.com/Vighnesh279/SplitBill.git
   ```
2. Open the project folder.
3. Open `index.html` in any modern browser. No installation or build step is needed.

## How It Works

1. **Balance** for each person = amount they paid − their share of every expense they took part in.
2. A positive balance means the person should receive money. A negative balance means they should pay.
3. **Settlement** repeatedly matches the person who owes the most with the person who is owed the most. The transfer is the smaller of the two amounts. This continues until everyone is at zero.
4. Amounts are rounded to 2 decimal places, so a difference of 1 paisa can appear when a bill does not divide evenly.

## Project Structure

```
splitbill/
├── index.html      Page structure
├── css/
│   └── style.css   Styling and responsive layout
├── js/
│   ├── state.js    Data structures (group, members, expenses)
│   ├── logic.js    Calculations: validation, balances, settlements
│   └── ui.js       Reads input, calls the logic, updates the page
└── README.md
```

The logic in `logic.js` never touches the page. This keeps it reusable if the interface is later rebuilt (for example in React).

## Contributors

- [Vighnesh](https://github.com/Vighnesh279)

## Future Improvements

- Save data with localStorage
- Create Group flow and separate screens (Home, Setup, Dashboard, Settlement)
- Multiple groups per user
- Multiple payers for a single expense
- Custom (unequal) split amounts
- Expense categories, dark mode and charts
- Login and registration (needs a backend)
- Rebuild the interface in React