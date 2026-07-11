import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource/inter";
import "./index.css";
import App from "./App";
import { AuthProvider } from "./contexts/AuthContext";


ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AuthProvider> <BrowserRouter>
      <App />
    </BrowserRouter></AuthProvider>
   
  </React.StrictMode>
);