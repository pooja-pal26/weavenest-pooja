import React from 'react';
import { ADMIN_MENU_ITEMS } from './adminMenu';

function SidebarIcon({ id }) {
  const props = { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  if (id === 'home') {
    return <svg {...props}><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z" /></svg>;
  }
  if (id === 'categories') {
    return <svg {...props}><rect x="3" y="3" width="7" height="7" rx="1.2" /><rect x="14" y="3" width="7" height="7" rx="1.2" /><rect x="3" y="14" width="7" height="7" rx="1.2" /><rect x="14" y="14" width="7" height="7" rx="1.2" /></svg>;
  }
  if (id === 'occasions') {
    return <svg {...props}><path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" /><path d="m3 12 9 4.5 9-4.5" /><path d="m3 16.5 9 4.5 9-4.5" /></svg>;
  }
  if (id === 'brands') {
    return <svg {...props}><path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82Z" /><circle cx="7" cy="7" r="1.2" fill="currentColor" /></svg>;
  }
  if (id === 'products') {
    return <svg {...props}><path d="M6 7h12l1 13H5L6 7Z" /><path d="M9 7V5a3 3 0 0 1 6 0v2" /></svg>;
  }
  if (id === 'orders') {
    return <svg {...props}><circle cx="9" cy="20" r="1.5" /><circle cx="17" cy="20" r="1.5" /><path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.6a1 1 0 0 0 1-.8L21 8H7" /></svg>;
  }
  if (id === 'users') {
    return <svg {...props}><circle cx="12" cy="8" r="3.5" /><path d="M5 20c1-3.5 3.7-5 7-5s6 1.5 7 5" /></svg>;
  }
  if (id === 'newsletters') {
    return <svg {...props}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>;
  }
  if (id === 'sliders') {
    return <svg {...props}><rect x="3" y="4" width="18" height="14" rx="2" /><circle cx="8.5" cy="9.5" r="1.5" /><path d="m21 15-5-4-4 3-3-2.5L3 16" /></svg>;
  }
  if (id === 'faq') {
    return <svg {...props}><circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.5 2.5 0 0 1 5 .5c0 1.8-2.5 2-2.5 3.5" /><circle cx="12" cy="17" r=".8" fill="currentColor" /></svg>;
  }
  if (id === 'contact') {
    return <svg {...props}><path d="M4 13v-2a8 8 0 0 1 16 0v2" /><rect x="3" y="13" width="4" height="6" rx="1.5" /><rect x="17" y="13" width="4" height="6" rx="1.5" /></svg>;
  }
  if (id === 'privacy') {
    return <svg {...props}><path d="M12 3 4 6v6c0 5 3.4 8.5 8 10 4.6-1.5 8-5 8-10V6l-8-3Z" /></svg>;
  }
  if (id === 'terms') {
    return <svg {...props}><path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></svg>;
  }
  if (id === 'settings') {
    return <svg {...props}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c0 .7.41 1.32 1.04 1.6.15.07.31.1.47.1H21a2 2 0 0 1 0 4h-.09c-.7 0-1.32.41-1.51 1Z" /></svg>;
  }
  return <svg {...props}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M8 9h8M8 13h6" /></svg>;
}

const MENU_GROUPS = ADMIN_MENU_ITEMS.reduce((acc, item) => {
  const groupName = item.group || 'General';
  const lastGroup = acc[acc.length - 1];
  if (lastGroup && lastGroup.name === groupName) {
    lastGroup.items.push(item);
  } else {
    acc.push({ name: groupName, items: [item] });
  }
  return acc;
}, []);

export default function AdminLayout({
  activeSection,
  onSelectSection,
  sectionTitle,
  onCreateClick,
  currentUser,
  onLogout,
  children,
}) {
  const activeItem =
    ADMIN_MENU_ITEMS.find((item) => item.id === activeSection) || ADMIN_MENU_ITEMS[0];

  return (
    <div className="admin-shell">
      <div className="admin-topbar">
        <div className="admin-topbar-inner">
          <div className="admin-topbar-brand">
            <span className="admin-topbar-pill">
              Admin Panel &rsaquo; {activeItem.group} &rsaquo; {activeItem.label}
            </span>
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

      <div className="admin-workspace-grid">
        <aside className="admin-sidebar" aria-label="Admin navigation">
          {MENU_GROUPS.map((group) => (
            <div key={group.name} className="admin-sidebar-group">
              <div className="admin-sidebar-group-label">{group.name}</div>
              {group.items.map((item) => {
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
            </div>
          ))}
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
