import { useState, useRef, useEffect, useCallback } from 'react';

const DEFAULT_IMAGE_DURATION_MS = 4000;

/**
 * Reusable hook for an infinite mixed-media slider (video + images of any length).
 * Video slides play through until completion (`onEnded`), while image slides
 * advance automatically after `imageDurationMs` (or `slide.durationMs` per item).
 */
export function useInfiniteMediaSlider(
  slides = [],
  { imageDurationMs = DEFAULT_IMAGE_DURATION_MS } = {}
) {
  const totalSlides = slides.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState(-1);
  const videoRefs = useRef(new Map());

  const safeIndex = totalSlides > 0 ? activeIndex % totalSlides : 0;
  const currentSlide = totalSlides > 0 ? slides[safeIndex] : null;
  const currentMediaType = currentSlide ? currentSlide.mediaType || currentSlide.type : null;

  // Keep activeIndex in bounds when dynamic slides load or shrink
  useEffect(() => {
    if (totalSlides === 0) {
      setActiveIndex(0);
      setPrevIndex(-1);
    } else if (activeIndex >= totalSlides) {
      setActiveIndex(0);
      setPrevIndex(-1);
    }
  }, [totalSlides, activeIndex]);

  const setVideoRef = useCallback((slideId) => (node) => {
    if (node) {
      videoRefs.current.set(slideId, node);
    } else {
      videoRefs.current.delete(slideId);
    }
  }, []);

  const goTo = useCallback(
    (targetOrUpdater) => {
      if (totalSlides <= 1) return;
      setActiveIndex((current) => {
        const normalizedCurrent = current % totalSlides;
        const rawNext =
          typeof targetOrUpdater === 'function'
            ? targetOrUpdater(normalizedCurrent)
            : targetOrUpdater;
        const next = ((rawNext % totalSlides) + totalSlides) % totalSlides;
        if (next === normalizedCurrent) return normalizedCurrent;
        setPrevIndex(normalizedCurrent);
        return next;
      });
    },
    [totalSlides]
  );

  const goNext = useCallback(() => {
    goTo((current) => current + 1);
  }, [goTo]);

  const goPrev = useCallback(() => {
    goTo((current) => current - 1);
  }, [goTo]);

  // Synchronize video playback whenever the active slide changes
  useEffect(() => {
    videoRefs.current.forEach((videoEl, id) => {
      if (currentSlide && String(id) === String(currentSlide.id) && currentMediaType === 'video') {
        videoEl.currentTime = 0;
        videoEl.play().catch(() => {});
      } else {
        videoEl.pause();
      }
    });
  }, [safeIndex, currentSlide, currentMediaType]);

  // Schedule auto-advance for non-video slides; video slides advance via onEnded
  useEffect(() => {
    if (totalSlides <= 1 || !currentSlide || currentMediaType === 'video') {
      return undefined;
    }
    const delay = currentSlide.durationMs || imageDurationMs;
    const timer = setTimeout(goNext, delay);
    return () => clearTimeout(timer);
  }, [safeIndex, totalSlides, currentSlide, currentMediaType, imageDurationMs, goNext]);

  const handleVideoEnded = useCallback(
    (slideId) => {
      if (currentSlide && String(currentSlide.id) === String(slideId)) {
        goNext();
      }
    },
    [currentSlide, goNext]
  );

  return {
    activeIndex: safeIndex,
    prevIndex,
    totalSlides,
    currentSlide,
    goTo,
    goNext,
    goPrev,
    setVideoRef,
    handleVideoEnded,
  };
}
