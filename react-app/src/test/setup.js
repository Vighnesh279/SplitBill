import "@testing-library/jest-dom/vitest";
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

// jsdom is a pretend browser and lacks a few things the app uses
window.matchMedia = function (query) {
  return {
    matches: false, // so the first theme is "light"
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent() {
      return false;
    }
  };
};
window.scrollTo = function () {};

// After every test: remove what was drawn, undo spies, and forget saved data,
// so no test can affect the next one
afterEach(function () {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
});