import React, { useState } from "react";
import { isHapticsEnabled, setHapticsEnabled } from "../../utils/haptics.js";

export function HapticCard() {
  const [enabled, setEnabled] = useState(isHapticsEnabled);

  function toggle(val) {
    setHapticsEnabled(val);
    setEnabled(val);
    if (val && navigator.vibrate) navigator.vibrate(15);
  }

  return (
    <div className="card">
      <div className="text-xs text-muted mb-8">PREFERENCES</div>
      <div className="backup-toggle-row" style={{ marginBottom: 0 }}>
        <div>
          <div className="text-sm font-bold">Haptic Feedback</div>
          <div className="text-xs text-muted">Vibration on button interactions</div>
        </div>
        <label className="toggle-switch">
          <input type="checkbox" checked={enabled} onChange={(e) => toggle(e.target.checked)} />
          <span className="toggle-slider" />
        </label>
      </div>
    </div>
  );
}
