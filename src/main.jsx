import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.jsx";
import "../css/app.css";

// ── Dev error boundary — shows crash details instead of white screen ──
class DevErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error("[ErrorBoundary]", error, info.componentStack);
  }
  render() {
    if (this.state.error) {
      const isDev = typeof import.meta !== "undefined" && import.meta.env?.DEV;
      return (
        <div style={{
          position: "fixed", inset: 0, background: "#fff",
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
          padding: 24, fontFamily: "sans-serif", zIndex: 9999
        }}>
          <div style={{ color: "#c62828", fontSize: 18, fontWeight: 700, marginBottom: 12 }}>
            ⚠ Something went wrong
          </div>
          <div style={{ color: "#555", fontSize: 14, marginBottom: 20, textAlign: "center" }}>
            An unexpected error occurred. Please restart the app.
          </div>
          <button
            onClick={() => window.location.reload()}
            style={{
              background: "#1565c0", color: "#fff", border: "none",
              borderRadius: 8, padding: "10px 24px", fontSize: 14,
              cursor: "pointer", marginBottom: 16
            }}
          >
            Restart App
          </button>
          {isDev && (
            <pre style={{
              background: "#fff3e0", border: "1px solid #ffcc80",
              borderRadius: 8, padding: 16, fontSize: 11,
              maxWidth: "90vw", overflow: "auto", whiteSpace: "pre-wrap",
              color: "#333", fontFamily: "monospace"
            }}>
              {String(this.state.error)}
            </pre>
          )}
        </div>
      );
    }
    return this.props.children;
  }
}

// Catch unhandled promise rejections too
window.addEventListener("unhandledrejection", (e) => {
  console.error("[UnhandledRejection]", e.reason);
});

createRoot(document.getElementById("root")).render(
  <DevErrorBoundary>
    <App />
  </DevErrorBoundary>
);
