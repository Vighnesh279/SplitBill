import { useState, useEffect } from "react";
import { getStartTheme, applyTheme, saveTheme } from "../theme.js";

export function useTheme() {
  const [theme, setTheme] = useState(getStartTheme);

  useEffect(function () {
    applyTheme(theme);
  }, [theme]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    saveTheme(next);
  }

  return [theme, toggleTheme];
}