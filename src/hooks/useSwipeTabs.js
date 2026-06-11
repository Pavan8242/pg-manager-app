import { useRef } from "react";

/**
 * useSwipeTabs — horizontal swipe to switch between tabs/items.
 *
 * @param {string[]} tabs       — ordered list of tab IDs
 * @param {string}   activeTab  — current active tab ID
 * @param {Function} setTab     — setter function for the active tab
 * @param {number}   [threshold=50] — min px to count as a swipe
 *
 * Returns { handlers } — spread onto the swipeable container div.
 *
 * Cancels if vertical movement exceeds horizontal (prevents scroll hijack).
 */
export function useSwipeTabs(tabs, activeTab, setTab, threshold = 50) {
  const startX  = useRef(0);
  const startY  = useRef(0);
  const moved   = useRef(false);

  function onTouchStart(e) {
    startX.current = e.touches[0].clientX;
    startY.current = e.touches[0].clientY;
    moved.current  = false;
  }

  function onTouchMove(e) {
    const dx = Math.abs(e.touches[0].clientX - startX.current);
    const dy = Math.abs(e.touches[0].clientY - startY.current);
    // Only mark as horizontal swipe if horizontal > vertical
    if (dx > dy && dx > 10) moved.current = true;
  }

  function onTouchEnd(e) {
    if (!moved.current) return;
    const dx = e.changedTouches[0].clientX - startX.current;
    if (Math.abs(dx) < threshold) return;

    const idx = tabs.indexOf(activeTab);
    if (idx === -1) return;

    if (dx < 0 && idx < tabs.length - 1) {
      // swipe left → next tab
      setTab(tabs[idx + 1]);
    } else if (dx > 0 && idx > 0) {
      // swipe right → previous tab
      setTab(tabs[idx - 1]);
    }
    moved.current = false;
  }

  return {
    handlers: {
      onTouchStart,
      onTouchMove,
      onTouchEnd,
    },
  };
}
