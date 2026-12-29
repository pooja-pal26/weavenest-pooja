import React, { useEffect, useState } from 'react';
import { useInfiniteMediaSlider } from '../hooks/useInfiniteMediaSlider';
import { ArrowLeftIcon, ArrowRightIcon } from './Icons';
import { storeService } from '../services/storeService';
import { resolveMediaUrl } from '../services/apiClient';

const SLIDE_INTERVAL_MS = 4000;
const DEFAULT_SANDOOK_DESCRIPTION =
  'A timeless treasure of Indian craftsmanship, bringing generations of handloom heritage and exquisite sarees to your doorstep.';

function resolveSandookDescription(raw) {
  const clean = String(raw || '').trim();
  if (!clean || clean.length < 15 || !/\s/.test(clean)) {
    return DEFAULT_SANDOOK_DESCRIPTION;
  }
  return clean;
}

export default function HeroSection({
  slides = [],
  loading = false,
  onExploreCollection,
  onDiscoverStory,
  onNavigate,
}) {
  const [sandookSlides, setSandookSlides] = useState([]);

  useEffect(() => {
    let active = true;
    storeService
      .fetchPublishedSandookSlides()
      .then((rows) => {
        if (active) setSandookSlides(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {
        if (active) setSandookSlides([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const preparedSlides = React.useMemo(() => {
    const base = (slides || []).map((s) =>
      s?.mediaUrl?.includes('slider-festive-showcase.webp') && !s.durationMs
        ? { ...s, durationMs: 14000 }
        : s
    );
    const videoSlides = base.filter((s) => s?.mediaType === 'video');
    const otherSlides = base.filter((s) => s?.mediaType !== 'video');
    const mappedSandook = (sandookSlides || []).map((s) => {
      const isVid = /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(String(s.image_url || '').trim());
      return {
        id: `sandook-${s.slide_id}`,
        title: s.heading || 'Sandook by WeaveNest',
        description: resolveSandookDescription(s.description),
        mediaType: isVid ? 'video' : 'image',
        mediaUrl: resolveMediaUrl(s.image_url),
        ctaText: s.cta_text || 'Discover Our Story',
        ctaUrl: s.cta_url || '/our-story',
        isSandookHeroSlide: true,
        durationMs: 5500,
      };
    });
    return [...videoSlides, ...mappedSandook, ...otherSlides];
  }, [slides, sandookSlides]);

  const {
    activeIndex,
    prevIndex,
    totalSlides,
    currentSlide,
    goTo,
    goNext,
    goPrev,
    setVideoRef,
    handleVideoEnded,
  } = useInfiniteMediaSlider(preparedSlides, { imageDurationMs: SLIDE_INTERVAL_MS });

  const isVideoSlide = currentSlide?.mediaType === 'video';
  const isSandookHeroSlide = Boolean(currentSlide?.isSandookHeroSlide);
  const nextIndex = totalSlides > 0 ? (activeIndex + 1) % totalSlides : 0;

  const activeEyebrow = isSandookHeroSlide
    ? 'A FAMILY TRADITION REIMAGINED'
    : isVideoSlide
      ? 'THE FESTIVE COLLECTION'
      : currentSlide?.title || 'THE FESTIVE COLLECTION';

  const activeSubtitle =
    currentSlide?.description ||
    'Discover beautiful sarees and timeless silhouettes made for moments worth keeping.';

  const activeBottomLabel = isSandookHeroSlide
    ? 'Sandook Showcase'
    : isVideoSlide
      ? 'Featured in Film'
      : 'Featured Weave';
  const activeBottomTitle =
    currentSlide?.title || 'Deep Maroon Banarasi Brocade Silk Saree';

  const handleSandookCta = () => {
    const url = String(currentSlide?.ctaUrl || '').trim();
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
      className={`hero-section ${slides.length === 0 ? 'is-loading' : ''} ${
        isSandookHeroSlide ? 'is-sandook-active' : ''
      }`}
      id="top"
      aria-label="Hero showcase"
      aria-roledescription="carousel"
      aria-busy={loading}
    >
      {/* Dynamic Infinite Background Media Layer (Video + Images from Backend API) */}
      <div className="hero-media-layer">
        {preparedSlides.map((slide, idx) => {
          const isCurrent = idx === activeIndex;
          const isPrev = idx === prevIndex && idx !== activeIndex;
          const isInitialCurrent = isCurrent && prevIndex === activeIndex;
          const isNearActive = isCurrent || isPrev || idx === nextIndex;
          const isVideo = slide.mediaType === 'video';

          return (
            <div
              key={slide.id}
              className={`hero-slide-frame ${
                isInitialCurrent ? 'is-initial' : isCurrent ? 'is-open' : ''
              } ${isPrev ? 'is-prev' : ''} ${slide.isSandookHeroSlide ? 'is-sandook-frame' : ''}`}
              style={slide.isSandookHeroSlide ? { backgroundColor: '#fcf3e3' } : undefined}
              aria-hidden={!isCurrent}
            >
              {isVideo ? (
                <video
                  ref={setVideoRef(slide.id)}
                  className="hero-slide-media"
                  autoPlay={isCurrent}
                  muted
                  playsInline
                  preload={isNearActive ? 'auto' : 'metadata'}
                  poster={slide.thumbnailUrl || undefined}
                  onEnded={() => handleVideoEnded(slide.id)}
                  onError={() => handleVideoEnded(slide.id)}
                >
                  <source src={slide.mediaUrl} type="video/mp4" />
                  {slide.thumbnailUrl && (
                    <img
                      src={slide.thumbnailUrl}
                      alt={slide.title || 'Campaign film'}
                      className="hero-slide-media"
                    />
                  )}
                </video>
              ) : (
                <img
                  src={slide.mediaUrl || slide.thumbnailUrl}
                  alt={slide.title || 'WeaveNest showcase'}
                  className="hero-slide-media hero-slide-img"
                  style={
                    slide.mediaUrl?.includes('slider-festive-showcase.webp')
                      ? { objectPosition: 'center 48%' }
                      : slide.isSandookHeroSlide
                        ? { objectPosition: 'center center', transform: 'none' }
                        : undefined
                  }
                  loading={isNearActive ? 'eager' : 'lazy'}
                  decoding="async"
                  fetchPriority={idx === 0 ? 'high' : undefined}
                />
              )}
            </div>
          );
        })}

        {preparedSlides.length > 0 && !isSandookHeroSlide && (
          <div className="hero-gradient-overlay" aria-hidden="true" />
        )}
      </div>

      {/* Main Hero Copy Container */}
      <div className="container hero-content-container">
        <div
          key={currentSlide?.id || 'hero-copy'}
          className={`hero-copy ${isSandookHeroSlide ? 'hero-sandook-copy' : ''}`}
        >
          <div className="hero-eyebrow-row">
            <span className="hero-eyebrow">{activeEyebrow}</span>
            <span className="hero-eyebrow-line" aria-hidden="true" />
          </div>

          <h1 className="hero-title">
            {isSandookHeroSlide ? (
              currentSlide?.title || 'Sandook by WeaveNest'
            ) : (
              <>
                Tradition,
                <br />
                woven for today.
              </>
            )}
          </h1>

          <p className="hero-subtitle">{activeSubtitle}</p>

          <div className="hero-cta-row">
            <button
              type="button"
              className={`btn-primary-espresso hero-cta-btn ${
                isSandookHeroSlide ? 'hero-sandook-cta' : ''
              }`}
              onClick={isSandookHeroSlide ? handleSandookCta : onExploreCollection}
            >
              <span>
                {isSandookHeroSlide
                  ? currentSlide?.ctaText || 'Discover Our Story'
                  : 'Explore the Collection'}
              </span>
              <ArrowRightIcon size={15} />
            </button>

            {!isSandookHeroSlide && (
              <button
                type="button"
                className="btn-link-underline hero-link-btn"
                onClick={onDiscoverStory}
              >
                Discover our story
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Scalable Unnumbered Dots & Navigation Arrows (Video + All Image Slides) */}
      {totalSlides > 1 && (
        <div className="container hero-stage-bar">
          <div className="hero-stage-dots" role="tablist" aria-label="Hero showcase slides">
            {preparedSlides.map((slide, idx) => {
              const isActive = idx === activeIndex;
              const isSlideVideo = slide.mediaType === 'video';
              const duration = slide.durationMs || SLIDE_INTERVAL_MS;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`hero-dot ${isActive ? 'is-active' : ''} ${
                    isSlideVideo ? 'is-video-dot' : ''
                  }`}
                  onClick={() => goTo(idx)}
                  aria-label={`Show ${slide.title || 'slide'}`}
                >
                  {isActive && !isSlideVideo && (
                    <span
                      key={`progress-${activeIndex}`}
                      className="hero-dot-progress"
                      style={{ animationDuration: `${duration}ms` }}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="hero-stage-arrows">
            <button
              type="button"
              className="hero-stage-arrow-btn"
              onClick={goPrev}
              aria-label="Previous slide"
            >
              <ArrowLeftIcon size={14} />
            </button>
            <button
              type="button"
              className="hero-stage-arrow-btn"
              onClick={goNext}
              aria-label="Next slide"
            >
              <ArrowRightIcon size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Bottom Shoppable Commercial Bar */}
      <div className="hero-bottom-ad-bar">
        <div className="container hero-bottom-ad-inner">
          <div className="hero-bottom-ad-left">
            <span className="hero-bottom-ad-icon">✦</span>
            <div className="hero-bottom-ad-text">
              <strong>{activeBottomLabel}:</strong> {activeBottomTitle}
            </div>
          </div>

          <div className="hero-bottom-ad-center">
            <span>Pure Handwoven Zari</span>
            <span className="hero-bottom-ad-sep">&bull;</span>
            <span>Varanasi Heritage Weave</span>
          </div>

          <button
            type="button"
            className="hero-bottom-ad-btn"
            onClick={onExploreCollection}
          >
            <span>Explore the Collection</span>
            <ArrowRightIcon size={13} />
          </button>
        </div>
      </div>
    </section>
  );
}
