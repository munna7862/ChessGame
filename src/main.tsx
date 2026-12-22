import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import { isPhoneApp } from "./platform";
import "./index.css";

const rootElement = document.getElementById("root");

function draw(root: HTMLElement, storage?: Storage): void {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <App storage={storage} />
    </React.StrictMode>
  );
}

/** Loaded only on a phone, so the Windows app does not carry it. */
async function drawOnPhone(root: HTMLElement): Promise<void> {
  try {
    const [{ startOnPhone }, { capacitorPhone }] = await Promise.all([
      import("./platform/startOnPhone"),
      import("./platform/capacitorPhone"),
    ]);
    draw(root, await startOnPhone(capacitorPhone));
  } catch (error) {
    // The game itself needs none of it.
    console.error("[ChessForge] Starting without the phone's services:", error);
    draw(root);
  }
}

if (rootElement) {
  if (isPhoneApp()) void drawOnPhone(rootElement);
  else draw(rootElement);
}
