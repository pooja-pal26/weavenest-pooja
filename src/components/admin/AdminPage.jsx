import React, { useEffect, useState } from 'react';
import { isAdminUser, storeService } from '../../services/storeService';
import { ADMIN_MENU_ITEMS } from './adminMenu';
import AdminLayout from './AdminLayout';
import AdminProfile from './AdminProfile';
import AdminCategories from './AdminCategories';
import AdminOccasions from './AdminOccasions';
import AdminProducts from './AdminProducts';
import AdminOrders from './AdminOrders';
import AdminPayments from './AdminPayments';
import AdminUsers from './AdminUsers';
import AdminSliders from './AdminSliders';
import AdminNewsletters from './AdminNewsletters';
import AdminReviews from './AdminReviews';
import AdminEvents from './AdminEvents';
import AdminGallery from './AdminGallery';
import AdminSandook from './AdminSandook';
import AdminPartners from './AdminPartners';
import AdminSettings from './AdminSettings';
import AdminContent from './AdminContent';
import { LockIcon } from '../Icons';

const CREATE_ENABLED_SECTIONS = new Set([
  'categories',
  'occasions',
  'products',
  'sliders',
  'sandook',
  'events',
  'gallery',
  'partners',
  'users',
  'featured-creations',
  'shop-by-price',
  'testimonials',
]);

export default function AdminPage({
  currentUser,
  onNavigate,
  onRequireLogin,
  onSwitchAccount,
  onLogout,
  onStorefrontConfigUpdated,
}) {
  const [activeSection, setActiveSection] = useState('home');
  const [rawProfile, setRawProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [createTrigger, setCreateTrigger] = useState(0);

  const isAdmin = isAdminUser(currentUser);

  useEffect(() => {
    if (!isAdmin) return undefined;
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
  }, [isAdmin]);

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
              onClick={() => (onRequireLogin ? onRequireLogin() : onNavigate('/login'))}
            >
              Go to Sign In
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="page-view static-page-shell">
        <div className="container static-page-narrow">
          <div className="auth-card">
            <span className="hero-eyebrow">ROLE PROTECTED</span>
            <h1 className="page-heading-serif">Admin Access Only</h1>
            <p className="auth-subtitle">
              Signed in as <strong>{currentUser.email}</strong> (role:{' '}
              <code>{currentUser.role || 'customer'}</code>). To unlock the Admin Panel, sign in
              with an admin account or promote this user&apos;s role to <code>admin</code> in
              PostgreSQL.
            </p>
            <div className="admin-guard-actions">
              <button
                type="button"
                className="btn-primary-espresso"
                onClick={() => (onSwitchAccount ? onSwitchAccount() : onLogout?.())}
              >
                <LockIcon size={15} />
                <span>Sign In as Admin</span>
              </button>
              <button
                type="button"
                className="btn-outline-espresso"
                onClick={() => onNavigate('/account')}
              >
                Back to My Account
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
    if (activeSection === 'products') {
      return <AdminProducts createTrigger={createTrigger} />;
    }
    if (activeSection === 'sliders') {
      return <AdminSliders createTrigger={createTrigger} />;
    }
    if (activeSection === 'sandook') {
      return <AdminSandook createTrigger={createTrigger} />;
    }
    if (activeSection === 'settings') {
      return <AdminSettings onStorefrontConfigUpdated={onStorefrontConfigUpdated} />;
    }
    if (activeSection === 'newsletters') {
      return <AdminNewsletters />;
    }
    if (activeSection === 'reviews') {
      return <AdminReviews />;
    }
    if (activeSection === 'events') {
      return <AdminEvents createTrigger={createTrigger} />;
    }
    if (activeSection === 'gallery') {
      return <AdminGallery createTrigger={createTrigger} />;
    }
    if (activeSection === 'partners') {
      return <AdminPartners createTrigger={createTrigger} />;
    }
    if (activeSection === 'orders') {
      return <AdminOrders />;
    }
    if (activeSection === 'payments') {
      return <AdminPayments />;
    }
    if (activeSection === 'users') {
      return <AdminUsers currentUser={currentUser} createTrigger={createTrigger} />;
    }
    if (
      [
        'faq',
        'privacy',
        'terms',
        'contact',
        'featured-creations',
        'shop-by-price',
        'testimonials',
      ].includes(activeSection)
    ) {
      return (
        <AdminContent
          section={activeSection}
          createTrigger={createTrigger}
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
