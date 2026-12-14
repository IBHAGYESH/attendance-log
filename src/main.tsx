import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "./styles/globals.css";
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { toast } from "sonner";
import { registerSW } from "virtual:pwa-register";
import App from "./App";

let updateSW: ((reloadPage?: boolean) => Promise<void>) | undefined;

updateSW = registerSW({
  immediate: true,
  onOfflineReady() {
    toast.success("Attendance Log is ready to work offline");
  },
  onNeedRefresh() {
    toast("A new version is available", {
      description: "Reload to get the latest update.",
      duration: Infinity,
      action: {
        label: "Reload",
        onClick: () => {
          void updateSW?.(true);
        },
      },
    });
  },
  onRegisterError(error) {
    console.warn("Service worker registration failed", error);
  },
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
