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

export default function EventsSection({ onSelectEvent }) {
  const [venues, setVenues] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedVenueId, setSelectedVenueId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadEvents = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await storeService.fetchPublishedEvents(selectedVenueId);
        if (!active) return;
        setVenues(res.venues || []);
        setEvents(res.events || []);
      } catch (err) {
        if (!active) return;
        setError(err?.message || 'Unable to load events right now.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadEvents();
    return () => {
      active = false;
    };
  }, [selectedVenueId]);

  const handleOpenEvent = (ev) => {
    if (!ev || typeof onSelectEvent !== 'function') return;
    onSelectEvent(ev);
  };

  return (
    <section className="events-section" id="our-events">
      <div className="events-section__inner">
        <div className="events-section__header">
          <div className="events-section__intro">
            <span className="events-section__eyebrow">Exhibitions &amp; Trunk Shows</span>
            <h2 className="events-section__title">Our Events &amp; Experiences</h2>
            <p className="events-section__subtitle">
              Step into the world of WeaveNest through our curated exhibitions, private showcases,
              and heritage trunk shows across cities. Explore moments captured from each gathering.
            </p>
          </div>

          <div className="events-section__controls">
            <label className="events-section__filter-label" htmlFor="events-venue-filter">
              Filter by Venue
            </label>
            <select
              id="events-venue-filter"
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
                  <div className="event-card__skeleton-line event-card__skeleton-line--short" />
                </div>
              </div>
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="events-section__state">
            <p className="events-section__empty-title">No events published yet</p>
            <p className="events-section__empty-text">
              {selectedVenueId
                ? 'There are no published events for this venue yet. Choose "All Events" to explore other showcases.'
                : 'Upcoming WeaveNest exhibitions and gallery moments will appear here as soon as they are published.'}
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
                  onClick={() => handleOpenEvent(ev)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleOpenEvent(ev);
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
                    <h3 className="event-card__title">{ev.title}</h3>
                    {dateLabel && <p className="event-card__date">{dateLabel}</p>}
                    <span className="event-card__cta">
                      View Gallery <span aria-hidden="true">→</span>
                    </span>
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
