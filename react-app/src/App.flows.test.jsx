import { describe, test, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderApp, currentPath, readSaved } from "./test/renderApp.jsx";
import { goaTrip, weekend, saved } from "./test/fixtures.js";
import { THEME_KEY } from "./logic/constants.js";

describe("Moving between screens", function () {
  test("Open on My Groups shows that group's Dashboard", async function () {
    const { user } = renderApp({ route: "/groups", data: saved([goaTrip(), weekend()]) });

    await user.click(screen.getAllByRole("link", { name: "Open" })[1]);

    expect(await screen.findByRole("heading", { name: "Weekend" })).toBeInTheDocument();
    expect(currentPath()).toBe("/groups/2");
  });

  test("View Settlement and then the Back link", async function () {
    const { user } = renderApp({ route: "/groups/1", data: saved([goaTrip()], 1) });

    await user.click(screen.getByRole("link", { name: "View Settlement" }));
    expect(await screen.findByRole("heading", { name: "Balances" })).toBeInTheDocument();
    expect(currentPath()).toBe("/groups/1/settlement");

    await user.click(screen.getByRole("link", { name: "← Back" }));
    expect(await screen.findByRole("heading", { name: "Goa Trip" })).toBeInTheDocument();
    expect(currentPath()).toBe("/groups/1");
  });

  test("the browser's Back button returns from the settlement", async function () {
    const { user } = renderApp({ route: "/groups/1", data: saved([goaTrip()], 1) });

    await user.click(screen.getByRole("link", { name: "View Settlement" }));
    await screen.findByRole("heading", { name: "Balances" });

    await user.click(screen.getByTestId("history-back"));

    expect(await screen.findByRole("heading", { name: "Goa Trip" })).toBeInTheDocument();
    expect(currentPath()).toBe("/groups/1");
  });

  test("the My Groups link on the Dashboard goes to the list", async function () {
    const { user } = renderApp({ route: "/groups/1", data: saved([goaTrip()], 1) });

    await user.click(screen.getByRole("link", { name: "My Groups" }));

    expect(await screen.findByRole("heading", { name: "My Groups" })).toBeInTheDocument();
    expect(currentPath()).toBe("/groups");
  });

  test("the SplitBill title goes to the start screen", async function () {
    const { user } = renderApp({
      route: "/groups",
      data: saved([goaTrip(), weekend()], 1)
    });

    await user.click(screen.getByRole("link", { name: "SplitBill" }));

    expect(await screen.findByRole("heading", { name: "Goa Trip" })).toBeInTheDocument();
    expect(currentPath()).toBe("/groups/1");
  });

  test("opening a group from its address makes it the last opened group", async function () {
    const { user } = renderApp({
      route: "/groups/2",
      data: saved([goaTrip(), weekend()], 1)
    });

    await user.click(screen.getByRole("link", { name: "SplitBill" }));

    expect(await screen.findByRole("heading", { name: "Weekend" })).toBeInTheDocument();
    expect(currentPath()).toBe("/groups/2");
  });
});

