import "./ui/game/hekaFxOverride.js";
import "./ui/game/mummyReturnFx.js";
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import ErrorBoundary from "./ErrorBoundary.jsx";
import { installGlobalErrorCapture } from "./telemetry.js";
import "./index.css";
// The installed app may have less drawable space than the physical screen.
function syncInstalledViewport() {
  const root = document.documentElement;
  const { width, height } = window.screen;
  if (height > width && Math.abs(window.innerWidth - width) <= 1) {
    const visual = window.visualViewport;
    const visible = visual?.scale === 1 && visual.height > 0
      ? Math.min(window.innerHeight, visual.height) : window.innerHeight;
    root.style.setProperty("--visible-height", Math.floor(visible) + "px");
    root.style.setProperty("--screen-height", height + "px");
    root.dataset.installedPortrait = "true";
  } else {
    root.style.removeProperty("--visible-height");
    root.style.removeProperty("--screen-height");
    delete root.dataset.installedPortrait;
  }
}
if (navigator.standalone === true) {
  syncInstalledViewport();
  window.addEventListener("pageshow", syncInstalledViewport);
  window.addEventListener("resize", syncInstalledViewport);
  window.visualViewport?.addEventListener("resize", syncInstalledViewport);
}
installGlobalErrorCapture();
ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode><ErrorBoundary><App /></ErrorBoundary></React.StrictMode>,
);
