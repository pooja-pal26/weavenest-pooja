import React, { useState, useRef, useEffect } from 'react';
import {
  SearchIcon,
  UserIcon,
  HeartIcon,
  BagIcon,
  ChevronDownIcon,
  MenuIcon,
  CloseIcon,
} from './Icons';

export default function Header({
  config,
  currentRoute,
  currentUser,
  wishlistCount,
  bagCount,
  searchQuery,
  onSearchSubmit,
  onNavigate,
  onNavigateCollection,
  onOpenBagDrawer,
  onLogout,
}) {
  const [openDropdown, setOpenDropdown] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [localQuery, setLocalQuery] = useState(searchQuery || '');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileAccordion, setMobileAccordion] = useState(null);
  const navRef = useRef(null);
  const searchInputRef = useRef(null);

  const navDropdowns = config?.navDropdowns || [];
  const navLinks = config?.navLinks || [];
  const desktopLinks = navLinks.filter((l) => !l.mobileOnly);

  useEffect(() => {
    setLocalQuery(searchQuery || '');
  }, [searchQuery]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (navRef.current && !navRef.current.contains(event.target)) {
        setOpenDropdown(null);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') {
        setOpenDropdown(null);
        setSearchOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [searchOpen]);

  const handleCollectionNav = (filterObj) => {
    setOpenDropdown(null);
    setMobileMenuOpen(false);
    onNavigateCollection(filterObj);
  };

  const handleRouteNav = (route) => {
    setOpenDropdown(null);
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  const handleNavItemClick = (link) => {
    if (link.type === 'route' && link.route) {
      handleRouteNav(link.route);
    } else if (link.filter) {
      handleCollectionNav(link.filter);
    }
  };

  const handleSearchFormSubmit = (e) => {
    e.preventDefault();
    onSearchSubmit(localQuery);
    setSearchOpen(false);
  };

  return (
    <header className="site-header" ref={navRef}>
      <div className="container header-inner">
        <div className="header-left-slot">
          <button
            type="button"
            className="mobile-menu-trigger"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <CloseIcon size={22} /> : <MenuIcon size={22} />}
          </button>

          <a
            href="/"
            className="brand-logo-link desktop-logo-link"
            aria-label="The Weavenest Home"
            onClick={(e) => {
              e.preventDefault();
              handleRouteNav('/');
            }}
          >
            {config?.headerLogoUrl && (
              <img
                src={config.headerLogoUrl}
                alt={config.headerLogoAlt}
                className="brand-logo-img"
              />
            )}
          </a>
        </div>

        <a
          href="/"
          className="brand-logo-link mobile-logo-link"
          aria-label="The Weavenest Home"
          onClick={(e) => {
            e.preventDefault();
            handleRouteNav('/');
          }}
        >
          {config?.headerLogoUrl && (
            <img
              src={config.headerLogoUrl}
              alt={config.headerLogoAlt}
              className="brand-logo-img"
            />
          )}
        </a>

        <nav className="desktop-nav" aria-label="Primary navigation">
          {navDropdowns.map((dropdown) => {
            const isOpen = openDropdown === dropdown.key;
            return (
              <div
                key={dropdown.key}
                className="nav-dropdown-wrapper"
                onMouseEnter={() => setOpenDropdown(dropdown.key)}
                onMouseLeave={() => setOpenDropdown(null)}
              >
                <button
                  type="button"
                  className={`nav-link nav-dropdown-btn ${isOpen ? 'is-active' : ''}`}
                  aria-expanded={isOpen}
                  onClick={() => handleCollectionNav(dropdown.defaultFilter)}
                >
                  <span>{dropdown.label}</span>
                  <ChevronDownIcon size={12} />
                </button>
                {isOpen && (
                  <div className="nav-dropdown-panel" role="menu">
                    {(dropdown.items || []).map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        role="menuitem"
                        className="nav-dropdown-item"
                        onClick={() => handleCollectionNav(item.filter)}
                      >
                        <span>{item.label}</span>
                        {item.tag && <span className="nav-dropdown-tag">{item.tag}</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {desktopLinks.map((link) => {
            const isCurrent =
              link.type === 'route'
                ? currentRoute === link.route
                : link.label === 'Festive Edit' && currentRoute === '/collections';
            return (
              <React.Fragment key={link.label}>
                {link.showDividerBefore && <span className="nav-divider" aria-hidden="true" />}
                <button
                  type="button"
                  className={`nav-link ${isCurrent ? 'is-current' : ''}`}
                  onClick={() => handleNavItemClick(link)}
                >
                  {link.label}
                </button>
              </React.Fragment>
            );
          })}

          {currentUser?.role === 'admin' && (
            <>
              <span className="nav-divider" aria-hidden="true" />
              <button
                type="button"
                className={`nav-link ${currentRoute === '/admin' ? 'is-current' : ''}`}
                onClick={() => handleRouteNav('/admin')}
              >
                Admin
              </button>
            </>
          )}
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="icon-action-btn"
            aria-label="Search collection"
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((prev) => !prev)}
          >
            <SearchIcon size={20} />
          </button>

          <button
            type="button"
            className="icon-action-btn header-account-btn"
            aria-label={currentUser ? `Account (${currentUser.name})` : 'Login'}
            onClick={() => handleRouteNav(currentUser ? '/account' : '/login')}
          >
            <UserIcon size={20} />
            {currentUser && <span className="header-account-dot" aria-hidden="true" />}
          </button>

          {currentUser ? (
            <button
              type="button"
              className="header-auth-pill-btn is-logout"
              onClick={() => {
                setMobileMenuOpen(false);
                onLogout?.();
              }}
            >
              Logout
            </button>
          ) : (
            <button
              type="button"
              className="header-auth-pill-btn is-login"
              onClick={() => handleRouteNav('/login')}
            >
              Login
            </button>
          )}

          <button
            type="button"
            className="icon-action-btn"
            aria-label={`Wishlist (${wishlistCount} items)`}
            onClick={() => handleRouteNav('/wishlist')}
          >
            <HeartIcon size={20} filled={currentRoute === '/wishlist'} />
            {wishlistCount > 0 && <span className="action-badge">{wishlistCount}</span>}
          </button>

          <button
            type="button"
            className="icon-action-btn"
            aria-label={`Shopping bag (${bagCount} items)`}
            onClick={() => {
              if (currentRoute === '/cart') {
                handleRouteNav('/cart');
              } else {
                onOpenBagDrawer();
              }
            }}
          >
            <BagIcon size={20} />
            {bagCount > 0 && <span className="action-badge">{bagCount}</span>}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="header-search-bar">
          <form className="container header-search-inner" onSubmit={handleSearchFormSubmit}>
            <SearchIcon size={17} />
            <input
              ref={searchInputRef}
              type="search"
              className="header-search-input"
              placeholder={
                config?.searchPlaceholder || 'Search Banarasi silk, cotton sarees, suit sets...'
              }
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
            />
            <button type="submit" className="header-search-go">
              Search
            </button>
            <button
              type="button"
              className="header-search-close"
              aria-label="Close search"
              onClick={() => {
                setSearchOpen(false);
                if (localQuery) {
                  setLocalQuery('');
                  onSearchSubmit('');
                }
              }}
            >
              <CloseIcon size={17} />
            </button>
          </form>
        </div>
      )}

      {mobileMenuOpen && (
        <div className="mobile-drawer" role="dialog" aria-modal="true" aria-label="Mobile navigation">
          <div className="mobile-drawer-links">
            <button type="button" onClick={() => handleRouteNav('/')}>
              Home
            </button>

            {navDropdowns.map((dropdown) => {
              const expanded = mobileAccordion === dropdown.key;
              return (
                <div key={dropdown.key} className="mobile-accordion-group">
                  <button
                    type="button"
                    className="mobile-accordion-trigger"
                    aria-expanded={expanded}
                    onClick={() => setMobileAccordion(expanded ? null : dropdown.key)}
                  >
                    <span>{dropdown.label}</span>
                    <ChevronDownIcon size={14} />
                  </button>
                  {expanded && (
                    <div className="mobile-accordion-items">
                      {(dropdown.items || []).map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => handleCollectionNav(item.filter)}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {navLinks.map((link) => (
              <button
                key={link.label}
                type="button"
                onClick={() => handleNavItemClick(link)}
              >
                {link.label}
              </button>
            ))}

            <div className="mobile-drawer-utility">
              {currentUser?.role === 'admin' && (
                <button type="button" onClick={() => handleRouteNav('/admin')}>
                  Admin Panel
                </button>
              )}
              {currentUser ? (
                <>
                  <button type="button" onClick={() => handleRouteNav('/account')}>
                    My Account ({currentUser.name})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onLogout?.();
                    }}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => handleRouteNav('/login')}>
                  Login
                </button>
              )}
              <button type="button" onClick={() => handleRouteNav('/wishlist')}>
                Wishlist ({wishlistCount})
              </button>
              <button type="button" onClick={() => handleRouteNav('/cart')}>
                Your Cart ({bagCount})
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
