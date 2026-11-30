import React from 'react';
import { ADMIN_MENU_ITEMS } from './adminMenu';

function SidebarIcon({ id }) {
  const props = { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  if (id === 'home') {
    return <svg {...props}><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z" /></svg>;
  }
  if (id === 'faq') {
    return <svg {...props}><circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.5 2.5 0 0 1 5 .5c0 1.8-2.5 2-2.5 3.5" /><circle cx="12" cy="17" r=".8" fill="currentColor" /></svg>;
  }
  if (id === 'privacy') {
    return <svg {...props}><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z" /></svg>;
  }
  if (id === 'terms' || id === 'users') {
    return <svg {...props}><circle cx="12" cy="8" r="3.5" /><path d="M5 20c1-3.5 3.7-5 7-5s6 1.5 7 5" /></svg>;
  }
  if (id === 'settings') {
    return <svg {...props}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c0 .7.41 1.32 1.04 1.6.15.07.31.1.47.1H21a2 2 0 0 1 0 4h-.09c-.7 0-1.32.41-1.51 1Z" /></svg>;
  }
  if (id === 'newsletters') {
    return <svg {...props}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>;
  }
  if (id === 'contact') {
    return <svg {...props}><path d="M4 13v-2a8 8 0 0 1 16 0v2" /><rect x="3" y="13" width="4" height="6" rx="1.5" /><rect x="17" y="13" width="4" height="6" rx="1.5" /></svg>;
  }
  if (id === 'orders') {
    return <svg {...props}><circle cx="9" cy="20" r="1.5" /><circle cx="17" cy="20" r="1.5" /><path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.6a1 1 0 0 0 1-.8L21 8H7" /></svg>;
  }
  return <svg {...props}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M8 9h8M8 13h6" /></svg>;
}

export default function AdminLayout({
  activeSection,
  onSelectSection,
  sectionTitle,
  onCreateClick,
  currentUser,
  onLogout,
  children,
}) {
  return (
    <div className="admin-shell">
      <div className="admin-topbar">
        <div className="container admin-topbar-inner">
          <div className="admin-topbar-brand">
            <span className="admin-topbar-pill">All Categories</span>
          </div>

          <nav className="admin-topbar-links" aria-label="Admin navigation">
            <span className="admin-topbar-active">Admin</span>
            <span className="admin-topbar-user">{currentUser?.name || 'Admin'}</span>
            <button type="button" className="admin-topbar-logout" onClick={onLogout}>
              Sign Out
            </button>
          </nav>
        </div>
      </div>

      <div className="container admin-workspace-grid">
        <aside className="admin-sidebar" aria-label="Admin categories">
          {ADMIN_MENU_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`admin-sidebar-item ${isActive ? 'is-active' : ''}`}
                onClick={() => onSelectSection(item.id)}
              >
                <span className="admin-sidebar-icon">
                  <SidebarIcon id={item.id} />
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        <section className="admin-main-panel">
          <div className="admin-section-banner">
            <h1>{sectionTitle}</h1>
            {onCreateClick && (
              <button
                type="button"
                className="admin-banner-plus-btn"
                aria-label={`Add ${sectionTitle}`}
                onClick={onCreateClick}
              >
                +
              </button>
            )}
          </div>
          <div className="admin-section-body">{children}</div>
        </section>
      </div>
    </div>
  );
}