describe("Creating a group", function () {
  test("a group needs a name", async function () {
    const { user } = renderApp({ route: "/new" });

    await user.click(screen.getByRole("button", { name: "Create Group" }));

    expect(screen.getByText("Group name is required.")).toBeInTheDocument();
    expect(currentPath()).toBe("/new");
  });

  test("a group needs at least two members", async function () {
    const { user } = renderApp({ route: "/new" });

    await user.type(screen.getByLabelText("Group name"), "Hill Trip");
    await user.type(screen.getByLabelText("Add member"), "Rahul");
    await user.click(screen.getByRole("button", { name: "Add Member" }));
    await user.click(screen.getByRole("button", { name: "Create Group" }));

    expect(screen.getByText("Add at least 2 members.")).toBeInTheDocument();
    expect(currentPath()).toBe("/new");
  });

  test("the Enter key adds several members separated by commas", async function () {
    const { user } = renderApp({ route: "/new" });

    await user.type(screen.getByLabelText("Add member"), "Rahul, Priya{Enter}");

    expect(screen.getByRole("button", { name: "Remove Rahul" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove Priya" })).toBeInTheDocument();
    expect(screen.getByLabelText("Add member")).toHaveValue("");
  });

  test("a duplicate name is refused and nobody is added", async function () {
    const { user } = renderApp({ route: "/new" });

    await user.type(screen.getByLabelText("Add member"), "A, a{Enter}");

    expect(screen.getByText("a already exists.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove A" })).not.toBeInTheDocument();
  });

  test("the ✕ button removes a member from the draft", async function () {
    const { user } = renderApp({ route: "/new" });

    await user.type(screen.getByLabelText("Add member"), "A, B, C{Enter}");
    await user.click(screen.getByRole("button", { name: "Remove B" }));

    expect(screen.queryByRole("button", { name: "Remove B" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove A" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove C" })).toBeInTheDocument();
  });

  test("creating a group opens its Dashboard and saves it", async function () {
    const { user } = renderApp({ route: "/new" });

    await user.type(screen.getByLabelText("Group name"), "Hill Trip");
    await user.type(screen.getByLabelText("Add member"), "Rahul, Priya");
    await user.click(screen.getByRole("button", { name: "Add Member" }));
    await user.click(screen.getByRole("button", { name: "Create Group" }));

    expect(await screen.findByRole("heading", { name: "Hill Trip" })).toBeInTheDocument();
    expect(currentPath()).toBe("/groups/1");

    const data = readSaved();
    expect(data.currentGroupId).toBe(1);
    expect(data.groups).toHaveLength(1);
    expect(data.groups[0].name).toBe("Hill Trip");
    expect(data.groups[0].members.map(member => member.name)).toEqual(["Rahul", "Priya"]);
  });

  test("Cancel goes back to the list and adds nothing", async function () {
    const { user } = renderApp({ route: "/new", data: saved([goaTrip()], 1) });

    await user.type(screen.getByLabelText("Group name"), "Never created");
    await user.click(screen.getByRole("link", { name: "Cancel" }));

    expect(await screen.findByRole("heading", { name: "My Groups" })).toBeInTheDocument();
    expect(screen.queryByText(/Never created/)).not.toBeInTheDocument();
    expect(readSaved().groups).toHaveLength(1);
  });
});

describe("Deleting a group", function () {
  test("confirming removes the group and saves", async function () {
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    const { user } = renderApp({
      route: "/groups",
      data: saved([goaTrip(), weekend()], 1)
    });

    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]);

    expect(confirmSpy).toHaveBeenCalledWith('Delete "Goa Trip" and all its expenses?');
    expect(screen.queryByText("Goa Trip — 3 members")).not.toBeInTheDocument();
    expect(screen.getByText("Weekend — 2 members")).toBeInTheDocument();
    expect(readSaved().groups).toHaveLength(1);
    expect(readSaved().currentGroupId).toBeNull();
  });

  test("cancelling the question keeps the group", async function () {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    const { user } = renderApp({
      route: "/groups",
      data: saved([goaTrip(), weekend()], 1)
    });

    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]);

    expect(screen.getByText("Goa Trip — 3 members")).toBeInTheDocument();
    expect(readSaved().groups).toHaveLength(2);
  });
});

describe("The Dashboard stays alive while the settlement shows", function () {
  test("what was typed in the expense form is still there after a visit to the settlement", async function () {
    const { user } = renderApp({ route: "/groups/1", data: saved([goaTrip()], 1) });

    const description = screen.getByLabelText("Description");
    await user.type(description, "Lunch");

    await user.click(screen.getByRole("link", { name: "View Settlement" }));
    expect(await screen.findByRole("heading", { name: "Balances" })).toBeInTheDocument();
    expect(description.closest("[hidden]")).not.toBeNull(); // hidden, not removed

    await user.click(screen.getByRole("link", { name: "← Back" }));
    expect(await screen.findByRole("heading", { name: "Goa Trip" })).toBeInTheDocument();

    const after = screen.getByLabelText("Description");
    expect(after).toBe(description); // the very same box, never rebuilt
    expect(after).toHaveValue("Lunch");
  });
});

describe("Theme", function () {
  test("the toggle switches the theme and remembers the choice", async function () {
    const { user } = renderApp({ route: "/groups", data: saved([goaTrip()]) });

    await user.click(screen.getByRole("button", { name: "Switch to dark mode" }));

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem(THEME_KEY)).toBe("dark");
    expect(screen.getByRole("button", { name: "Switch to light mode" })).toBeInTheDocument();
  });
});
