import React, { useState, useRef, useEffect, useMemo } from 'react';
import { getProductRoute, isAdminUser } from '../services/storeService';
import weavenestLogo from '../assets/weavenest-logo.png';
import {
  SearchIcon,
  UserIcon,
  HeartIcon,
  BagIcon,
  ChevronDownIcon,
  MenuIcon,
  CloseIcon,
  PackageIcon,
  LocationPinIcon,
  LockIcon,
  ShieldCheckIcon,
  LogoutIcon,
  WalletIcon,
  CreditCardIcon,
  TruckIcon,
} from './Icons';

export default function Header({
  config,
  products = [],
  currentRoute,
  currentUser,
  wishlistCount,
  bagCount,
  searchQuery,
  onSearchSubmit,
  onNavigate,
  onNavigateCollection,
  onScrollToOccasions,
  onOpenBagDrawer,
  onLogout,
}) {
  const [openDropdown, setOpenDropdown] = useState(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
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
    setAccountMenuOpen(false);
  }, [currentUser]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (navRef.current && !navRef.current.contains(event.target)) {
        setOpenDropdown(null);
        setAccountMenuOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') {
        setOpenDropdown(null);
        setAccountMenuOpen(false);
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

  const handleCoreCollectionsClick = () => {
    setOpenDropdown(null);
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    if (onScrollToOccasions) {
      onScrollToOccasions();
    } else {
      document.getElementById('occasions')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleRouteNav = (route) => {
    setOpenDropdown(null);
    setAccountMenuOpen(false);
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

  const searchSuggestions = useMemo(() => {
    const q = localQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    return (products || [])
      .filter((p) =>
        `${p.title} ${p.subtitle} ${p.fabric} ${p.category} ${p.color} ${p.sku || ''}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 5);
  }, [localQuery, products]);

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
            <img
              src={config?.headerLogoUrl || weavenestLogo}
              alt={config?.headerLogoAlt || 'WeaveNest'}
              className="brand-logo-img"
              onError={(e) => {
                if (e.currentTarget.src !== weavenestLogo) {
                  e.currentTarget.src = weavenestLogo;
                }
              }}
            />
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
          <img
            src={config?.headerLogoUrl || weavenestLogo}
            alt={config?.headerLogoAlt || 'WeaveNest'}
            className="brand-logo-img"
            onError={(e) => {
              if (e.currentTarget.src !== weavenestLogo) {
                e.currentTarget.src = weavenestLogo;
              }
            }}
          />
        </a>

        <nav className="desktop-nav" aria-label="Primary navigation">
          {navDropdowns.map((dropdown) => {
            const isOpen = openDropdown === dropdown.key;
            const isCore =
              dropdown.key === 'Sarees' || /core\s*collections/i.test(dropdown.label || '');
            return (
              <div key={dropdown.key} className="nav-dropdown-wrapper">
                {isCore ? (
                  <div className={`nav-dropdown-split ${isOpen ? 'is-active' : ''}`}>
                    <button
                      type="button"
                      className="nav-link nav-dropdown-label-btn"
                      onClick={handleCoreCollectionsClick}
                    >
                      <span>{dropdown.label}</span>
                    </button>
                    <button
                      type="button"
                      className={`nav-link nav-dropdown-caret-btn ${isOpen ? 'is-active' : ''}`}
                      aria-expanded={isOpen}
                      aria-label={`Toggle ${dropdown.label} dropdown`}
                      onClick={() => setOpenDropdown((prev) => (prev === dropdown.key ? null : dropdown.key))}
                    >
                      <ChevronDownIcon size={12} />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className={`nav-link nav-dropdown-btn ${isOpen ? 'is-active' : ''}`}
                    aria-expanded={isOpen}
                    onClick={() => setOpenDropdown((prev) => (prev === dropdown.key ? null : dropdown.key))}
                  >
                    <span>{dropdown.label}</span>
                    <ChevronDownIcon size={12} />
                  </button>
                )}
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

          {isAdminUser(currentUser) && (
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
            onClick={() => {
              setAccountMenuOpen(false);
              setSearchOpen((prev) => !prev);
            }}
          >
            <SearchIcon size={20} />
          </button>

          <div className="header-account-wrap">
            <button
              type="button"
              className="icon-action-btn header-account-btn"
              aria-label={currentUser ? `Account (${currentUser.name})` : 'Login'}
              aria-expanded={currentUser ? accountMenuOpen : undefined}
              onClick={() => {
                if (!currentUser) {
                  handleRouteNav('/login');
                  return;
                }
                setAccountMenuOpen((prev) => !prev);
              }}
            >
              <UserIcon size={20} />
              {currentUser && <span className="header-account-dot" aria-hidden="true" />}
            </button>

            {currentUser && accountMenuOpen && (
              <div className="header-account-menu" role="menu" aria-label="Your Account">
                <div className="header-account-menu-head">
                  <strong>Your Account</strong>
                  <span>
                    {currentUser.name} &bull; {currentUser.email}
                  </span>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  className="header-account-menu-item"
                  onClick={() => handleRouteNav('/account')}
                >
                  <span className="header-account-item-icon">
                    <UserIcon size={16} />
                  </span>
                  <span className="header-account-item-label">My Profile</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="header-account-menu-item"
                  onClick={() => handleRouteNav('/account/orders')}
                >
                  <span className="header-account-item-icon">
                    <PackageIcon size={16} />
                  </span>
                  <span className="header-account-item-label">Orders</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="header-account-menu-item"
                  onClick={() => handleRouteNav('/track-order')}
                >
                  <span className="header-account-item-icon">
                    <TruckIcon size={16} />
                  </span>
                  <span className="header-account-item-label">Track Order</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="header-account-menu-item"
                  onClick={() => handleRouteNav('/account/addresses')}
                >
                  <span className="header-account-item-icon">
                    <LocationPinIcon size={16} />
                  </span>
                  <span className="header-account-item-label">Saved Addresses</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="header-account-menu-item"
                  onClick={() => handleRouteNav('/account/upi')}
                >
                  <span className="header-account-item-icon">
                    <WalletIcon size={16} />
                  </span>
                  <span className="header-account-item-label">Saved UPI</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="header-account-menu-item"
                  onClick={() => handleRouteNav('/account/cards')}
                >
                  <span className="header-account-item-icon">
                    <CreditCardIcon size={16} />
                  </span>
                  <span className="header-account-item-label">Saved Cards</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="header-account-menu-item"
                  onClick={() => handleRouteNav('/wishlist')}
                >
                  <span className="header-account-item-icon">
                    <HeartIcon size={16} />
                  </span>
                  <span className="header-account-item-label">Wishlist</span>
                  {wishlistCount > 0 && (
                    <span className="header-account-item-badge">{wishlistCount}</span>
                  )}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="header-account-menu-item"
                  onClick={() => handleRouteNav('/cart')}
                >
                  <span className="header-account-item-icon">
                    <BagIcon size={16} />
                  </span>
                  <span className="header-account-item-label">Shopping Bag</span>
                  {bagCount > 0 && <span className="header-account-item-badge">{bagCount}</span>}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="header-account-menu-item"
                  onClick={() => handleRouteNav('/account/security')}
                >
                  <span className="header-account-item-icon">
                    <LockIcon size={16} />
                  </span>
                  <span className="header-account-item-label">Security &amp; Password</span>
                </button>
                {isAdminUser(currentUser) && (
                  <button
                    type="button"
                    role="menuitem"
                    className="header-account-menu-item"
                    onClick={() => handleRouteNav('/admin')}
                  >
                    <span className="header-account-item-icon">
                      <ShieldCheckIcon size={16} />
                    </span>
                    <span className="header-account-item-label">Admin Panel</span>
                  </button>
                )}
                <button
                  type="button"
                  role="menuitem"
                  className="header-account-logout-btn"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    setMobileMenuOpen(false);
                    onLogout?.();
                  }}
                >
                  <span className="header-account-item-icon">
                    <LogoutIcon size={16} />
                  </span>
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>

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
              setAccountMenuOpen(false);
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
          {searchSuggestions.length > 0 && (
            <div className="container header-search-suggestions" role="listbox" aria-label="Product suggestions">
              {searchSuggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  className="header-search-suggestion-item"
                  onClick={() => {
                    setSearchOpen(false);
                    setLocalQuery('');
                    handleRouteNav(getProductRoute(item));
                  }}
                >
                  <img src={item.image} alt={item.title} className="header-search-suggestion-thumb" />
                  <span className="header-search-suggestion-meta">
                    <strong>{item.title}</strong>
                    <small>
                      {item.brandName ? `${item.brandName} • ` : ''}
                      {item.category} &bull; {item.fabric}
                    </small>
                  </span>
                  <span className="header-search-suggestion-price">{item.formattedPrice}</span>
                </button>
              ))}
            </div>
          )}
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
              const isCore =
                dropdown.key === 'Sarees' || /core\s*collections/i.test(dropdown.label || '');
              return (
                <div key={dropdown.key} className="mobile-accordion-group">
                  {isCore ? (
                    <div className="mobile-accordion-split">
                      <button
                        type="button"
                        className="mobile-accordion-label-btn"
                        onClick={handleCoreCollectionsClick}
                      >
                        <span>{dropdown.label}</span>
                      </button>
                      <button
                        type="button"
                        className="mobile-accordion-caret-btn"
                        aria-expanded={expanded}
                        aria-label={`Toggle ${dropdown.label} menu`}
                        onClick={() => setMobileAccordion(expanded ? null : dropdown.key)}
                      >
                        <ChevronDownIcon size={14} />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="mobile-accordion-trigger"
                      aria-expanded={expanded}
                      onClick={() => setMobileAccordion(expanded ? null : dropdown.key)}
                    >
                      <span>{dropdown.label}</span>
                      <ChevronDownIcon size={14} />
                    </button>
                  )}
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
              {isAdminUser(currentUser) && (
                <button type="button" onClick={() => handleRouteNav('/admin')}>
                  Admin Panel
                </button>
              )}
              {currentUser ? (
                <>
                  <button type="button" onClick={() => handleRouteNav('/account')}>
                    My Profile ({currentUser.name})
                  </button>
                  <button type="button" onClick={() => handleRouteNav('/account/orders')}>
                    Orders
                  </button>
                  <button type="button" onClick={() => handleRouteNav('/track-order')}>
                    Track Order
                  </button>
                  <button type="button" onClick={() => handleRouteNav('/account/addresses')}>
                    Saved Addresses
                  </button>
                  <button type="button" onClick={() => handleRouteNav('/account/upi')}>
                    Saved UPI
                  </button>
                  <button type="button" onClick={() => handleRouteNav('/account/cards')}>
                    Saved Cards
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
