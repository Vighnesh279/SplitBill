import { describe, test, expect } from "vitest";
import { screen } from "@testing-library/react";
import { renderApp, currentPath } from "./test/renderApp.jsx";
import { goaTrip, weekend, saved } from "./test/fixtures.js";

describe("Where the app starts (the / address)", function () {
  test("with no groups it opens Create Group", async function () {
    renderApp({ route: "/" });

    expect(await screen.findByRole("heading", { name: "Create Group" })).toBeInTheDocument();
    expect(currentPath()).toBe("/new");
  });

  test("with a last opened group it opens that group", async function () {
    renderApp({ route: "/", data: saved([goaTrip(), weekend()], 2) });

    expect(await screen.findByRole("heading", { name: "Weekend" })).toBeInTheDocument();
    expect(currentPath()).toBe("/groups/2");
  });

  test("with groups but no last opened one it opens My Groups", async function () {
    renderApp({ route: "/", data: saved([goaTrip()], null) });

    expect(await screen.findByRole("heading", { name: "My Groups" })).toBeInTheDocument();
    expect(currentPath()).toBe("/groups");
  });

  test("a last opened group that no longer exists is ignored", async function () {
    renderApp({ route: "/", data: saved([goaTrip()], 99) });

    expect(await screen.findByRole("heading", { name: "My Groups" })).toBeInTheDocument();
    expect(currentPath()).toBe("/groups");
  });
});

describe("Every address shows the right screen", function () {
  test("/groups lists every group with its member count", function () {
    renderApp({ route: "/groups", data: saved([goaTrip(), weekend()]) });

    expect(screen.getByText("Goa Trip — 3 members")).toBeInTheDocument();
    expect(screen.getByText("Weekend — 2 members")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Open" })).toHaveLength(2);
  });

  test("/groups with no groups says so", function () {
    renderApp({ route: "/groups" });

    expect(screen.getByText("No groups yet.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "+ New Group" })).toBeInTheDocument();
  });

  test("/new has no Cancel link when there are no groups", function () {
    renderApp({ route: "/new" });

    expect(screen.getByRole("heading", { name: "Create Group" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Cancel" })).not.toBeInTheDocument();
  });

  test("/new has a Cancel link when groups exist", function () {
    renderApp({ route: "/new", data: saved([goaTrip()], 1) });

    expect(screen.getByRole("link", { name: "Cancel" })).toBeInTheDocument();
  });

  test("/groups/1 shows the Dashboard of that group", function () {
    renderApp({ route: "/groups/1", data: saved([goaTrip()], 1) });

    expect(screen.getByRole("heading", { name: "Goa Trip" })).toBeInTheDocument();
    expect(screen.getByText("₹1,500")).toBeInTheDocument();
    expect(screen.getByText(/Dinner — ₹1,200/)).toBeInTheDocument();
    expect(screen.getByText(/paid by Rahul ₹800, Priya ₹400/)).toBeInTheDocument();
    expect(screen.getByText(/split between Rahul ×2, Priya ×1, Amit ×1/)).toBeInTheDocument();
    expect(screen.getByText(/Cab — ₹300/)).toBeInTheDocument();
  });

  test("/groups/1/settlement shows the balances and who pays whom", function () {
    renderApp({ route: "/groups/1/settlement", data: saved([goaTrip()], 1) });

    expect(screen.getByRole("heading", { name: "Balances" })).toBeInTheDocument();
    expect(screen.getByText("Rahul gets back ₹100")).toBeInTheDocument();
    expect(screen.getByText("Priya is settled")).toBeInTheDocument();
    expect(screen.getByText("Amit owes ₹100")).toBeInTheDocument();
    expect(screen.getByText("Amit pays Rahul ₹100")).toBeInTheDocument();
  });

  test("a trailing slash makes no difference", function () {
    renderApp({ route: "/groups/1/", data: saved([goaTrip()], 1) });
    expect(screen.getByRole("heading", { name: "Goa Trip" })).toBeInTheDocument();
  });

  test("a trailing slash after settlement makes no difference", function () {
    renderApp({ route: "/groups/1/settlement/", data: saved([goaTrip()], 1) });
    expect(screen.getByRole("heading", { name: "Balances" })).toBeInTheDocument();
  });
});

describe("Addresses that do not exist", function () {
  test.each([
    ["/nonsense", "This page does not exist."],
    ["/groups/99", "This group does not exist."],
    ["/groups/abc", "This group does not exist."],
    ["/groups/007", "This group does not exist."],
    ["/groups/1/foo", "This page does not exist."],
    ["/groups/1/settlement/extra", "This page does not exist."]
  ])("%s shows Not found", async function (route, message) {
    renderApp({ route: route, data: saved([goaTrip()], 1) });

    expect(await screen.findByRole("heading", { name: "Not found" })).toBeInTheDocument();
    expect(screen.getByText(message)).toBeInTheDocument();
  });

  test("the Go to the start link leads back to the start screen", async function () {
    const { user } = renderApp({ route: "/nonsense", data: saved([goaTrip()], 1) });

    await user.click(screen.getByRole("link", { name: "Go to the start" }));

    expect(await screen.findByRole("heading", { name: "Goa Trip" })).toBeInTheDocument();
    expect(currentPath()).toBe("/groups/1");
  });
});

describe("Footer", function () {
  test("tells the user where the data is kept and links to the source", function () {
    renderApp({ route: "/groups" });

    expect(screen.getByText(/Your data stays in this browser/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Source code" })).toHaveAttribute(
      "href",
      "https://github.com/Vighnesh279/SplitBill"
    );
  });
});