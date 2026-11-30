import React from 'react';

export default function HeritageBanner({
  quote = '',
  imageUrl = '',
  imageAlt = 'Heritage craftsmanship',
  active = true,
}) {
  if (!active || (!quote && !imageUrl)) return null;

  return (
    <section className="heritage-banner" aria-label="Heritage craftsmanship">
      {imageUrl && (
        <img
          src={imageUrl}
          alt={imageAlt}
          className="heritage-banner-img"
          loading="lazy"
        />
      )}
      <div className="heritage-banner-overlay" aria-hidden="true" />
      <div className="container heritage-banner-content">
        <div className="heritage-quote-block">
          <p className="heritage-quote">{quote}</p>
          <span className="heritage-quote-rule" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
