import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import App from "../App.jsx";
import TestTools from "./TestTools.jsx";
import { STORAGE_KEY } from "../logic/constants.js";

// Draws the whole app at an address, optionally with data already saved.
// Returns { user }, a simulated person who can type and click.
export function renderApp({ route = "/", data = null } = {}) {
  if (data !== null) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  const user = userEvent.setup();

  const result = render(
    <MemoryRouter initialEntries={[route]}>
      <App />
      <TestTools />
    </MemoryRouter>
  );

  return { user, ...result };
}

// The address the app is showing, for example "/groups/1"
export function currentPath() {
  return screen.getByTestId("location").textContent;
}

// What the app has saved, read back from localStorage
export function readSaved() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY));
}