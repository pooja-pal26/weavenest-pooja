import React, { useEffect, useState } from 'react';
import { storeService } from '../services/storeService';
import { resolveMediaUrl } from '../services/apiClient';

function formatEventDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function EventsPage({ onSelectEvent, onOpenGallery }) {
  const [venues, setVenues] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedVenueId, setSelectedVenueId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await storeService.fetchPublishedEvents(selectedVenueId);
        if (!active) return;
        setVenues(res.venues || []);
        setEvents(res.events || []);
      } catch (err) {
        if (!active) return;
        setError(err?.message || 'Unable to load events.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [selectedVenueId]);

  return (
    <div className="events-page">
      <div className="events-section__inner">
        <div className="events-section__header">
          <div className="events-section__intro">
            <span className="events-section__eyebrow">Exhibitions &amp; Trunk Shows</span>
            <h1 className="events-section__title">WeaveNest Events</h1>
            <p className="events-section__subtitle">
              Discover where WeaveNest is hosting heritage showcases, trunk shows, and private
              exhibitions across cities. Select a venue or explore an event to view its full details.
            </p>
          </div>

          <div className="events-page__actions">
            <div className="events-section__controls">
              <label className="events-section__filter-label" htmlFor="events-page-venue-filter">
                Filter by Venue
              </label>
              <select
                id="events-page-venue-filter"
                className="events-section__select"
                value={selectedVenueId}
                onChange={(e) => setSelectedVenueId(e.target.value)}
              >
                <option value="">All Events</option>
                {venues.map((v) => (
                  <option key={v.venue_id} value={String(v.venue_id)}>
                    {v.name}{v.city ? ` — ${v.city}` : ''}
                  </option>
                ))}
              </select>
            </div>

            {typeof onOpenGallery === 'function' && (
              <button
                type="button"
                className="events-page__switch-btn"
                onClick={onOpenGallery}
              >
                View Full Gallery →
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="events-section__state events-section__state--error" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <div className="events-section__grid">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="event-card event-card--skeleton" aria-hidden="true">
                <div className="event-card__media" />
                <div className="event-card__body">
                  <div className="event-card__skeleton-line event-card__skeleton-line--short" />
                  <div className="event-card__skeleton-line" />
                </div>
              </div>
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="events-section__state">
            <p className="events-section__empty-title">No events published yet</p>
            <p className="events-section__empty-text">
              {selectedVenueId
                ? 'No published events found for this venue. Switch to "All Events" to see other showcases.'
                : 'Upcoming WeaveNest exhibitions and showcases will appear here once published.'}
            </p>
          </div>
        ) : (
          <div className="events-section__grid">
            {events.map((ev) => {
              const coverUrl = ev.cover_image_url ? resolveMediaUrl(ev.cover_image_url) : '';
              const venueLabel = ev.venue
                ? `${ev.venue.name}${ev.venue.city ? `, ${ev.venue.city}` : ''}`
                : '';
              const dateLabel = formatEventDate(ev.event_date);

              return (
                <article
                  key={ev.event_id}
                  className="event-card"
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectEvent?.(ev)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectEvent?.(ev);
                    }
                  }}
                >
                  <div className="event-card__media">
                    {coverUrl ? (
                      <img
                        src={coverUrl}
                        alt={ev.title}
                        className="event-card__img"
                        loading="lazy"
                      />
                    ) : (
                      <div className="event-card__placeholder">
                        <span>WeaveNest Showcase</span>
                      </div>
                    )}
                    {ev.media_count > 0 && (
                      <span className="event-card__badge">
                        {ev.media_count} {ev.media_count === 1 ? 'Moment' : 'Moments'}
                      </span>
                    )}
                  </div>

                  <div className="event-card__body">
                    {venueLabel && <p className="event-card__venue">{venueLabel}</p>}
                    <h2 className="event-card__title">{ev.title}</h2>
                    {dateLabel && <p className="event-card__date">{dateLabel}</p>}
                    {ev.description && (
                      <p className="event-card__desc">{ev.description}</p>
                    )}
                    <span className="event-card__cta">
                      View Event Details <span aria-hidden="true">→</span>
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
