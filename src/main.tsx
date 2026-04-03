import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { I18nProvider } from "./lib/i18n.tsx";
import { ThemeProvider } from "./lib/theme.tsx";
import { ErrorBoundary } from "./components/ErrorBoundary.tsx";
import { installDemoAPI } from "./services/demo-api.ts";

// In web mode (no Electron), install the in-memory demo API before React renders
installDemoAPI();

createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <ThemeProvider>
      <I18nProvider>
        <App />
      </I18nProvider>
    </ThemeProvider>
  </ErrorBoundary>
);
