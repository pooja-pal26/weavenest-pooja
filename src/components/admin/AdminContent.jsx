import React, { useEffect, useState } from 'react';
import { FAQ_ITEMS } from '../../data/catalog';
import { storeService } from '../../services/storeService';

const DEFAULT_PRIVACY = [
  'The Weavenest respects your privacy and collects only the details required to process orders, arrange doorstep delivery, and share curated updates when you opt in.',
  'We never sell or rent customer details to third parties.',
];

const DEFAULT_TERMS = [
  'All displayed prices are in Indian Rupees (INR) inclusive of applicable taxes. Subtle variations in handwoven motifs and natural dye tones celebrate authentic artisan craft.',
  'Backend account authentication and order management sync live with PostgreSQL.',
];

const DEFAULT_CONTACT = {
  email: 'care@theweavenest.in',
  hours: 'Mon–Sat, 10:00 AM – 7:00 PM IST',
  subtitle: 'Styling assistance, custom drape queries, or gifting orders:',
};

export default function AdminContent({ section, onStorefrontConfigUpdated }) {
  const [siteId, setSiteId] = useState(null);
  const [faqs, setFaqs] = useState(FAQ_ITEMS);
  const [privacyText, setPrivacyText] = useState(DEFAULT_PRIVACY.join('\n\n'));
  const [termsText, setTermsText] = useState(DEFAULT_TERMS.join('\n\n'));
  const [contact, setContact] = useState(DEFAULT_CONTACT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    storeService
      .fetchSiteConfig()
      .then((sc) => {
        if (!mounted || !sc) return;
        setSiteId(sc.id);
        if (Array.isArray(sc.faqs) && sc.faqs.length > 0) setFaqs(sc.faqs);
        if (Array.isArray(sc.privacyContent) && sc.privacyContent.length > 0) {
          setPrivacyText(sc.privacyContent.join('\n\n'));
        }
        if (Array.isArray(sc.termsContent) && sc.termsContent.length > 0) {
          setTermsText(sc.termsContent.join('\n\n'));
        }
        if (sc.contactInfo && Object.keys(sc.contactInfo).length > 0) {
          setContact({
            email: sc.contactInfo.email || DEFAULT_CONTACT.email,
            hours: sc.contactInfo.hours || DEFAULT_CONTACT.hours,
            subtitle: sc.contactInfo.subtitle || DEFAULT_CONTACT.subtitle,
          });
        }
      })
      .catch((err) => {
        if (mounted) setError(err?.message || 'Failed to load content config.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    setMessage('');
    setError('');
  }, [section]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!siteId) {
      setError('Active site configuration record not found.');
      return;
    }
    setSaving(true);
    setError('');
    setMessage('');
    try {
      let payload = {};
      if (section === 'faq') {
        payload = {
          faqs: faqs
            .map((item) => ({ q: String(item.q || '').trim(), a: String(item.a || '').trim() }))
            .filter((item) => item.q && item.a),
        };
      } else if (section === 'privacy') {
        payload = {
          privacyContent: privacyText
            .split(/\n{2,}/)
            .map((p) => p.trim())
            .filter(Boolean),
        };
      } else if (section === 'terms') {
        payload = {
          termsContent: termsText
            .split(/\n{2,}/)
            .map((p) => p.trim())
            .filter(Boolean),
        };
      } else if (section === 'contact') {
        payload = { contactInfo: contact };
      }

      await storeService.updateSiteConfig(siteId, payload);
      await onStorefrontConfigUpdated?.();
      setMessage('Saved to PostgreSQL and updated live storefront.');
    } catch (err) {
      setError(err?.message || 'Could not save content.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="admin-loading-note">Loading content...</p>;
  }

  return (
    <div className="admin-module-wrap">
      {error && (
        <p className="auth-error-msg admin-error-box" role="alert">
          {error}
        </p>
      )}
      {message && <p className="admin-success-msg">{message}</p>}

      <form className="admin-crud-form" onSubmit={handleSave}>
        {section === 'faq' && (
          <div className="admin-faq-editor">
            <div className="admin-crud-form-head">
              <h3>Frequently Asked Questions</h3>
              <button
                type="button"
                className="admin-row-action-btn"
                onClick={() => setFaqs((prev) => [...prev, { q: '', a: '' }])}
              >
                + Add Question
              </button>
            </div>
            {faqs.map((item, idx) => (
              <div key={idx} className="admin-faq-row">
                <div className="auth-field">
                  <label htmlFor={`faq-q-${idx}`}>Question #{idx + 1}</label>
                  <input
                    id={`faq-q-${idx}`}
                    type="text"
                    value={item.q}
                    onChange={(e) =>
                      setFaqs((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, q: e.target.value } : row))
                      )
                    }
                  />
                </div>
                <div className="auth-field">
                  <label htmlFor={`faq-a-${idx}`}>Answer</label>
                  <input
                    id={`faq-a-${idx}`}
                    type="text"
                    value={item.a}
                    onChange={(e) =>
                      setFaqs((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, a: e.target.value } : row))
                      )
                    }
                  />
                </div>
                <button
                  type="button"
                  className="admin-row-delete-btn"
                  onClick={() => setFaqs((prev) => prev.filter((_, i) => i !== idx))}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}

        {(section === 'privacy' || section === 'terms') && (
          <div className="auth-field">
            <label htmlFor="legal-editor">
              {section === 'privacy' ? 'Privacy Policy Paragraphs' : 'Terms & Conditions Paragraphs'}
            </label>
            <textarea
              id="legal-editor"
              rows={8}
              className="admin-textarea-input"
              value={section === 'privacy' ? privacyText : termsText}
              onChange={(e) =>
                section === 'privacy' ? setPrivacyText(e.target.value) : setTermsText(e.target.value)
              }
            />
          </div>
        )}

        {section === 'contact' && (
          <div className="admin-form-grid">
            <div className="auth-field">
              <label htmlFor="cnt-email">Support Email</label>
              <input
                id="cnt-email"
                type="email"
                value={contact.email}
                onChange={(e) => setContact((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <div className="auth-field">
              <label htmlFor="cnt-hours">Support Hours</label>
              <input
                id="cnt-hours"
                type="text"
                value={contact.hours}
                onChange={(e) => setContact((p) => ({ ...p, hours: e.target.value }))}
              />
            </div>
            <div className="auth-field admin-field-full">
              <label htmlFor="cnt-sub">Lead Subtitle</label>
              <input
                id="cnt-sub"
                type="text"
                value={contact.subtitle}
                onChange={(e) => setContact((p) => ({ ...p, subtitle: e.target.value }))}
              />
            </div>
          </div>
        )}

        <div className="admin-crud-form-foot">
          <span className="admin-cell-sub">Changes save directly to PostgreSQL site configuration.</span>
          <button type="submit" className="btn-primary-espresso" disabled={saving}>
            {saving ? 'Saving...' : 'Save Content'}
          </button>
        </div>
      </form>
    </div>
  );
}
