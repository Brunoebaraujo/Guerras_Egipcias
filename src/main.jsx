import "./ui/game/hekaFxOverride.js";
import "./ui/game/mummyReturnFx.js";
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import ErrorBoundary from "./ErrorBoundary.jsx";
import { installGlobalErrorCapture } from "./telemetry.js";
import "./index.css";
// In a standalone iPhone window, dvh can already exclude the status bar.
// Use the full screen only for a full-width portrait app, never a browser tab.
function syncInstalledViewport() {
  const root = document.documentElement;
  const { width, height } = window.screen;
  const gap = height - window.innerHeight;
  const standalone = navigator.standalone === true && height > width &&
    Math.abs(window.innerWidth - width) <= 1 && gap >= -1 && gap <= height * 0.15;
  if (standalone) {
    root.style.setProperty("--viewport-height", height + "px");
    root.dataset.installedPortrait = "true";
  } else {
    root.style.removeProperty("--viewport-height");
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