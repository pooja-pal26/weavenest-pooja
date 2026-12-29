import React, { useEffect, useRef, useState } from 'react';
import { ArrowRightIcon } from './Icons';
import { resolveMediaUrl } from '../services/apiClient';

export default function SandookEditorialSection({ onDiscoverStory }) {
  const sectionRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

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

  return (
    <section
      id="sandook-by-weavenest"
      ref={sectionRef}
      className={`sandook-editorial-section ${isVisible ? 'is-visible' : ''}`}
      aria-labelledby="sandook-editorial-heading"
    >
      <div className="container sandook-editorial-grid">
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
    </section>
  );
}
