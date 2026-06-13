import { useRef, useState } from "react";

/**
 * useSwipeTabs — horizontal swipe with live drag-follow + true slide transition.
 * The container clips overflow so content slides in from the side, not from center.
 */
export function useSwipeTabs(tabs, activeTab, setTab, threshold = 50) {
  const startX    = useRef(0);
  const startY    = useRef(0);
  const direction = useRef(null);
  const [drag, setDrag]         = useState(0);
  const [slideDir, setSlideDir] = useState(null); // "left" | "right"

  function onTouchStart(e) {
    startX.current    = e.touches[0].clientX;
    startY.current    = e.touches[0].clientY;
    direction.current = null;
    setDrag(0);
  }

  function onTouchMove(e) {
    const dx = e.touches[0].clientX - startX.current;
    const dy = e.touches[0].clientY - startY.current;

    if (!direction.current) {
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6)
        direction.current = Math.abs(dx) > Math.abs(dy) ? "h" : "v";
      return;
    }
    if (direction.current !== "h") return;

    const idx = tabs.indexOf(activeTab);
    if ((dx > 0 && idx === 0) || (dx < 0 && idx === tabs.length - 1))
      setDrag(dx * 0.18);
    else
      setDrag(dx);
  }

  function onTouchEnd(e) {
    if (direction.current !== "h") { setDrag(0); return; }
    const dx  = e.changedTouches[0].clientX - startX.current;
    const idx = tabs.indexOf(activeTab);
    direction.current = null;
    setDrag(0);

    if (!setTab) return; // swipe locked externally

    if (dx < -threshold && idx < tabs.length - 1) {
      setSlideDir("left");
      setTab(tabs[idx + 1]);
    } else if (dx > threshold && idx > 0) {
      setSlideDir("right");
      setTab(tabs[idx - 1]);
    }
  }

  const isDragging = direction.current === "h" && drag !== 0;

  // Container: always clip so the incoming slide doesn't bleed outside
  const containerStyle = {
    minHeight: "100vh",
    overflow: "hidden",
    transform: drag !== 0 ? `translateX(${drag}px)` : undefined,
    transition: isDragging ? "none" : drag === 0 ? "transform 0.22s cubic-bezier(0.25,0.46,0.45,0.94)" : undefined,
    willChange: "transform",
  };

  // contentKey changes on every tab switch → React remounts the div → animation fires
  const contentKey = activeTab + (slideDir || "");

  const contentStyle = slideDir ? {
    animation: `swipeTab-${slideDir} 0.3s cubic-bezier(0.25,0.46,0.45,0.94) forwards`,
    willChange: "transform",
  } : undefined;

  return {
    handlers: { onTouchStart, onTouchMove, onTouchEnd },
    containerStyle,
    contentStyle,
    contentKey,
  };
}
