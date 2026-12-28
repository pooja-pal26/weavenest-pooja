import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { storeService } from '../services/storeService';
import { resolveMediaUrl } from '../services/apiClient';

export default function GalleryPage({ onSelectEvent, onOpenEvents }) {
  const [venues, setVenues] = useState([]);
  const [events, setEvents] = useState([]);
  const [media, setMedia] = useState([]);
  const [selectedVenueId, setSelectedVenueId] = useState('');
  const [selectedEventId, setSelectedEventId] = useState('');
  const [mediaTab, setMediaTab] = useState('all'); // 'all' | 'image' | 'video'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lightboxIndex, setLightboxIndex] = useState(-1);

  useEffect(() => {
    let active = true;
    const loadGallery = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await storeService.fetchPublishedGallery({
          venueId: selectedVenueId,
          eventId: selectedEventId,
          mediaType: mediaTab === 'all' ? '' : mediaTab,
        });
        if (!active) return;
        setVenues(res.venues || []);
        setEvents(res.events || []);
        setMedia(res.media || []);
      } catch (err) {
        if (!active) return;
        setError(err?.message || 'Unable to load gallery right now.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadGallery();
    return () => {
      active = false;
    };
  }, [selectedVenueId, selectedEventId, mediaTab]);

  const photos = useMemo(
    () => media.filter((item) => item.media_type === 'image'),
    [media]
  );

  const videos = useMemo(
    () => media.filter((item) => item.media_type === 'video'),
    [media]
  );

  const filteredEvents = useMemo(() => {
    if (!selectedVenueId) return events;
    return events.filter((ev) => String(ev.venue?.venue_id || '') === String(selectedVenueId));
  }, [events, selectedVenueId]);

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

  const activePhoto = lightboxIndex >= 0 && photos[lightboxIndex] ? photos[lightboxIndex] : null;

  return (
    <div className="gallery-page">
      <div className="events-section__inner">
        <div className="events-section__header">
          <div className="events-section__intro">
            <span className="events-section__eyebrow">Visual Archive</span>
            <h1 className="events-section__title">WeaveNest Gallery</h1>
            <p className="events-section__subtitle">
              Explore photographs and films captured across our handloom exhibitions, trunk shows,
              and community gatherings.
            </p>
          </div>

          {typeof onOpenEvents === 'function' && (
            <button
              type="button"
              className="events-page__switch-btn"
              onClick={onOpenEvents}
            >
              ← Browse Events
            </button>
          )}
        </div>

        <div className="gallery-filters">
          <div className="gallery-filters__tabs" role="tablist" aria-label="Media type">
            <button
              type="button"
              role="tab"
              aria-selected={mediaTab === 'all'}
              className={`gallery-filters__tab ${mediaTab === 'all' ? 'is-active' : ''}`}
              onClick={() => setMediaTab('all')}
            >
              All Media
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mediaTab === 'image'}
              className={`gallery-filters__tab ${mediaTab === 'image' ? 'is-active' : ''}`}
              onClick={() => setMediaTab('image')}
            >
              Photographs
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mediaTab === 'video'}
              className={`gallery-filters__tab ${mediaTab === 'video' ? 'is-active' : ''}`}
              onClick={() => setMediaTab('video')}
            >
              Videos
            </button>
          </div>

          <div className="gallery-filters__selects">
            <select
              aria-label="Filter gallery by venue"
              className="events-section__select"
              value={selectedVenueId}
              onChange={(e) => {
                setSelectedVenueId(e.target.value);
                setSelectedEventId('');
              }}
            >
              <option value="">All Venues</option>
              {venues.map((v) => (
                <option key={v.venue_id} value={String(v.venue_id)}>
                  {v.name}{v.city ? ` — ${v.city}` : ''}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter gallery by event"
              className="events-section__select"
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
            >
              <option value="">All Events</option>
              {filteredEvents.map((ev) => (
                <option key={ev.event_id} value={String(ev.event_id)}>
                  {ev.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="events-section__state events-section__state--error" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <div className="events-section__state">Loading gallery...</div>
        ) : photos.length === 0 && videos.length === 0 ? (
          <div className="events-section__state">
            <p className="events-section__empty-title">No gallery media published yet</p>
            <p className="events-section__empty-text">
              Photos and videos uploaded to published events will appear here automatically.
            </p>
          </div>
        ) : (
          <>
            {photos.length > 0 && (mediaTab === 'all' || mediaTab === 'image') && (
              <section className="event-gallery-block" aria-label="Photographs">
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
                    >
                      <img
                        src={resolveMediaUrl(photo.media_url)}
                        alt={photo.caption || photo.event?.title || 'Event photo'}
                        className="event-photo-item__img"
                        loading="lazy"
                      />
                    </button>
                  ))}
                </div>
              </section>
            )}

            {videos.length > 0 && (mediaTab === 'all' || mediaTab === 'video') && (
              <section className="event-gallery-block" aria-label="Videos">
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
                      <div className="event-video-card__caption">
                        {video.event && (
                          <button
                            type="button"
                            className="gallery-video-event-link"
                            onClick={() => onSelectEvent?.(video.event)}
                          >
                            {video.event.title}
                            {video.event.venue?.name ? ` • ${video.event.venue.name}` : ''}
                          </button>
                        )}
                        {video.caption && <p className="gallery-video-note">{video.caption}</p>}
                      </div>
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
          aria-label="Gallery photo lightbox"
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
                alt={activePhoto.caption || activePhoto.event?.title || 'Gallery photo'}
                className="event-lightbox__img"
              />
              <figcaption className="event-lightbox__caption">
                <span>
                  {activePhoto.event?.title || ''}
                  {activePhoto.caption ? ` — ${activePhoto.caption}` : ''}
                </span>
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
