import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeftIcon, ArrowRightIcon } from './Icons';
import { storeService } from '../services/storeService';
import { resolveMediaUrl } from '../services/apiClient';

const AUTO_SLIDE_MS = 5500;

export default function SandookEditorialSection({ onDiscoverStory, onNavigate }) {
  const sectionRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);
  const [slides, setSlides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.14 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    const loadSlides = async () => {
      setLoading(true);
      try {
        const rows = await storeService.fetchPublishedSandookSlides();
        if (!active) return;
        setSlides(rows);
        setActiveIndex(0);
      } catch {
        if (!active) return;
        setSlides([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadSlides();
    return () => {
      active = false;
    };
  }, []);

  const totalSlides = slides.length;

  useEffect(() => {
    if (totalSlides <= 1 || isPaused) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % totalSlides);
    }, AUTO_SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [totalSlides, isPaused]);

  const handlePrev = useCallback(() => {
    if (totalSlides <= 1) return;
    setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  const handleNext = useCallback(() => {
    if (totalSlides <= 1) return;
    setActiveIndex((prev) => (prev + 1) % totalSlides);
  }, [totalSlides]);

  const currentSlide = totalSlides > 0 ? slides[activeIndex % totalSlides] : null;

  const handleCtaClick = () => {
    const url = String(currentSlide?.cta_url || '').trim();
    if (url.startsWith('/') && typeof onNavigate === 'function') {
      onNavigate(url);
      return;
    }
    if (/^https?:\/\//i.test(url)) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    onDiscoverStory?.();
  };

  return (
    <section
      id="sandook-by-weavenest"
      ref={sectionRef}
      className={`sandook-editorial-section ${isVisible ? 'is-visible' : ''}`}
      aria-labelledby="sandook-editorial-heading"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      <div className="container">
        {loading ? (
          <div className="sandook-editorial-grid sandook-slider-empty">
            <div className="sandook-editorial-media sandook-slider-skeleton" aria-hidden="true" />
            <div className="sandook-editorial-copy">
              <div className="sandook-editorial-eyebrow-row">
                <span className="sandook-editorial-eyebrow">A FAMILY TRADITION REIMAGINED</span>
                <span className="sandook-editorial-rule" aria-hidden="true" />
              </div>
              <h2 id="sandook-editorial-heading" className="sandook-editorial-title">
                Sandook by WeaveNest
              </h2>
              <p className="sandook-editorial-desc">Loading Sandook showcase...</p>
            </div>
          </div>
        ) : !currentSlide ? (
          <div className="sandook-editorial-grid">
            <div className="sandook-editorial-media">
              <img
                src={resolveMediaUrl('/uploads/sandook/sandook-weavenest.webp')}
                alt="Traditional carved wooden Sandook chest holding a handwoven Banarasi silk saree"
                loading="lazy"
                decoding="async"
              />
            </div>

            <div className="sandook-editorial-copy">
              <div className="sandook-editorial-eyebrow-row">
                <span className="sandook-editorial-eyebrow">A FAMILY TRADITION REIMAGINED</span>
                <span className="sandook-editorial-rule" aria-hidden="true" />
              </div>

              <h2 id="sandook-editorial-heading" className="sandook-editorial-title">
                Sandook by WeaveNest
              </h2>

              <p className="sandook-editorial-tagline">
                A Treasure of Tradition, Delivered to Your Doorstep.
              </p>

              <p className="sandook-editorial-desc">
                Before boutiques existed, Indian families gathered around the family sandook&mdash;unfolding
                treasured Banarasi silks and heirloom weaves saved for life&apos;s most sacred milestones.
                With Sandook by WeaveNest, we revive that intimate ritual, bringing handpicked, loom-fresh
                artistry directly to your living room to drape, feel, and cherish with your loved ones.
              </p>

              <button
                type="button"
                className="btn-primary-espresso sandook-editorial-cta"
                onClick={onDiscoverStory}
              >
                <span>Discover Our Story</span>
                <ArrowRightIcon size={15} />
              </button>
            </div>
          </div>
        ) : (
          <div className="sandook-editorial-grid">
            <div className="sandook-editorial-media sandook-slider-media-wrap">
              {slides.map((slide, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <img
                    key={slide.slide_id}
                    src={resolveMediaUrl(slide.image_url)}
                    alt={slide.heading || 'Sandook by WeaveNest'}
                    className={`sandook-slider-img ${isActive ? 'is-active' : ''}`}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                  />
                );
              })}

              {totalSlides > 1 && (
                <>
                  <button
                    type="button"
                    className="sandook-slider-arrow sandook-slider-arrow--prev"
                    onClick={handlePrev}
                    aria-label="Previous Sandook slide"
                  >
                    <ArrowLeftIcon size={15} />
                  </button>
                  <button
                    type="button"
                    className="sandook-slider-arrow sandook-slider-arrow--next"
                    onClick={handleNext}
                    aria-label="Next Sandook slide"
                  >
                    <ArrowRightIcon size={15} />
                  </button>
                </>
              )}
            </div>

            <div className="sandook-editorial-copy sandook-slider-copy" key={currentSlide.slide_id}>
              <div className="sandook-editorial-eyebrow-row">
                <span className="sandook-editorial-eyebrow">A FAMILY TRADITION REIMAGINED</span>
                <span className="sandook-editorial-rule" aria-hidden="true" />
              </div>

              <h2 id="sandook-editorial-heading" className="sandook-editorial-title">
                {currentSlide.heading}
              </h2>

              {currentSlide.subtitle && (
                <p className="sandook-editorial-tagline">{currentSlide.subtitle}</p>
              )}

              {currentSlide.description && (
                <p className="sandook-editorial-desc">{currentSlide.description}</p>
              )}

              {(currentSlide.cta_text || currentSlide.cta_url) && (
                <button
                  type="button"
                  className="btn-primary-espresso sandook-editorial-cta"
                  onClick={handleCtaClick}
                >
                  <span>{currentSlide.cta_text || 'Discover Our Story'}</span>
                  <ArrowRightIcon size={15} />
                </button>
              )}

              {totalSlides > 1 && (
                <div className="sandook-slider-dots" role="tablist" aria-label="Sandook slides">
                  {slides.map((slide, idx) => (
                    <button
                      key={slide.slide_id}
                      type="button"
                      role="tab"
                      aria-selected={idx === activeIndex}
                      aria-label={`Show slide ${idx + 1}: ${slide.heading}`}
                      className={`sandook-slider-dot ${idx === activeIndex ? 'is-active' : ''}`}
                      onClick={() => setActiveIndex(idx)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
