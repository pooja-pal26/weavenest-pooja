import React, { useEffect, useState } from 'react';
import { storeService } from '../../services/storeService';

export default function AdminSettings({ onStorefrontConfigUpdated }) {
  const [siteId, setSiteId] = useState(null);
  const [footerId, setFooterId] = useState(null);
  const [siteForm, setSiteForm] = useState({
    announcementText: '',
    announcementActive: true,
    searchPlaceholder: '',
    heritageQuote: '',
    heritageImageUrl: '',
    heritageActive: true,
  });
  const [footerForm, setFooterForm] = useState({
    tagline: '',
    newsletterHeading: '',
    newsletterPlaceholder: '',
    newsletterSuccessText: '',
    shippingNote: '',
    copyrightText: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    Promise.all([storeService.fetchSiteConfig(), storeService.fetchFooterConfig()])
      .then(([sc, fc]) => {
        if (!mounted) return;
        if (sc) {
          setSiteId(sc.id);
          setSiteForm({
            announcementText: sc.announcementText || '',
            announcementActive: Boolean(sc.announcementActive),
            searchPlaceholder: sc.searchPlaceholder || '',
            heritageQuote: sc.heritageQuote || '',
            heritageImageUrl: sc.heritageImageUrl || '',
            heritageActive: Boolean(sc.heritageActive),
          });
        }
        if (fc) {
          setFooterId(fc.id);
          setFooterForm({
            tagline: fc.tagline || '',
            newsletterHeading: fc.newsletterHeading || '',
            newsletterPlaceholder: fc.newsletterPlaceholder || '',
            newsletterSuccessText: fc.newsletterSuccessText || '',
            shippingNote: fc.shippingNote || '',
            copyrightText: fc.copyrightText || '',
          });
        }
      })
      .catch((err) => {
        if (mounted) setError(err?.message || 'Could not load settings.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleHeritageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const url = await storeService.uploadImage(file);
      setSiteForm((prev) => ({ ...prev, heritageImageUrl: url }));
    } catch (err) {
      setError(err?.message || 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      if (siteId) {
        await storeService.updateSiteConfig(siteId, siteForm);
      }
      if (footerId) {
        await storeService.updateFooterConfig(footerId, footerForm);
      }
      await onStorefrontConfigUpdated?.();
      setMessage('Site & Footer settings saved to PostgreSQL.');
    } catch (err) {
      setError(err?.message || 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="admin-loading-note">Loading site settings...</p>;
  }

  return (
    <div className="admin-module-wrap">
      {error && (
        <p className="auth-error-msg admin-error-box" role="alert">
          {error}
        </p>
      )}
      {message && <p className="admin-success-msg">{message}</p>}

      <form className="admin-crud-form" onSubmit={handleSaveSettings}>
        <div className="admin-crud-form-head">
          <h3>Storefront Header, Heritage &amp; Footer Settings</h3>
        </div>

        <div className="admin-form-grid">
          <div className="auth-field admin-field-full">
            <label htmlFor="set-ann">Announcement Bar Text</label>
            <input
              id="set-ann"
              type="text"
              value={siteForm.announcementText}
              onChange={(e) => setSiteForm((p) => ({ ...p, announcementText: e.target.value }))}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="set-search">Header Search Placeholder</label>
            <input
              id="set-search"
              type="text"
              value={siteForm.searchPlaceholder}
              onChange={(e) => setSiteForm((p) => ({ ...p, searchPlaceholder: e.target.value }))}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="set-heritage-quote">Heritage Banner Quote</label>
            <input
              id="set-heritage-quote"
              type="text"
              value={siteForm.heritageQuote}
              onChange={(e) => setSiteForm((p) => ({ ...p, heritageQuote: e.target.value }))}
            />
          </div>

          <div className="auth-field admin-field-full">
            <label htmlFor="set-heritage-img">Heritage Banner Image URL</label>
            <div className="admin-upload-row">
              <input
                id="set-heritage-img"
                type="text"
                value={siteForm.heritageImageUrl}
                onChange={(e) => setSiteForm((p) => ({ ...p, heritageImageUrl: e.target.value }))}
              />
              <label className="admin-upload-btn">
                {uploading ? 'Uploading...' : 'Upload Pic'}
                <input type="file" accept="image/*" hidden onChange={handleHeritageUpload} />
              </label>
            </div>
          </div>

          <div className="auth-field admin-field-full">
            <label htmlFor="set-tagline">Footer Brand Tagline</label>
            <input
              id="set-tagline"
              type="text"
              value={footerForm.tagline}
              onChange={(e) => setFooterForm((p) => ({ ...p, tagline: e.target.value }))}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="set-nl-head">Newsletter Heading</label>
            <input
              id="set-nl-head"
              type="text"
              value={footerForm.newsletterHeading}
              onChange={(e) => setFooterForm((p) => ({ ...p, newsletterHeading: e.target.value }))}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="set-ship">Shipping Note</label>
            <input
              id="set-ship"
              type="text"
              value={footerForm.shippingNote}
              onChange={(e) => setFooterForm((p) => ({ ...p, shippingNote: e.target.value }))}
            />
          </div>

          <div className="auth-field admin-field-full">
            <label htmlFor="set-copy">Copyright Text</label>
            <input
              id="set-copy"
              type="text"
              value={footerForm.copyrightText}
              onChange={(e) => setFooterForm((p) => ({ ...p, copyrightText: e.target.value }))}
            />
          </div>
        </div>

        <div className="admin-crud-form-foot">
          <div className="admin-checkbox-group">
            <label className="admin-checkbox-label">
              <input
                type="checkbox"
                checked={siteForm.announcementActive}
                onChange={(e) => setSiteForm((p) => ({ ...p, announcementActive: e.target.checked }))}
              />
              <span>Show Announcement Bar</span>
            </label>
            <label className="admin-checkbox-label">
              <input
                type="checkbox"
                checked={siteForm.heritageActive}
                onChange={(e) => setSiteForm((p) => ({ ...p, heritageActive: e.target.checked }))}
              />
              <span>Show Heritage Banner</span>
            </label>
          </div>

          <button type="submit" className="btn-primary-espresso" disabled={saving || uploading}>
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
