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
      payerMode: MODE_SINGLE,
      payers: [{ id: 1 }],
      splitMode: MODE_EQUAL,
      splits: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }]
    },
    {
      id: 102,
      description: "Scooter Rentals",
      amount: 1600,
      payerMode: "single",
      payers: [{ id: 2 }],
      splitMode: "equal",
      splits: [{ id: 2 }, { id: 3 }]
    }
  ]
};