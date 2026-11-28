import { useState } from "react";
import { Link } from "react-router-dom";

export function Navbar({ user, activeTab, onTabChange, tabs, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleSelectTab = (tabId) => {
    onTabChange(tabId);
    setMenuOpen(false);
  };

  return (
    <header className="top-nav">
      <div className="nav-inner">
        <Link to="/" className="brand brand-link">
          <div className="brand-mark" aria-hidden="true">
            D
          </div>
          <div>
            <div className="brand-title">Digital Knowledge Platform</div>
            <div className="brand-subtitle">Knowledge & Access Portal</div>
          </div>
        </Link>

        <nav className={`nav-tabs ${menuOpen ? "open" : ""}`} aria-label="Main navigation">
          <Link to="/" className="nav-tab" onClick={() => setMenuOpen(false)}>
            <span>Home</span>
          </Link>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`nav-tab ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => handleSelectTab(tab.id)}
            >
              <span>{tab.label}</span>
              {typeof tab.badge === "number" && (
                <span className="nav-badge">{tab.badge}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="nav-actions">
          <div className="user-pill">
            <span className={`role-chip role-${user.role?.toLowerCase()}`}>
              {user.role}
            </span>
            <span className="user-name">{user.username}</span>
          </div>
          <button type="button" className="btn btn-ghost-light" onClick={onLogout}>
            Logout
          </button>
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? "✕" : "☰"}
          </button>
        </div>
      </div>
    </header>
  );
}
