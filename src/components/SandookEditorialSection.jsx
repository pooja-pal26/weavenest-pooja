import React, { useEffect, useRef, useState } from 'react';
import { ArrowRightIcon } from './Icons';
import { resolveMediaUrl } from '../services/apiClient';

export default function SandookEditorialSection() {
  const sectionRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);
  const [expanded, setExpanded] = useState(false);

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
        <div className="sandook-editorial-media-col">
          <div className="sandook-editorial-media">
            <img
              src={resolveMediaUrl('/uploads/sandook/sandook-weavenest.webp')}
              alt="Traditional carved wooden Sandook chest holding a handwoven Banarasi silk saree"
              loading="lazy"
              decoding="async"
            />
          </div>
          {expanded && (
            <div className="sandook-editorial-media">
              <img
                src={resolveMediaUrl('/uploads/sandook/ddlj.webp')}
                alt="Classic Bollywood family saree shopping moment"
                loading="lazy"
                decoding="async"
              />
            </div>
          )}
        </div>

        <div className="sandook-editorial-copy">
          <div className="sandook-editorial-eyebrow-row">
            <span className="sandook-editorial-eyebrow">THE THOUGHT BEHIND THE CAMPAIGN</span>
            <span className="sandook-editorial-rule" aria-hidden="true" />
          </div>

          <h2 id="sandook-editorial-heading" className="sandook-editorial-title">
            Sandook by WeaveNest
          </h2>

          <p className="sandook-editorial-tagline">
            &ldquo;Jab Saree Ki Shopping Bhi Ban Jaaye Ek Jashn!&rdquo;
          </p>

          <p className="sandook-editorial-desc">
            Remember the beautiful Bollywood moments when saree shopping was not just about selecting
            an outfit, but about bringing the entire family together? Think of the memorable
            saree-shopping moments from <em>Dilwale Dulhania Le Jayenge</em> &ndash; Himani Shivpuri
            exploring sarees, while Shah Rukh Khan, watching from behind the window, keeps approving
            and disapproving the selections.
          </p>

          <p className="sandook-editorial-desc">
            It is this delightful combination of opinions, excitement, laughter and playful
            disagreements that makes traditional Indian saree shopping such a cherished experience.
            SANDOOK by WEAVE NEST aims to bring back this very experience, with a refreshing new
            approach.
          </p>

          {expanded && (
            <div className="sandook-editorial-expanded">
              <p className="sandook-editorial-desc">
                Imagine the convenience of having an entire curated saree collection delivered to
                your doorstep. A beautifully presented Sandook arrives at your home, carrying
                exquisite sarees and traditional weaves sourced from talented artisans and weavers
                across India.
              </p>

              <p className="sandook-editorial-desc">
                Now, instead of visiting multiple markets and stores, your living room becomes your
                personal saree-shopping destination.
              </p>

              <p className="sandook-editorial-desc">
                The family comes together. Mothers, daughters, sisters, friends and relatives explore
                the collection, share their preferences, exchange opinions and help each other find
                the perfect saree.
              </p>

              <p className="sandook-editorial-desc">
                There are approvals and disapprovals, colour debates, budget discussions, endless
                trials and plenty of those delightful khatta-meetha moments.
              </p>

              <p className="sandook-editorial-desc">
                And gradually, something wonderful happens: what began as a simple shopping
                experience transforms into a celebration of togetherness &ndash; almost like a
                mehndi, sangeet or reception in itself!
              </p>

              <p className="sandook-editorial-desc">
                Whether it is wedding shopping, festive celebrations, special occasions or thoughtful
                gifting, SANDOOK makes saree shopping more personal, convenient and memorable.
              </p>

              <p className="sandook-editorial-desc">
                With collections thoughtfully curated around individual preferences, occasions and
                budgets, we bring together India&apos;s diverse weaving traditions under one umbrella
                while creating a meaningful platform for independent weavers.
              </p>

              <p className="sandook-editorial-desc">
                Our vision goes beyond selling sarees. We want to revive the joy of choosing them
                together.
              </p>

              <p className="sandook-editorial-desc">
                Because a saree is more than an outfit. It represents traditions, emotions, personal
                expressions and stories that connect generations.
              </p>

              <p className="sandook-editorial-desc">
                Through this campaign, we want to remind families of those beautiful moments when
                saree shopping was an experience to look forward to &ndash; and reintroduce that joy
                in the comfort of their own homes.
              </p>

              <p className="sandook-editorial-desc">
                With SANDOOK, we don&apos;t just bring sarees to your doorstep. We bring the
                excitement of shopping, the warmth of relationships and the joy of celebrating
                together.
              </p>

              <p className="sandook-editorial-tagline sandook-editorial-closing">
                Sareeyon Ki Mehfil, Apno Ke Sang. Har Sandook Mein Ek Kahaani.
              </p>

              <p className="sandook-editorial-desc sandook-editorial-quote">
                &ldquo;Aap Apno Ko Bulaiye, Mehfil Sajaiye... Sareeyon Ka Sandook Hum Le
                Aayenge!&rdquo;
              </p>
            </div>
          )}

          <button
            type="button"
            className="btn-primary-espresso sandook-editorial-cta"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
          >
            <span>{expanded ? 'Read Less' : 'Read More'}</span>
            <ArrowRightIcon size={15} />
          </button>
        </div>
      </div>
    </section>
  );
}
