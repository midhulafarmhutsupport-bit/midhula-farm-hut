"use client";
/** Sun / moon button: switches the whole site between dark and light and remembers the choice on this device. */
export default function ThemeToggle() {
  const flip = () => {
    const el = document.documentElement, next = el.getAttribute("data-theme") === "light" ? "dark" : "light";
    el.setAttribute("data-theme", next);
    try { localStorage.setItem("mfh-theme", next); } catch {}
  };
  return (
    <button type="button" className="th-btn" onClick={flip} aria-label="Switch between dark and light screen" title="Dark / Light">
      <svg className="moon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" fill="currentColor" /></svg>
      <svg className="sun" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" /></svg>
    </button>
  );
}
