import { useState, useRef, useEffect } from "react";

export default function ProfileMenu({ username, theme, onToggleTheme, onLogout, onOpenSettings }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const initial = username ? username[0].toUpperCase() : "?";

  return (
    <div className="profile-menu" ref={ref}>
      <button className="profile-avatar" onClick={() => setOpen((o) => !o)}>
        {initial}
      </button>

      {open && (
        <div className="profile-dropdown">
          <div className="profile-dropdown-header">
            <span className="profile-dropdown-name">{username}</span>
          </div>

          <button className="profile-dropdown-item" onClick={() => { setOpen(false); onOpenSettings(); }}>
            Settings
          </button>

          <button className="profile-dropdown-item" onClick={onToggleTheme}>
            {theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          </button>

          <button className="profile-dropdown-item danger" onClick={onLogout}>
            Log out
          </button>
        </div>
      )}
    </div>
  );
}