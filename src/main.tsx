import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource/inter/400.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import App from "./App";
import SettingsApp from "./SettingsApp";
import "./styles/pet.css";

const isSettingsView =
  new URLSearchParams(window.location.search).get("view") === "settings";

document.documentElement.classList.remove("pet-view", "settings-view");
document.documentElement.classList.add(
  isSettingsView ? "settings-view" : "pet-view",
);
document.title = isSettingsView
  ? "GitHub Streak Pet — Settings"
  : "GitHub Streak Pet";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    {isSettingsView ? <SettingsApp /> : <App />}
  </React.StrictMode>,
);
