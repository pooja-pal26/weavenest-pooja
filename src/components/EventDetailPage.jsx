import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { storeService } from '../services/storeService';
import { resolveMediaUrl } from '../services/apiClient';

function formatEventDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function EventDetailPage({ idOrSlug, onBack }) {
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lightboxIndex, setLightboxIndex] = useState(-1);

  useEffect(() => {
    let active = true;
    const loadDetail = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await storeService.fetchEventDetail(idOrSlug);
        if (!active) return;
        setEvent(data);
      } catch (err) {
        if (!active) return;
        setError(err?.message || 'Unable to load this event.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDetail();
    return () => {
      active = false;
    };
  }, [idOrSlug]);

  const photos = useMemo(() => {
    const mediaList = Array.isArray(event?.media) ? event.media : [];
    return mediaList.filter((m) => m.media_type === 'image');
  }, [event]);

  const videos = useMemo(() => {
    const mediaList = Array.isArray(event?.media) ? event.media : [];
    return mediaList.filter((m) => m.media_type === 'video');
  }, [event]);

  const closeLightbox = useCallback(() => setLightboxIndex(-1), []);
  const showPrev = useCallback(() => {
    setLightboxIndex((prev) => (photos.length ? (prev - 1 + photos.length) % photos.length : -1));
  }, [photos.length]);
  const showNext = useCallback(() => {
    setLightboxIndex((prev) => (photos.length ? (prev + 1) % photos.length : -1));
  }, [photos.length]);

  useEffect(() => {
    if (lightboxIndex < 0) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') showPrev();
      else if (e.key === 'ArrowRight') showNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, closeLightbox, showPrev, showNext]);

  if (loading) {
    return (
      <div className="event-detail-page">
        <div className="event-detail-page__inner">
          <div className="event-detail-page__state">Loading event gallery...</div>
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="event-detail-page">
        <div className="event-detail-page__inner">
          <button type="button" className="event-detail-page__back" onClick={onBack}>
            ← Back to Home
          </button>
          <div className="event-detail-page__state event-detail-page__state--error">
            {error || 'Event not found.'}
          </div>
        </div>
      </div>
    );
  }

  const coverUrl = event.cover_image_url ? resolveMediaUrl(event.cover_image_url) : '';
  const venue = event.venue || null;
  const activePhoto = lightboxIndex >= 0 && photos[lightboxIndex] ? photos[lightboxIndex] : null;

  return (
    <div className="event-detail-page">
      <div className="event-detail-page__inner">
        <button type="button" className="event-detail-page__back" onClick={onBack}>
          ← Back to Events &amp; Experiences
        </button>

        <header className="event-detail-hero">
          <div className="event-detail-hero__meta">
            {venue && (
              <span className="event-detail-hero__venue">
                {venue.name}{venue.city ? ` • ${venue.city}` : ''}
              </span>
            )}
            <h1 className="event-detail-hero__title">{event.title}</h1>
            {event.event_date && (
              <p className="event-detail-hero__date">{formatEventDate(event.event_date)}</p>
            )}
            {venue?.address && (
              <p className="event-detail-hero__address">{venue.address}</p>
            )}
            {event.description && (
              <p className="event-detail-hero__description">{event.description}</p>
            )}
          </div>

          {coverUrl && (
            <div className="event-detail-hero__cover-wrap">
              <img
                src={coverUrl}
                alt={event.title}
                className="event-detail-hero__cover"
              />
            </div>
          )}
        </header>

        {photos.length === 0 && videos.length === 0 ? (
          <div className="event-detail-page__state">
            Photos and videos from this event will be added soon.
          </div>
        ) : (
          <>
            {photos.length > 0 && (
              <section className="event-gallery-block" aria-label="Event Photographs">
                <div className="event-gallery-block__head">
                  <h2 className="event-gallery-block__title">Photographs</h2>
                  <span className="event-gallery-block__count">
                    {photos.length} {photos.length === 1 ? 'Photo' : 'Photos'}
                  </span>
                </div>

                <div className="event-photo-grid">
                  {photos.map((photo, idx) => (
                    <button
                      key={photo.media_id}
                      type="button"
                      className="event-photo-item"
                      onClick={() => setLightboxIndex(idx)}
                      aria-label={photo.caption || `Open photo ${idx + 1}`}
                    >
                      <img
                        src={resolveMediaUrl(photo.media_url)}
                        alt={photo.caption || `${event.title} photo ${idx + 1}`}
                        className="event-photo-item__img"
                        loading="lazy"
                      />
                    </button>
                  ))}
                </div>
              </section>
            )}

            {videos.length > 0 && (
              <section className="event-gallery-block" aria-label="Event Videos">
                <div className="event-gallery-block__head">
                  <h2 className="event-gallery-block__title">Videos</h2>
                  <span className="event-gallery-block__count">
                    {videos.length} {videos.length === 1 ? 'Video' : 'Videos'}
                  </span>
                </div>

                <div className="event-video-grid">
                  {videos.map((video) => (
                    <div key={video.media_id} className="event-video-card">
                      <video
                        className="event-video-card__player"
                        src={resolveMediaUrl(video.media_url)}
                        controls
                        preload="metadata"
                        playsInline
                      />
                      {video.caption && (
                        <p className="event-video-card__caption">{video.caption}</p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>

      {activePhoto && (
        <div
          className="event-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Event photo lightbox"
          onClick={closeLightbox}
        >
          <div className="event-lightbox__content" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="event-lightbox__close"
              onClick={closeLightbox}
              aria-label="Close lightbox"
            >
              ×
            </button>

            {photos.length > 1 && (
              <button
                type="button"
                className="event-lightbox__nav event-lightbox__nav--prev"
                onClick={showPrev}
                aria-label="Previous photo"
              >
                ‹
              </button>
            )}

            <figure className="event-lightbox__figure">
              <img
                src={resolveMediaUrl(activePhoto.media_url)}
                alt={activePhoto.caption || event.title}
                className="event-lightbox__img"
              />
              <figcaption className="event-lightbox__caption">
                <span>{activePhoto.caption || event.title}</span>
                <span className="event-lightbox__counter">
                  {lightboxIndex + 1} / {photos.length}
                </span>
              </figcaption>
            </figure>

            {photos.length > 1 && (
              <button
                type="button"
                className="event-lightbox__nav event-lightbox__nav--next"
                onClick={showNext}
                aria-label="Next photo"
              >
                ›
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
