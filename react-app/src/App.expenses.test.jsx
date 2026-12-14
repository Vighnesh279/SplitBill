import { describe, test, expect } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderApp, readSaved } from "./test/renderApp.jsx";
import { goaTrip, saved } from "./test/fixtures.js";
import { fillExpense, addExpenseButton, expenseRow } from "./test/formHelpers.js";

function open() {
  return renderApp({ route: "/groups/1", data: saved([goaTrip()], 1) });
}

function savedExpenses() {
  return readSaved().groups[0].expenses;
}

async function choose(user, label, optionText) {
  await user.selectOptions(screen.getByLabelText(label), optionText);
}

async function typeInto(user, label, text) {
  await user.type(screen.getByLabelText(label), text);
}

async function editRow(user, pattern) {
  await user.click(within(expenseRow(pattern)).getByRole("button", { name: "Edit" }));
}

describe("Adding an expense (one payer, equal split)", function () {
  test("a valid expense reaches the list, the total and the saved data", async function () {
    const { user } = open();

    await fillExpense(user, { description: "Lunch", amount: "450", payer: "Amit" });
    await user.click(addExpenseButton());

    expect(screen.getByText(/Lunch — ₹450/)).toBeInTheDocument();
    expect(screen.getByText("₹1,950")).toBeInTheDocument();
    expect(screen.getByLabelText("Description")).toHaveValue("");
    expect(screen.getByLabelText("Amount (₹)")).toHaveValue(null);
    expect(savedExpenses()[2]).toEqual({
      id: 3,
      description: "Lunch",
      amount: 450,
      payerMode: "single",
      payers: [{ id: 3 }],
      splitMode: "equal",
      splits: [{ id: 1 }, { id: 2 }, { id: 3 }]
    });
  });

  test("an unticked member is left out of the split", async function () {
    const { user } = open();

    await fillExpense(user, { description: "Lunch", amount: "450", payer: "Amit" });
    await user.click(screen.getByRole("checkbox", { name: "Priya" }));
    expect(screen.getByRole("checkbox", { name: "Priya" })).not.toBeChecked();
    await user.click(addExpenseButton());

    expect(
      screen.getByText(/Lunch — ₹450 \(paid by Amit, split between Rahul, Amit\)/)
    ).toBeInTheDocument();
    expect(savedExpenses()[2].splits).toEqual([{ id: 1 }, { id: 3 }]);
  });

  test.each([
    ["no description", { amount: "100", payer: "Rahul" }, [], "Description is required."],
    ["amount 0", { description: "x", amount: "0", payer: "Rahul" }, [], "Amount must be a number greater than 0."],
    ["no amount", { description: "x", payer: "Rahul" }, [], "Amount must be a number greater than 0."],
    ["three decimal places", { description: "x", amount: "10.005", payer: "Rahul" }, [], "Amount can have at most 2 decimal places."],
    ["no payer", { description: "x", amount: "100" }, [], "Payer is required."],
    [
      "nobody ticked",
      { description: "x", amount: "100", payer: "Rahul" },
      ["Rahul", "Priya", "Amit"],
      "Expense must be split between at least one member."
    ]
  ])("%s is refused and nothing is added", async function (name, fields, untick, message) {
    const { user } = open();

    await fillExpense(user, fields);
    for (const person of untick) {
      await user.click(screen.getByRole("checkbox", { name: person }));
    }
    await user.click(addExpenseButton());

    expect(screen.getByText(message)).toBeInTheDocument();
    expect(savedExpenses()).toHaveLength(2);
  });
});

