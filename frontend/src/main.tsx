/* eslint-disable react-refresh/only-export-components -- application entrypoint */
import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { I18nextProvider } from "react-i18next";
import i18n from "./i18n";
import { acceptTranslatedPages } from "./lib/translatedPages";

acceptTranslatedPages();

const container = document.getElementById("root")!;
const root = createRoot(container);

function LoadingScreen() {
  return (
    <main className="min-h-screen bg-[#f8fafc] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4 text-slate-600" role="status" aria-live="polite">
        <div className="h-12 w-12 rounded-full border-4 border-slate-200 border-t-[#2459b8] animate-spin" />
        <p className="text-sm font-medium tracking-wide">Chargement...</p>
      </div>
    </main>
  );
}

function renderApp() {
  // The Google button gets its client id from the backend on the login page only.
  root.render(
    <React.StrictMode>
      <I18nextProvider i18n={i18n}>
        <App />
      </I18nextProvider>
    </React.StrictMode>
  );
}

root.render(<LoadingScreen />);

if (i18n.isInitialized) {
  renderApp();
} else {
  i18n.init().then(renderApp).catch(renderApp);
}
