import { MODE_SINGLE, MODE_EQUAL, MODE_EXACT, MODE_SHARES } from "../logic/constants.js";

// Functions, not constants: every test gets its own fresh copy
export function goaTrip() {
  return {
    id: 1,
    name: "Goa Trip",
    members: [
      { id: 1, name: "Rahul" },
      { id: 2, name: "Priya" },
      { id: 3, name: "Amit" }
    ],
    expenses: [
      {
        id: 1,
        description: "Dinner",
        amount: 1200,
        payerMode: MODE_EXACT,
        payers: [{ id: 1, value: 800 }, { id: 2, value: 400 }],
        splitMode: MODE_SHARES,
        splits: [{ id: 1, value: 2 }, { id: 2, value: 1 }, { id: 3, value: 1 }]
      },
      {
        id: 2,
        description: "Cab",
        amount: 300,
        payerMode: MODE_SINGLE,
        payers: [{ id: 3 }],
        splitMode: MODE_EQUAL,
        splits: [{ id: 1 }, { id: 2 }, { id: 3 }]
      }
    ]
  };
}

export function weekend() {
  return {
    id: 2,
    name: "Weekend",
    members: [
      { id: 1, name: "Asha" },
      { id: 2, name: "Ben" }
    ],
    expenses: []
  };
}

// The shape that is stored in localStorage
export function saved(groups, currentGroupId = null) {
  return { groups: groups, currentGroupId: currentGroupId };
}