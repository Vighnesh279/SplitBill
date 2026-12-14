import { describe, test, expect, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderApp, readSaved } from "./test/renderApp.jsx";
import { goaTrip, weekend, saved } from "./test/fixtures.js";
import { expenseRow } from "./test/formHelpers.js";

function open(group = goaTrip()) {
  return renderApp({ route: "/groups/" + group.id, data: saved([group], group.id) });
}

// Goa Trip plus a member who is in no expense
function groupWithSpare() {
  const group = goaTrip();
  group.members.push({ id: 4, name: "Neha" });
  return group;
}

async function addMembers(user, text) {
  await user.type(screen.getByLabelText("Add members"), text);
  await user.click(screen.getByRole("button", { name: "Add" }));
}

describe("Adding members on the Dashboard", function () {
  test("commas add several members at once, and the input is emptied", async function () {
    const { user } = open();

    await addMembers(user, "Neha, Karan");

    expect(screen.getByRole("button", { name: "Remove Neha" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove Karan" })).toBeInTheDocument();
    expect(screen.getByLabelText("Add members")).toHaveValue("");
    expect(readSaved().groups[0].members.map(m => m.name)).toEqual([
      "Rahul", "Priya", "Amit", "Neha", "Karan"
    ]);
  });

  test("the Enter key adds too", async function () {
    const { user } = open();

    await user.type(screen.getByLabelText("Add members"), "Neha{Enter}");

    expect(screen.getByRole("button", { name: "Remove Neha" })).toBeInTheDocument();
  });

  test("a name that already exists is refused (any capitals)", async function () {
    const { user } = open();

    await addMembers(user, "rahul");

    expect(screen.getByText("rahul already exists.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove rahul" })).not.toBeInTheDocument();
    expect(readSaved().groups[0].members).toHaveLength(3);
  });

  test("a name over 30 characters is refused", async function () {
    const { user } = open();

    await addMembers(user, "x".repeat(31));

    expect(screen.getByText(/is too long \(maximum 30 characters\)/)).toBeInTheDocument();
    expect(readSaved().groups[0].members).toHaveLength(3);
  });

  test("an empty entry is refused", async function () {
    const { user } = open();

    await user.click(screen.getByRole("button", { name: "Add" }));

    expect(screen.getByText("Name is required.")).toBeInTheDocument();
  });

  test("a new member is ticked in the expense form and offered as a payer", async function () {
    const { user } = open();

    await addMembers(user, "Neha");

    expect(screen.getByRole("checkbox", { name: "Neha" })).toBeChecked();
    expect(
      within(screen.getByLabelText("Who paid")).getByRole("option", { name: "Neha" })
    ).toBeInTheDocument();
  });
});

describe("Renaming members", function () {
  test("a new name shows everywhere and is saved", async function () {
    const promptSpy = vi.spyOn(window, "prompt").mockReturnValue("Rahul Sharma");
    const { user } = open();

    await user.click(screen.getByRole("button", { name: "Rename Rahul" }));

    expect(promptSpy).toHaveBeenCalledWith("Rename Rahul to:", "Rahul");
    expect(screen.getByRole("button", { name: "Remove Rahul Sharma" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Rahul Sharma" })).toBeInTheDocument();
    expect(screen.getByText(/paid by Rahul Sharma ₹800/)).toBeInTheDocument();
    expect(readSaved().groups[0].members[0]).toEqual({ id: 1, name: "Rahul Sharma" });
  });

  test("cancelling the question changes nothing", async function () {
    vi.spyOn(window, "prompt").mockReturnValue(null);
    const { user } = open();

    await user.click(screen.getByRole("button", { name: "Rename Rahul" }));

    expect(screen.getByRole("button", { name: "Remove Rahul" })).toBeInTheDocument();
  });

  test("another member's name is refused", async function () {
    vi.spyOn(window, "prompt").mockReturnValue("priya");
    const { user } = open();

    await user.click(screen.getByRole("button", { name: "Rename Rahul" }));

    expect(screen.getByText("priya already exists.")).toBeInTheDocument();
    expect(readSaved().groups[0].members[0].name).toBe("Rahul");
  });

  test("an empty name is refused", async function () {
    vi.spyOn(window, "prompt").mockReturnValue("   ");
    const { user } = open();

    await user.click(screen.getByRole("button", { name: "Rename Rahul" }));

    expect(screen.getByText("Name is required.")).toBeInTheDocument();
  });
});

describe("Removing members", function () {
  test("a member who is part of an expense cannot be removed", async function () {
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    const { user } = open();

    await user.click(screen.getByRole("button", { name: "Remove Rahul" }));

    expect(
      screen.getByText("Rahul is part of an expense. Delete those expenses first.")
    ).toBeInTheDocument();
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(readSaved().groups[0].members).toHaveLength(3);
  });

  test("confirming removes a member who is in no expense", async function () {
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    const { user } = open(groupWithSpare());

    await user.click(screen.getByRole("button", { name: "Remove Neha" }));

    expect(confirmSpy).toHaveBeenCalledWith("Remove Neha from this group?");
    expect(screen.queryByRole("button", { name: "Remove Neha" })).not.toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: "Neha" })).not.toBeInTheDocument();
    expect(readSaved().groups[0].members).toHaveLength(3);
  });

  test("declining the question keeps the member", async function () {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    const { user } = open(groupWithSpare());

    await user.click(screen.getByRole("button", { name: "Remove Neha" }));

    expect(screen.getByRole("button", { name: "Remove Neha" })).toBeInTheDocument();
    expect(readSaved().groups[0].members).toHaveLength(4);
  });

  test("a group keeps at least two members", async function () {
    const { user } = renderApp({ route: "/groups/2", data: saved([weekend()], 2) });

    await user.click(screen.getByRole("button", { name: "Remove Asha" }));

    expect(screen.getByText("A group needs at least 2 members.")).toBeInTheDocument();
  });
});

describe("Members are locked while an expense is being edited", function () {
  async function startEditingCab(user) {
    const row = expenseRow(/Cab — ₹300/);
    await user.click(within(row).getByRole("button", { name: "Edit" }));
  }

  test("adding, renaming and removing are all refused", async function () {
    const promptSpy = vi.spyOn(window, "prompt").mockReturnValue("Other");
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    const { user } = open(groupWithSpare());
    const message = "Save or cancel the expense edit first.";

    await startEditingCab(user);

    await addMembers(user, "Karan");
    expect(screen.getByText(message)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove Karan" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Rename Neha" }));
    expect(promptSpy).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Remove Neha" }));
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(readSaved().groups[0].members).toHaveLength(4);
  });

  test("cancelling the edit unlocks them", async function () {
    const { user } = open();

    await startEditingCab(user);
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await addMembers(user, "Karan");

    expect(screen.getByRole("button", { name: "Remove Karan" })).toBeInTheDocument();
  });
});