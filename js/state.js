// The group currently open in the app.
let group = {
  name: "",
  members: [],
  expenses: []
};

const appData = {
  groups: [],
  currentGroupId: null
};

// Sample data for testing the logic in the browser console (not used by the app itself).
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
      paidBy: 1,
      splitBetween: [1, 2, 3, 4]
    },
    {
      id: 102,
      description: "Scooter Rentals",
      amount: 1600,
      paidBy: 2,
      splitBetween: [2, 3]
    }
  ]
};