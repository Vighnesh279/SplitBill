const THEME_KEY = "splitbill-theme";

function getStartTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") {
      return saved;
    }
  } catch (error) {
    console.error("Could not read theme:", error);
  }
  // No saved choice: follow the device setting
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;

  const button = document.getElementById("themeBtn");
  if (button) {
    button.textContent = theme === "dark" ? "☀️" : "🌙";
    button.setAttribute(
      "aria-label",
      theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
    );
  }
}

// Runs while the page is loading, so there is no flash of the wrong theme
applyTheme(getStartTheme());

document.addEventListener("DOMContentLoaded", function () {
  const button = document.getElementById("themeBtn");
  applyTheme(document.documentElement.dataset.theme); // the button exists now

  button.addEventListener("click", function () {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);

    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (error) {
      console.error("Could not save theme:", error);
    }
  });
});