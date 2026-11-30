import React, { useEffect, useState } from 'react';
import { storeService } from '../../services/storeService';
import { ADMIN_MENU_ITEMS } from './adminMenu';
import AdminLayout from './AdminLayout';
import AdminProfile from './AdminProfile';
import AdminCategories from './AdminCategories';
import AdminOccasions from './AdminOccasions';
import AdminBrands from './AdminBrands';
import AdminProducts from './AdminProducts';
import AdminOrders from './AdminOrders';
import AdminUsers from './AdminUsers';
import AdminSliders from './AdminSliders';
import AdminNewsletters from './AdminNewsletters';
import AdminSettings from './AdminSettings';
import AdminContent from './AdminContent';
import { LockIcon } from '../Icons';

const CREATE_ENABLED_SECTIONS = new Set([
  'categories',
  'occasions',
  'brands',
  'products',
  'sliders',
  'users',
]);

export default function AdminPage({ currentUser, onNavigate, onLogout, onStorefrontConfigUpdated }) {
  const [activeSection, setActiveSection] = useState('categories');
  const [rawProfile, setRawProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [createTrigger, setCreateTrigger] = useState(0);

  const isAdminUser = String(currentUser?.role || '').toLowerCase() === 'admin';

  useEffect(() => {
    if (!isAdminUser) return undefined;
    let mounted = true;
    setLoadingProfile(true);
    storeService
      .fetchCurrentUser()
      .then((res) => {
        if (mounted && res?.raw) {
          setRawProfile(res.raw);
        }
      })
      .finally(() => {
        if (mounted) {
          setLoadingProfile(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [isAdminUser]);

  if (!currentUser) {
    return (
      <div className="page-view static-page-shell">
        <div className="container static-page-narrow">
          <div className="auth-card">
            <span className="hero-eyebrow">ADMIN ACCESS</span>
            <h1 className="page-heading-serif">Sign In Required</h1>
            <p className="auth-subtitle">
              Please sign in with an administrator account to access the WeaveNest Admin Panel.
            </p>
            <button
              type="button"
              className="btn-primary-espresso"
              onClick={() => onNavigate('/login')}
            >
              Go to Sign In
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdminUser) {
    return (
      <div className="page-view static-page-shell">
        <div className="container static-page-narrow">
          <div className="auth-card">
            <span className="hero-eyebrow">ROLE PROTECTED</span>
            <h1 className="page-heading-serif">Admin Access Only</h1>
            <p className="auth-subtitle">
              Signed in as <strong>{currentUser.email}</strong> (role:{' '}
              <code>{currentUser.role || 'customer'}</code>). To unlock the Admin Panel, promote
              this user&apos;s role to <code>admin</code> in PostgreSQL.
            </p>
            <div className="admin-guard-actions">
              <button
                type="button"
                className="btn-primary-espresso"
                onClick={() => onNavigate('/account')}
              >
                <LockIcon size={15} />
                <span>Back to My Account</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const currentItem =
    ADMIN_MENU_ITEMS.find((item) => item.id === activeSection) || ADMIN_MENU_ITEMS[0];

  const renderSectionContent = () => {
    if (activeSection === 'home') {
      return <AdminProfile user={currentUser} rawProfile={rawProfile} loading={loadingProfile} />;
    }
    if (activeSection === 'categories') {
      return <AdminCategories createTrigger={createTrigger} />;
    }
    if (activeSection === 'occasions') {
      return <AdminOccasions createTrigger={createTrigger} />;
    }
    if (activeSection === 'brands') {
      return <AdminBrands createTrigger={createTrigger} />;
    }
    if (activeSection === 'products') {
      return <AdminProducts createTrigger={createTrigger} />;
    }
    if (activeSection === 'sliders') {
      return <AdminSliders createTrigger={createTrigger} />;
    }
    if (activeSection === 'settings') {
      return <AdminSettings onStorefrontConfigUpdated={onStorefrontConfigUpdated} />;
    }
    if (activeSection === 'newsletters') {
      return <AdminNewsletters />;
    }
    if (activeSection === 'orders') {
      return <AdminOrders />;
    }
    if (activeSection === 'users') {
      return <AdminUsers currentUser={currentUser} createTrigger={createTrigger} />;
    }
    if (['faq', 'privacy', 'terms', 'contact'].includes(activeSection)) {
      return (
        <AdminContent
          section={activeSection}
          onStorefrontConfigUpdated={onStorefrontConfigUpdated}
        />
      );
    }
    return null;
  };

  return (
    <AdminLayout
      activeSection={activeSection}
      onSelectSection={(nextId) => {
        setActiveSection(nextId);
        setCreateTrigger(0);
      }}
      sectionTitle={currentItem.title}
      onCreateClick={
        CREATE_ENABLED_SECTIONS.has(activeSection) ? () => setCreateTrigger((c) => c + 1) : null
      }
      currentUser={currentUser}
      onLogout={onLogout}
    >
      {renderSectionContent()}
    </AdminLayout>
  );
}
