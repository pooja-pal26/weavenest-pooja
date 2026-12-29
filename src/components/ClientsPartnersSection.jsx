import React, { useEffect, useState } from 'react';
import { storeService } from '../services/storeService';
import { resolveMediaUrl } from '../services/apiClient';

function PlaceholderLogoSvg({ label = 'Logo Placeholder' }) {
  return (
    <svg
      className="partner-card__placeholder-svg"
      viewBox="0 0 180 80"
      role="img"
      aria-label={label}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="1" y="1" width="178" height="78" rx="6" fill="#faf6f0" stroke="#d8c8b6" strokeDasharray="4 4" />
      <circle cx="90" cy="31" r="13" fill="none" stroke="#8b6b56" strokeWidth="1.5" />
      <path d="M84 31 L88.5 35.5 L96.5 27.5" fill="none" stroke="#8b6b56" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <text
        x="90"
        y="59"
        textAnchor="middle"
        fill="#7c5c4a"
        fontSize="10"
        fontFamily="Georgia, serif"
        letterSpacing="1.6"
      >
        PARTNER LOGO
      </text>
    </svg>
  );
}

const PLACEHOLDER_SLOTS = [1, 2, 3, 4];

export default function ClientsPartnersSection() {
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const rows = await storeService.fetchPublishedPartners();
        if (!active) return;
        setPartners(rows);
      } catch (err) {
        if (!active) return;
        setError(err?.message || 'Unable to load clients and partners right now.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="partners-section" id="clients-partners">
      <div className="partners-section__inner">
        <div className="partners-section__header">
          <span className="partners-section__eyebrow">Trusted Associations</span>
          <h2 className="partners-section__title">Our Esteemed Clients &amp; Partners</h2>
          <p className="partners-section__subtitle">
            Building meaningful relationships through trust, quality and tradition.
          </p>
        </div>

        {error && (
          <div className="partners-section__state partners-section__state--error" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <div className="partners-section__grid">
            {PLACEHOLDER_SLOTS.map((idx) => (
              <div key={idx} className="partner-card partner-card--skeleton" aria-hidden="true">
                <div className="partner-card__logo-box" />
                <div className="partner-card__skeleton-line" />
              </div>
            ))}
          </div>
        ) : partners.length === 0 ? (
          <div className="partners-section__grid">
            {PLACEHOLDER_SLOTS.map((slot) => (
              <article key={slot} className="partner-card partner-card--placeholder">
                <div className="partner-card__logo-box">
                  <PlaceholderLogoSvg label={`Partner logo placeholder ${slot}`} />
                </div>
                <div className="partner-card__body">
                  <span className="partner-card__type">Client / Partner</span>
                  <h3 className="partner-card__name">Coming Soon</h3>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="partners-section__grid">
            {partners.map((item) => {
              const logoSrc = item.logo_url ? resolveMediaUrl(item.logo_url) : '';
              const isGenericName = !item.name || /^Client Partner \d+$/i.test(item.name.trim());
              const isLogimetrixLogo = String(item.logo_url || '').includes('WhatsApp-Image-2026-12-11-at-2.53.54-PM');
              const isGolfClubLogo = String(item.logo_url || '').includes('41-logo');

              const displayName = !isGenericName
                ? item.name
                : isLogimetrixLogo
                  ? 'Logimetrix Techsolutions'
                  : isGolfClubLogo
                    ? 'Golf Club'
                    : '';

              const displayDescription = item.description
                ? item.description
                : isLogimetrixLogo
                  ? 'Plot No. TC-A-1, Vibhuti Khand, Gomti Nagar, Lucknow, Uttar Pradesh 226010'
                  : isGolfClubLogo
                    ? 'Lucknow, Uttar Pradesh'
                    : '';

              return (
                <article key={item.partner_id} className="partner-card">
                  <div className="partner-card__logo-box">
                    {logoSrc ? (
                      <img
                        src={logoSrc}
                        alt={displayName || item.name}
                        className="partner-card__logo"
                        loading="lazy"
                      />
                    ) : (
                      <PlaceholderLogoSvg label={`${displayName || item.name} logo placeholder`} />
                    )}
                  </div>

                  <div className="partner-card__body">
                    <span className="partner-card__type">
                      {!item.association_type || String(item.association_type).toLowerCase() === 'partner'
                        ? 'Client'
                        : item.association_type}
                    </span>
                    {displayName && (
                      <h3 className="partner-card__name">{displayName}</h3>
                    )}
                    {displayDescription && (
                      <p className="partner-card__desc">{displayDescription}</p>
                    )}
                    {item.website_url && (
                      <a
                        href={item.website_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="partner-card__link"
                      >
                        Visit Website <span aria-hidden="true">→</span>
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
