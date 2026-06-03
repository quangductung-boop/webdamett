/**
 * Basic Anti-Debugging and Inspector Protection controls.
 * Prevents standard shortcut keystrokes and context menus.
 */

export function initAntiDebug() {
  // 1. Disable Right Click Context Menu
  document.addEventListener("contextmenu", (e) => {
    e.preventDefault();
  }, false);

  // 2. Prevent F12 and standard inspection key combinations
  document.addEventListener("keydown", (e) => {
    // F12
    if (e.key === "F12" || e.keyCode === 123) {
      e.preventDefault();
      return false;
    }

    // Ctrl + Shift + I (Inspect)
    // Ctrl + Shift + J (Console)
    // Ctrl + Shift + C (Element selector)
    if (
      e.ctrlKey && e.shiftKey &&
      (e.key === "I" || e.key === "i" ||
       e.key === "J" || e.key === "j" ||
       e.key === "C" || e.key === "c" ||
       e.keyCode === 73 || e.keyCode === 74 || e.keyCode === 67)
    ) {
      e.preventDefault();
      return false;
    }

    // Ctrl + U (View Source)
    if (e.ctrlKey && (e.key === "U" || e.key === "u" || e.keyCode === 85)) {
      e.preventDefault();
      return false;
    }

    // Ctrl + S (Save Page)
    if (e.ctrlKey && (e.key === "S" || e.key === "s" || e.keyCode === 83)) {
      e.preventDefault();
      return false;
    }
  }, false);

  // 3. DevTools Detection via window resize differential
  const threshold = 160;
  window.addEventListener("resize", () => {
    if (
      window.outerWidth - window.innerWidth > threshold ||
      window.outerHeight - window.innerHeight > threshold
    ) {
      console.log(
        "%c[SYS] DevTools detected. Intrusion prevention active.",
        "color: #ff0055; font-weight: bold; font-size: 14px;"
      );
    }
  });
}
