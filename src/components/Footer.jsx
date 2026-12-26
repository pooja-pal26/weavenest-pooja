import React from 'react';
import {
  SocialInstagramIcon,
  SocialFacebookIcon,
} from './Icons';

const weavenestLogo = '/assets/weavenest-logo.png';

const VERIFIED_SOCIAL_LINKS = [
  {
    platform: 'instagram',
    label: 'Instagram',
    url: 'https://www.instagram.com/weavenest.in',
    Icon: SocialInstagramIcon,
  },
  {
    platform: 'facebook',
    label: 'Facebook',
    url: 'https://www.facebook.com/people/Weavenest/61597421833081/',
    Icon: SocialFacebookIcon,
  },
];

export default function Footer({ config, onNavigate, onNotify }) {
  if (!config) {
    return <footer className="site-footer" aria-busy="true" />;
  }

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
          <div className="footer-brand-top">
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

          <div className="footer-socials" aria-label="Social media">
            {VERIFIED_SOCIAL_LINKS.map(({ platform, label, url, Icon }) => (
              <a
                key={platform}
                href={url}
                aria-label={label}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon />
              </a>
            ))}
          </div>

          <address className="footer-brand-address">
            <a
              href="https://www.google.com/maps/search/?api=1&query=Plot+No.+TC-A-1%2C+Vibhuti+Khand%2C+Gomti+Nagar%2C+Lucknow%2C+Uttar+Pradesh+226010"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-address-link"
            >
              Plot No. TC-A-1, Vibhuti Khand, Gomti Nagar, Lucknow, Uttar Pradesh 226010
            </a>
            <br />
            809, 810
          </address>
        </div>

        <div className="footer-links-pair">
          {(config.linkColumns || []).map((col) => (
            <div key={col.heading} className="footer-links-col">
              <h3 className="footer-col-heading">{col.heading}</h3>
              <ul className="footer-link-list">
                {(col.links || []).map((item) => (
                  <li key={`${col.heading}-${item.route}-${item.label}`}>
                    <a
                      href={item.route || '/'}
                      className="footer-link-btn"
                      onClick={(e) => {
                        if (!/^https?:\/\//i.test(item.route || '')) {
                          e.preventDefault();
                          handleLinkClick(item);
                        }
                      }}
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {(config.legalLinks || []).length > 0 && (
          <div className="footer-links-col footer-legal-col">
            <h3 className="footer-col-heading">Policies</h3>
            <ul className="footer-link-list">
              {config.legalLinks.map((legal) => (
                <li key={`${legal.route}-${legal.label}`}>
                  <a
                    href={legal.route || '/'}
                    className="footer-link-btn"
                    onClick={(e) => {
                      if (!/^https?:\/\//i.test(legal.route || '')) {
                        e.preventDefault();
                        handleLinkClick(legal);
                      }
                    }}
                  >
                    {legal.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="container footer-bottom-bar">
        <p className="footer-copyright">{config.copyrightText}</p>
      </div>
    </footer>
  );
}
