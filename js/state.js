// The group currently open in the app.
// It is a "let" because the app switches it to another group when you open or create one.
let group = {
  name: "",
  members: [],
  expenses: []
};

// Everything that is saved: all groups, plus the id of the one opened last.
// Each group looks like { id, name, members: [{ id, name }], expenses: [...] }
const appData = {
  groups: [],
  currentGroupId: null
};

// Sample data for testing the logic in the browser console (not used by the app itself).
// Try: calculateBalances(sampleGroup)
const sampleGroup = {
  name: "Goa Trip",
  members: [
    { id: 1, name: "Rahul" },
    { id: 2, name: "Priya" },
    { id: 3, name: "Amit" },
    { id: 4, name: "Neha" }
  ],
  expenses: [
    {
      id: 101,
      description: "Villa Booking",
      amount: 8000,
      paidBy: "Rahul",
      splitBetween: ["Rahul", "Priya", "Amit", "Neha"]
    },
    {
      id: 102,
      description: "Scooter Rentals",
      amount: 1600,
      paidBy: "Priya",
      splitBetween: ["Priya", "Amit"]
    }
  ]
};