import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router";
import "./index.css";
import App from "./App.jsx";
import { applyTheme, getStartTheme } from "./theme.js";

// Apply the theme before the first draw, so there is no flash of the wrong theme
applyTheme(getStartTheme());

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>
);