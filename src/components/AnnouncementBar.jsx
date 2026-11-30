import React from 'react';

export default function AnnouncementBar({ text = '', active = true }) {
  if (!active || !text) return null;

  return (
    <div className="announcement-bar" role="region" aria-label="Brand announcement">
      <div className="announcement-inner">
        <span className="announcement-rule" aria-hidden="true" />
        <p className="announcement-text">{text}</p>
        <span className="announcement-rule" aria-hidden="true" />
      </div>
    </div>
  );
}
