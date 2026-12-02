// 1. Live application state (starts empty, populated via the UI)
let group = {
  name: "",
  members: [],
  expenses: []
};

// All saved groups, plus the one that was open last
const appData = {
  groups: [],
  currentGroupId: null
};

// 2. Sample group for testing calculation and rendering logic before the UI is built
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