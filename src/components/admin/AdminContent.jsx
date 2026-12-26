import React, { useEffect, useState } from 'react';
import { FAQ_ITEMS } from '../../data/catalog';
import { storeService } from '../../services/storeService';
import { resolveMediaUrl } from '../../services/apiClient';
import AdminDataTable from './AdminDataTable';
import AdminModal from './AdminModal';
import { EditIcon, TrashIcon } from '../Icons';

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

const MODAL_SECTIONS = new Set(['featured-creations', 'shop-by-price', 'testimonials']);

export default function AdminContent({
  section,
  createTrigger = 0,
  onStorefrontConfigUpdated,
}) {
  const [siteId, setSiteId] = useState(null);
  const [faqs, setFaqs] = useState(FAQ_ITEMS);
  const [privacyText, setPrivacyText] = useState(DEFAULT_PRIVACY.join('\n\n'));
  const [termsText, setTermsText] = useState(DEFAULT_TERMS.join('\n\n'));
  const [contact, setContact] = useState(DEFAULT_CONTACT);
  const [featuredCreations, setFeaturedCreations] = useState([]);
  const [shopByPrice, setShopByPrice] = useState([]);
  const [testimonials, setTestimonials] = useState([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [modalForm, setModalForm] = useState({});
  const [uploadingPic, setUploadingPic] = useState(false);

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
        if (Array.isArray(sc.featuredCreations)) {
          setFeaturedCreations(sc.featuredCreations);
        }
        if (Array.isArray(sc.shopByPrice)) {
          setShopByPrice(sc.shopByPrice);
        }
        if (Array.isArray(sc.testimonials)) {
          setTestimonials(sc.testimonials);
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
    setModalOpen(false);
    setEditingIndex(null);
  }, [section]);

  useEffect(() => {
    if (createTrigger > 0 && MODAL_SECTIONS.has(section)) {
      setEditingIndex(null);
      setError('');
      if (section === 'featured-creations') {
        setModalForm({
          id: `fc-${Date.now()}`,
          label: '',
          imageUrl: '',
          category: '',
          fabric: '',
          title: '',
          subtitle: '',
        });
      } else if (section === 'shop-by-price') {
        setModalForm({
          id: `sp-${Date.now()}`,
          label: '',
          imageUrl: '',
          price: '0-5000',
          title: '',
          subtitle: '',
        });
      } else if (section === 'testimonials') {
        setModalForm({
          id: `t-${Date.now()}`,
          author: '',
          quote: '',
        });
      }
      setModalOpen(true);
    }
  }, [createTrigger, section]);

  const persistSectionPayload = async (payload, successMsg = 'Saved to PostgreSQL and updated live storefront.') => {
    if (!siteId) {
      setError('Active site configuration record not found.');
      return false;
    }
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await storeService.updateSiteConfig(siteId, payload);
      await onStorefrontConfigUpdated?.();
      setMessage(successMsg);
      return true;
    } catch (err) {
      setError(err?.message || 'Could not save content.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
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
    await persistSectionPayload(payload);
  };

  const handleModalImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPic(true);
    setError('');
    try {
      const url = await storeService.uploadImage(file);
      setModalForm((prev) => ({ ...prev, imageUrl: url }));
    } catch (err) {
      setError(err?.message || 'Image upload failed.');
    } finally {
      setUploadingPic(false);
      e.target.value = '';
    }
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    if (section === 'featured-creations') {
      const label = String(modalForm.label || '').trim();
      if (!label) {
        setError('Label is required.');
        return;
      }
      const nextItem = {
        id: modalForm.id || `fc-${Date.now()}`,
        label,
        imageUrl: String(modalForm.imageUrl || '').trim(),
        filter: {
          ...(String(modalForm.category || '').trim()
            ? { category: String(modalForm.category).trim() }
            : {}),
          ...(String(modalForm.fabric || '').trim()
            ? { fabric: String(modalForm.fabric).trim() }
            : {}),
          title: String(modalForm.title || label).trim(),
          subtitle: String(modalForm.subtitle || '').trim(),
        },
      };
      const nextList =
        editingIndex !== null
          ? featuredCreations.map((row, i) => (i === editingIndex ? nextItem : row))
          : [...featuredCreations, nextItem];
      const ok = await persistSectionPayload({ featuredCreations: nextList });
      if (ok) {
        setFeaturedCreations(nextList);
        setModalOpen(false);
        setEditingIndex(null);
      }
      return;
    }

    if (section === 'shop-by-price') {
      const label = String(modalForm.label || '').trim();
      const price = String(modalForm.price || '').trim();
      if (!label || !price) {
        setError('Label and Price Range Key are required.');
        return;
      }
      const nextItem = {
        id: modalForm.id || `sp-${Date.now()}`,
        label,
        imageUrl: String(modalForm.imageUrl || '').trim(),
        filter: {
          category: 'All',
          price,
          title: String(modalForm.title || label).trim(),
          subtitle: String(modalForm.subtitle || '').trim(),
        },
      };
      const nextList =
        editingIndex !== null
          ? shopByPrice.map((row, i) => (i === editingIndex ? nextItem : row))
          : [...shopByPrice, nextItem];
      const ok = await persistSectionPayload({ shopByPrice: nextList });
      if (ok) {
        setShopByPrice(nextList);
        setModalOpen(false);
        setEditingIndex(null);
      }
      return;
    }

    if (section === 'testimonials') {
      const author = String(modalForm.author || '').trim();
      const quote = String(modalForm.quote || '').trim();
      if (!author || !quote) {
        setError('Customer Name and Quote are required.');
        return;
      }
      const nextItem = {
        id: modalForm.id || `t-${Date.now()}`,
        author,
        quote,
      };
      const nextList =
        editingIndex !== null
          ? testimonials.map((row, i) => (i === editingIndex ? nextItem : row))
          : [...testimonials, nextItem];
      const ok = await persistSectionPayload({ testimonials: nextList });
      if (ok) {
        setTestimonials(nextList);
        setModalOpen(false);
        setEditingIndex(null);
      }
    }
  };

  const handleEditModalRow = (row, idx) => {
    setEditingIndex(idx);
    setError('');
    if (section === 'featured-creations') {
      setModalForm({
        id: row.id || `fc-${idx + 1}`,
        label: row.label || '',
        imageUrl: row.imageUrl || '',
        category: row.filter?.category || '',
        fabric: row.filter?.fabric || '',
        title: row.filter?.title || '',
        subtitle: row.filter?.subtitle || '',
      });
    } else if (section === 'shop-by-price') {
      setModalForm({
        id: row.id || `sp-${idx + 1}`,
        label: row.label || '',
        imageUrl: row.imageUrl || '',
        price: row.filter?.price || '',
        title: row.filter?.title || '',
        subtitle: row.filter?.subtitle || '',
      });
    } else if (section === 'testimonials') {
      setModalForm({
        id: row.id || `t-${idx + 1}`,
        author: row.author || '',
        quote: row.quote || '',
      });
    }
    setModalOpen(true);
  };

  const handleDeleteModalRow = async (row, idx) => {
    const label = row.label || row.author || `item #${idx + 1}`;
    if (!window.confirm(`Delete "${label}"?`)) return;
    if (section === 'featured-creations') {
      const nextList = featuredCreations.filter((_, i) => i !== idx);
      if (await persistSectionPayload({ featuredCreations: nextList })) {
        setFeaturedCreations(nextList);
      }
    } else if (section === 'shop-by-price') {
      const nextList = shopByPrice.filter((_, i) => i !== idx);
      if (await persistSectionPayload({ shopByPrice: nextList })) {
        setShopByPrice(nextList);
      }
    } else if (section === 'testimonials') {
      const nextList = testimonials.filter((_, i) => i !== idx);
      if (await persistSectionPayload({ testimonials: nextList })) {
        setTestimonials(nextList);
      }
    }
  };

  if (loading) {
    return <p className="admin-loading-note">Loading content...</p>;
  }

  if (MODAL_SECTIONS.has(section)) {
    const rows =
      section === 'featured-creations'
        ? featuredCreations.map((r, idx) => ({ ...r, _idx: idx }))
        : section === 'shop-by-price'
        ? shopByPrice.map((r, idx) => ({ ...r, _idx: idx }))
        : testimonials.map((r, idx) => ({ ...r, _idx: idx }));

    const modalTitle =
      section === 'featured-creations'
        ? editingIndex !== null
          ? 'Edit Featured Creation'
          : 'Add Featured Creation'
        : section === 'shop-by-price'
        ? editingIndex !== null
          ? 'Edit Price Range'
          : 'Add Price Range'
        : editingIndex !== null
        ? 'Edit Testimonial'
        : 'Add Testimonial';

    const columns =
      section === 'testimonials'
        ? [
            { key: 'author', label: 'Customer', sortable: true },
            {
              key: 'quote',
              label: 'Quote',
              sortable: false,
              render: (row) => <div className="admin-cell-sub">{row.quote}</div>,
            },
          ]
        : [
            {
              key: 'imageUrl',
              label: 'Pic',
              sortable: false,
              render: (row) =>
                row.imageUrl ? (
                  <img
                    src={resolveMediaUrl(row.imageUrl)}
                    alt={row.label}
                    className="admin-table-thumb"
                  />
                ) : (
                  <span className="admin-no-pic">No pic</span>
                ),
            },
            { key: 'label', label: 'Label', sortable: true },
            {
              key: 'filter',
              label: section === 'shop-by-price' ? 'Price Key' : 'Filter',
              sortable: false,
              render: (row) => (
                <span className="admin-cell-sub">
                  {section === 'shop-by-price'
                    ? row.filter?.price || ''
                    : row.filter?.fabric || row.filter?.category || 'All'}
                </span>
              ),
            },
          ];

    columns.push(
      {
        key: 'edit',
        label: 'Edit',
        sortable: false,
        render: (row) => (
          <button
            type="button"
            className="admin-row-action-btn"
            aria-label={`Edit ${row.label || row.author}`}
            title="Edit"
            onClick={() => handleEditModalRow(row, row._idx)}
          >
            <EditIcon size={15} />
          </button>
        ),
      },
      {
        key: 'delete',
        label: 'Delete',
        sortable: false,
        render: (row) => (
          <button
            type="button"
            className="admin-row-delete-btn"
            aria-label={`Delete ${row.label || row.author}`}
            onClick={() => handleDeleteModalRow(row, row._idx)}
          >
            <TrashIcon size={16} />
          </button>
        ),
      }
    );

    return (
      <div className="admin-module-wrap">
        {error && (
          <p className="auth-error-msg admin-error-box" role="alert">
            {error}
          </p>
        )}
        {message && <p className="admin-success-msg">{message}</p>}

        <AdminModal
          open={modalOpen}
          title={modalTitle}
          onClose={() => {
            setModalOpen(false);
            setEditingIndex(null);
          }}
        >
          <form className="admin-crud-form is-in-modal" onSubmit={handleModalSubmit}>
            <div className="admin-form-grid">
              {section === 'testimonials' ? (
                <>
                  <div className="auth-field admin-field-full">
                    <label htmlFor="tst-author">Customer Name *</label>
                    <input
                      id="tst-author"
                      type="text"
                      placeholder="Ananya"
                      value={modalForm.author || ''}
                      onChange={(e) => setModalForm((p) => ({ ...p, author: e.target.value }))}
                    />
                  </div>
                  <div className="auth-field admin-field-full">
                    <label htmlFor="tst-quote">Quote *</label>
                    <textarea
                      id="tst-quote"
                      rows={4}
                      className="admin-textarea-input"
                      placeholder="Customer review..."
                      value={modalForm.quote || ''}
                      onChange={(e) => setModalForm((p) => ({ ...p, quote: e.target.value }))}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="auth-field">
                    <label htmlFor="sc-label">Label *</label>
                    <input
                      id="sc-label"
                      type="text"
                      placeholder={section === 'shop-by-price' ? 'Under ₹5k' : 'Banarasi'}
                      value={modalForm.label || ''}
                      onChange={(e) => setModalForm((p) => ({ ...p, label: e.target.value }))}
                    />
                  </div>

                  {section === 'shop-by-price' ? (
                    <div className="auth-field">
                      <label htmlFor="sc-price">Price Range Key *</label>
                      <input
                        id="sc-price"
                        type="text"
                        placeholder="0-5000 / 5000-10000"
                        value={modalForm.price || ''}
                        onChange={(e) => setModalForm((p) => ({ ...p, price: e.target.value }))}
                      />
                    </div>
                  ) : (
                    <>
                      <div className="auth-field">
                        <label htmlFor="sc-cat">Filter Category (optional)</label>
                        <input
                          id="sc-cat"
                          type="text"
                          placeholder="Silk Sarees / Cotton"
                          value={modalForm.category || ''}
                          onChange={(e) =>
                            setModalForm((p) => ({ ...p, category: e.target.value }))
                          }
                        />
                      </div>
                      <div className="auth-field">
                        <label htmlFor="sc-fab">Filter Fabric (optional)</label>
                        <input
                          id="sc-fab"
                          type="text"
                          placeholder="Banarasi / Ikat"
                          value={modalForm.fabric || ''}
                          onChange={(e) => setModalForm((p) => ({ ...p, fabric: e.target.value }))}
                        />
                      </div>
                    </>
                  )}

                  <div className="auth-field admin-field-full">
                    <label htmlFor="sc-img">Image URL / Upload</label>
                    <div className="admin-upload-row">
                      <input
                        id="sc-img"
                        type="text"
                        placeholder="/uploads/..."
                        value={modalForm.imageUrl || ''}
                        onChange={(e) =>
                          setModalForm((p) => ({ ...p, imageUrl: e.target.value }))
                        }
                      />
                      <label className="admin-upload-btn">
                        {uploadingPic ? 'Uploading...' : 'Upload Pic'}
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={handleModalImageUpload}
                        />
                      </label>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="admin-crud-form-foot">
              <span className="admin-cell-sub">
                Saves directly to PostgreSQL site configuration.
              </span>
              <button
                type="submit"
                className="btn-primary-espresso"
                disabled={saving || uploadingPic}
              >
                {saving ? 'Saving...' : editingIndex !== null ? 'Update' : 'Create'}
              </button>
            </div>
          </form>
        </AdminModal>

        <AdminDataTable
          columns={columns}
          rows={rows}
          searchFields={section === 'testimonials' ? ['author', 'quote'] : ['label']}
          emptyText="No data available in table"
        />
      </div>
    );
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
