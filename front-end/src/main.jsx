import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { HospitalSessionProvider } from "./features/shared/hospitalSessionContext.jsx";
import "./styles/global.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <HospitalSessionProvider>
      <BrowserRouter useTransitions={false}>
        <App />
      </BrowserRouter>
    </HospitalSessionProvider>
  </React.StrictMode>,
);