describe("Paid by options", function () {
  test("exact amounts: the hint follows the typing, a wrong total is refused, a right one is saved", async function () {
    const { user } = open();

    await fillExpense(user, { description: "Dinner 2", amount: "1200" });
    await choose(user, "Paid by", "Exact amounts");
    expect(screen.queryByLabelText("Who paid")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Amount for Rahul")).toHaveAttribute("placeholder", "₹");

    await typeInto(user, "Amount for Rahul", "800");
    await typeInto(user, "Amount for Priya", "300");
    expect(screen.getByText("Entered: ₹1,100 of ₹1,200")).toBeInTheDocument();

    await user.click(addExpenseButton());
    expect(
      screen.getByText("Paid by: The amounts add up to ₹1,100, but the expense is ₹1,200.")
    ).toBeInTheDocument();
    expect(savedExpenses()).toHaveLength(2);

    await user.clear(screen.getByLabelText("Amount for Priya"));
    await typeInto(user, "Amount for Priya", "400");
    expect(screen.getByText("Entered: ₹1,200 of ₹1,200")).toBeInTheDocument();

    await user.click(addExpenseButton());
    const added = savedExpenses()[2];
    expect(added.payerMode).toBe("exact");
    expect(added.payers).toEqual([{ id: 1, value: 800 }, { id: 2, value: 400 }]);
    expect(screen.getByLabelText("Paid by")).toHaveValue("single"); // the form started again
  });

  test("percentage: the hint shows the total against 100", async function () {
    const { user } = open();

    await choose(user, "Paid by", "Percentage");
    expect(screen.getByLabelText("Amount for Rahul")).toHaveAttribute("placeholder", "%");
    await typeInto(user, "Amount for Rahul", "50");
    await typeInto(user, "Amount for Priya", "30");

    expect(screen.getByText("Entered: 80% of 100%")).toBeInTheDocument();
  });

  test("share ratio: the hint counts the shares", async function () {
    const { user } = open();

    await choose(user, "Paid by", "Share ratio");
    expect(screen.getByLabelText("Amount for Rahul")).toHaveAttribute("placeholder", "shares");
    await typeInto(user, "Amount for Rahul", "2");
    await typeInto(user, "Amount for Priya", "1");

    expect(
      screen.getByText("Total shares: 3. Leave blank for anyone who did not pay.")
    ).toBeInTheDocument();
  });

  test("choosing One person again brings the payer dropdown back", async function () {
    const { user } = open();

    await choose(user, "Paid by", "Exact amounts");
    await choose(user, "Paid by", "One person");

    expect(screen.getByLabelText("Who paid")).toBeInTheDocument();
    expect(screen.queryByLabelText("Amount for Rahul")).not.toBeInTheDocument();
  });
});

describe("Split between options", function () {
  test("share ratio: the tick boxes go away and the hint counts the shares", async function () {
    const { user } = open();

    await fillExpense(user, { description: "Cab 2", amount: "1000", payer: "Rahul" });
    await choose(user, "Split between", "Share ratio");
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();

    await typeInto(user, "Share for Rahul", "2");
    await typeInto(user, "Share for Priya", "1");
    await typeInto(user, "Share for Amit", "1");
    expect(
      screen.getByText("Total shares: 4. Leave blank for anyone who is not part of it.")
    ).toBeInTheDocument();

    await user.click(addExpenseButton());
    expect(expenseRow(/Cab 2 — ₹1,000/)).toHaveTextContent(
      "split between Rahul ×2, Priya ×1, Amit ×1"
    );
  });

  test("a custom split with nothing typed is refused", async function () {
    const { user } = open();

    await fillExpense(user, { description: "x", amount: "100", payer: "Rahul" });
    await choose(user, "Split between", "Percentage");
    await user.click(addExpenseButton());

    expect(
      screen.getByText("Expense must be split between at least one member.")
    ).toBeInTheDocument();
  });

  test("a negative value is refused", async function () {
    const { user } = open();

    await fillExpense(user, { description: "x", amount: "100", payer: "Rahul" });
    await choose(user, "Split between", "Exact amounts");
    await typeInto(user, "Share for Rahul", "-5");
    await user.click(addExpenseButton());

    expect(screen.getByText("Every value must be a number greater than 0.")).toBeInTheDocument();
  });

  test("percentages that do not add up to 100 are refused", async function () {
    const { user } = open();

    await fillExpense(user, { description: "x", amount: "100", payer: "Rahul" });
    await choose(user, "Split between", "Percentage");
    await typeInto(user, "Share for Rahul", "50");
    await typeInto(user, "Share for Priya", "30");
    await user.click(addExpenseButton());

    expect(
      screen.getByText("Split: The percentages add up to 80%, but they must add up to 100%.")
    ).toBeInTheDocument();
  });

  test("both options can be combined", async function () {
    const { user } = open();

    await fillExpense(user, { description: "Trip", amount: "1200" });
    await choose(user, "Paid by", "Exact amounts");
    await typeInto(user, "Amount for Rahul", "800");
    await typeInto(user, "Amount for Priya", "400");
    await choose(user, "Split between", "Share ratio");
    await typeInto(user, "Share for Rahul", "2");
    await typeInto(user, "Share for Priya", "1");
    await typeInto(user, "Share for Amit", "1");
    await user.click(addExpenseButton());

    expect(savedExpenses()[2]).toMatchObject({
      payerMode: "exact",
      payers: [{ id: 1, value: 800 }, { id: 2, value: 400 }],
      splitMode: "shares",
      splits: [{ id: 1, value: 2 }, { id: 2, value: 1 }, { id: 3, value: 1 }]
    });
  });
});

describe("Editing an expense", function () {
  test("a simple expense opens filled in, is changed, and keeps its place", async function () {
    const { user } = open();

    await editRow(user, /Cab — ₹300/);

    expect(screen.getByRole("heading", { name: "Edit Expense" })).toBeInTheDocument();
    expect(screen.getByLabelText("Description")).toHaveValue("Cab");
    expect(screen.getByLabelText("Amount (₹)")).toHaveValue(300);
    expect(screen.getByLabelText("Who paid")).toHaveValue("3");
    expect(expenseRow(/Cab — ₹300/)).toHaveClass("editing");

    await user.clear(screen.getByLabelText("Amount (₹)"));
    await typeInto(user, "Amount (₹)", "360");
    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(screen.getByText(/Cab — ₹360/)).toBeInTheDocument();
    expect(screen.getByText("₹1,560")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Add Expense" })).toBeInTheDocument();
    expect(savedExpenses().map(e => e.id)).toEqual([1, 2]);
    expect(savedExpenses()[1].amount).toBe(360);
  });

  test("an expense with custom options opens with those options and numbers", async function () {
    const { user } = open();

    await editRow(user, /Dinner — ₹1,200/);

    expect(screen.getByLabelText("Paid by")).toHaveValue("exact");
    expect(screen.getByLabelText("Amount for Rahul")).toHaveValue(800);
    expect(screen.getByLabelText("Amount for Priya")).toHaveValue(400);
    expect(screen.getByLabelText("Amount for Amit")).toHaveValue(null);
    expect(screen.getByText("Entered: ₹1,200 of ₹1,200")).toBeInTheDocument();

    expect(screen.getByLabelText("Split between")).toHaveValue("shares");
    expect(screen.getByLabelText("Share for Rahul")).toHaveValue(2);
    expect(screen.getByLabelText("Share for Priya")).toHaveValue(1);
    expect(screen.getByLabelText("Share for Amit")).toHaveValue(1);
    expect(
      screen.getByText("Total shares: 4. Leave blank for anyone who is not part of it.")
    ).toBeInTheDocument();
  });

  test("saving without changing anything leaves the expense exactly as it was", async function () {
    const { user } = open();

    await editRow(user, /Dinner — ₹1,200/);
    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(savedExpenses()[0]).toEqual(goaTrip().expenses[0]);
  });

  test("switching an edited expense back to an equal split ticks everyone", async function () {
    const { user } = open();

    await editRow(user, /Dinner — ₹1,200/);
    await choose(user, "Split between", "Equally");

    for (const box of screen.getAllByRole("checkbox")) {
      expect(box).toBeChecked();
    }
  });

  test("Cancel empties the form and changes nothing", async function () {
    const { user } = open();

    await editRow(user, /Cab — ₹300/);
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.getByRole("heading", { name: "Add Expense" })).toBeInTheDocument();
    expect(screen.getByLabelText("Description")).toHaveValue("");
    expect(expenseRow(/Cab — ₹300/)).not.toHaveClass("editing");
  });

  test("deleting the expense being edited resets the form", async function () {
    const { user } = open();

    await editRow(user, /Cab — ₹300/);
    await user.click(within(expenseRow(/Cab — ₹300/)).getByRole("button", { name: "Delete" }));

    expect(screen.queryByText(/Cab — ₹300/)).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Add Expense" })).toBeInTheDocument();
    expect(screen.getByLabelText("Description")).toHaveValue("");
    expect(savedExpenses()).toHaveLength(1);
  });
});

describe("Deleting an expense", function () {
  test("it leaves the list, the total and the saved data", async function () {
    const { user } = open();

    await user.click(within(expenseRow(/Dinner — ₹1,200/)).getByRole("button", { name: "Delete" }));

    expect(screen.queryByText(/Dinner — ₹1,200/)).not.toBeInTheDocument();
    expect(screen.getByText("₹300")).toBeInTheDocument();
    expect(savedExpenses().map(e => e.id)).toEqual([2]);
  });
});