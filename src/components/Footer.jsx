import React, { useState } from 'react';
import { storeService } from '../services/storeService';
import weavenestLogo from '../assets/weavenest-logo.png';
import {
  ArrowRightIcon,
  TruckIcon,
  SocialInstagramIcon,
  SocialYouTubeIcon,
  SocialPinterestIcon,
  SocialFacebookIcon,
  SocialLinkedInIcon,
} from './Icons';

const SOCIAL_ICON_MAP = {
  instagram: SocialInstagramIcon,
  youtube: SocialYouTubeIcon,
  pinterest: SocialPinterestIcon,
  facebook: SocialFacebookIcon,
  linkedin: SocialLinkedInIcon,
};

export default function Footer({ config, onNavigate, onNotify }) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  if (!config) {
    return <footer className="site-footer" aria-busy="true" />;
  }

  const handleSubscribe = async (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      onNotify('Please enter a valid email address.');
      return;
    }
    await storeService.subscribeNewsletter(trimmed);
    setSubscribed(true);
    setEmail('');
    onNotify('Welcome to The Weavenest family! You are subscribed.');
  };

  const handleLinkClick = (item) => {
    if (!item?.route) return;
    if (/^https?:\/\//i.test(item.route)) {
      window.open(item.route, '_blank', 'noopener,noreferrer');
      return;
    }
    onNavigate(item.route);
  };

  const taglineLines = String(config.tagline || '').split('\n');

  return (
    <footer className="site-footer">
      <div className="container footer-top-grid">
        <div className="footer-brand-col">
          <a
            href="/"
            aria-label="The Weavenest Home"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
          >
            <img
              src={config.logoUrl || weavenestLogo}
              alt={config.logoAlt || 'WeaveNest'}
              className="footer-logo-img"
              onError={(e) => {
                if (e.currentTarget.src !== weavenestLogo) {
                  e.currentTarget.src = weavenestLogo;
                }
              }}
            />
          </a>
          <span className="footer-brand-divider" aria-hidden="true" />
          <p className="footer-brand-tagline">
            {taglineLines.map((line, idx) => (
              <React.Fragment key={idx}>
                {line}
                {idx < taglineLines.length - 1 && <br />}
              </React.Fragment>
            ))}
          </p>
        </div>

        <div className="footer-links-pair">
          {(config.linkColumns || []).map((col) => (
            <div key={col.heading} className="footer-links-col">
              <h3 className="footer-col-heading">{col.heading}</h3>
              <ul className="footer-link-list">
                {(col.links || []).map((item) => (
                  <li key={`${col.heading}-${item.route}-${item.label}`}>
                    <button
                      type="button"
                      className="footer-link-btn"
                      onClick={() => handleLinkClick(item)}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="footer-newsletter-col">
          <h3 className="footer-col-heading">{config.newsletterHeading}</h3>
          <form className="newsletter-form" onSubmit={handleSubscribe} noValidate>
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              className="newsletter-input"
              placeholder={
                subscribed ? config.newsletterSuccessText : config.newsletterPlaceholder
              }
              value={email}
              onChange={(e) => {
                setSubscribed(false);
                setEmail(e.target.value);
              }}
            />
            <button
              type="submit"
              className="newsletter-submit-btn"
              aria-label="Subscribe to newsletter"
            >
              <ArrowRightIcon size={16} />
            </button>
          </form>
          {config.shippingNote && (
            <p className="footer-shipping-note">
              <TruckIcon size={16} />
              <span>{config.shippingNote}</span>
            </p>
          )}
        </div>
      </div>

      <div className="container footer-bottom-bar">
        <div className="footer-socials" aria-label="Social media">
          {(config.socialLinks || []).map((social) => {
            const IconComponent =
              SOCIAL_ICON_MAP[String(social.platform || '').toLowerCase()];
            if (!IconComponent) return null;
            const isExternal = /^https?:\/\//i.test(social.url || '');
            return (
              <a
                key={`${social.platform}-${social.label}`}
                href={social.url || `#${social.platform}`}
                aria-label={social.label || social.platform}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noopener noreferrer' : undefined}
                onClick={(e) => {
                  if (!isExternal) {
                    e.preventDefault();
                    if (social.toastMessage) {
                      onNotify(social.toastMessage);
                    }
                  }
                }}
              >
                <IconComponent />
              </a>
            );
          })}
          <span className="footer-social-sep" aria-hidden="true" />
        </div>

        <p className="footer-copyright">{config.copyrightText}</p>

        <div className="footer-legal-links">
          {(config.legalLinks || []).map((legal, idx) => (
            <React.Fragment key={`${legal.route}-${legal.label}`}>
              {idx > 0 && <span aria-hidden="true">|</span>}
              <button type="button" onClick={() => handleLinkClick(legal)}>
                {legal.label}
              </button>
            </React.Fragment>
          ))}
        </div>
      </div>
    </footer>
  );
}
