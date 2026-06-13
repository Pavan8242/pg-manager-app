import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.jsx";
import { registerFCMToken } from "./utils/fcm.js";
import "../css/app.css";

// Register FCM token on every launch (skips silently in browser/dev mode)
registerFCMToken();

createRoot(document.getElementById("root")).render(<App />);
