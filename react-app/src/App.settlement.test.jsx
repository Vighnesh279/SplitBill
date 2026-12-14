import { describe, test, expect, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { renderApp } from "./test/renderApp.jsx";
import { goaTrip, weekend, saved } from "./test/fixtures.js";
import { fillExpense, addExpenseButton } from "./test/formHelpers.js";
import { MODE_SINGLE, MODE_EQUAL } from "./logic/constants.js";

// jsdom has no clipboard. This installs a fake one, after renderApp has drawn
// the app, and returns it so a test can see what the app asked it to write.
function fakeClipboard(writeText) {
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText: writeText },
    configurable: true
  });
  return writeText;
}

function copyButton() {
  return screen.getByRole("button", { name: "Copy settlement" });
}

describe("Balances and payments", function () {
  test("a group with no expenses is settled", function () {
    renderApp({ route: "/groups/2/settlement", data: saved([weekend()], 2) });

    expect(screen.getByText("Asha is settled")).toBeInTheDocument();
    expect(screen.getByText("Ben is settled")).toBeInTheDocument();
    expect(screen.getByText("All settled up!")).toBeInTheDocument();
  });

  test("a balance of one paisa is not lost", function () {
    const group = weekend();
    group.expenses = [
      {
        id: 1,
        description: "Chewing gum",
        amount: 0.01,
        payerMode: MODE_SINGLE,
        payers: [{ id: 2 }],
        splitMode: MODE_EQUAL,
        splits: [{ id: 1 }, { id: 2 }]
      }
    ];
    renderApp({ route: "/groups/2/settlement", data: saved([group], 2) });

    expect(screen.getByText("Asha owes ₹0.01")).toBeInTheDocument();
    expect(screen.getByText("Asha pays Ben ₹0.01")).toBeInTheDocument();
    expect(screen.queryByText("All settled up!")).not.toBeInTheDocument();
  });

  test("an expense added on the Dashboard changes the settlement", async function () {
    const { user } = renderApp({ route: "/groups/1", data: saved([goaTrip()], 1) });

    await fillExpense(user, { description: "Lunch", amount: "300", payer: "Rahul" });
    await user.click(addExpenseButton());
    await user.click(screen.getByRole("link", { name: "View Settlement" }));

    expect(await screen.findByText("Rahul gets back ₹300")).toBeInTheDocument();
    expect(screen.getByText("Priya owes ₹100")).toBeInTheDocument();
    expect(screen.getByText("Amit owes ₹200")).toBeInTheDocument();
    expect(screen.getByText("Amit pays Rahul ₹200")).toBeInTheDocument();
    expect(screen.getByText("Priya pays Rahul ₹100")).toBeInTheDocument();
  });
});

describe("Copy settlement", function () {
  test("the text is written to the clipboard and Copied! shows", async function () {
    const { user } = renderApp({ route: "/groups/1/settlement", data: saved([goaTrip()], 1) });
    const writeText = fakeClipboard(vi.fn().mockResolvedValue(undefined));

    await user.click(copyButton());

    expect(await screen.findByText("Copied!")).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith("SplitBill: Goa Trip\n\nAmit pays Rahul ₹100");
  });

  test("a settled group copies a short message", async function () {
    const { user } = renderApp({ route: "/groups/2/settlement", data: saved([weekend()], 2) });
    const writeText = fakeClipboard(vi.fn().mockResolvedValue(undefined));

    await user.click(copyButton());

    await screen.findByText("Copied!");
    expect(writeText).toHaveBeenCalledWith("SplitBill: Weekend\n\nAll settled up!");
  });

  test("when the browser refuses, the user is told", async function () {
    const { user } = renderApp({ route: "/groups/1/settlement", data: saved([goaTrip()], 1) });
    fakeClipboard(vi.fn().mockRejectedValue(new Error("blocked")));

    await user.click(copyButton());

    expect(
      await screen.findByText("Could not copy. Please select the text manually.")
    ).toBeInTheDocument();
    expect(screen.queryByText("Copied!")).not.toBeInTheDocument();
  });

  test("the Copied! message disappears by itself (this test waits about 2.5 seconds)", async function () {
    const { user } = renderApp({ route: "/groups/1/settlement", data: saved([goaTrip()], 1) });
    fakeClipboard(vi.fn().mockResolvedValue(undefined));

    await user.click(copyButton());
    expect(await screen.findByText("Copied!")).toBeInTheDocument();

    await waitFor(
      function () {
        expect(screen.queryByText("Copied!")).not.toBeInTheDocument();
      },
      { timeout: 4000 }
    );
  });
});