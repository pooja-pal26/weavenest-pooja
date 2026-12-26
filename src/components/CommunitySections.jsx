import React, { useEffect, useState } from 'react';
import { storeService } from '../services/storeService';
import { ArrowLeftIcon, ArrowRightIcon } from './Icons';

const FALLBACK_TESTIMONIALS = [
  {
    id: 't-1',
    quote:
      'The WeaveNest has become my trusted source for heirloom sarees. Wearing my crimson Banarasi drape during Durga Puja garnered endless compliments—the zari work and fluid silk feel truly timeless.',
    author: 'Ananya',
  },
  {
    id: 't-2',
    quote:
      "Ordering through WeaveNest's Sandook at Your Doorstep made wedding shopping effortless for my entire family. Every piece felt handpicked with care, heritage, and remarkable attention to detail.",
    author: 'Meera',
  },
  {
    id: 't-3',
    quote:
      'From the rich texture of the mulberry silk to the thoughtful packaging, my saree arrived ready to become a family keepsake. The craftsmanship speaks for itself.',
    author: 'Priya',
  },
  {
    id: 't-4',
    quote:
      'I gifted a Nizamabad black pottery set alongside a handwoven cotton saree for a housewarming, and everyone asked where they were from. Truly authentic Indian craft.',
    author: 'Kavita',
  },
  {
    id: 't-5',
    quote:
      'The Chikankari suit set and silk drapes have an understated elegance that stands out at every celebration. Light to carry yet regal in every fold.',
    author: 'Roshni',
  },
];

export function TestimonialsSection({ testimonials }) {
  const list =
    Array.isArray(testimonials) && testimonials.length > 0 ? testimonials : FALLBACK_TESTIMONIALS;
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (list.length <= 1) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % list.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [list.length]);

  const safeIndex = activeIndex % list.length;
  const current = list[safeIndex];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + list.length) % list.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % list.length);
  };

  return (
    <section className="testimonials-section" aria-labelledby="testimonials-heading">
      <div className="container">
        <div className="testimonials-head">
          <span className="testimonials-eyebrow">LOVED BY OUR PATRONS</span>
          <h2 id="testimonials-heading" className="testimonials-title">
            Voices of WeaveNest
          </h2>
          <p className="testimonials-sub">
            Real stories from brides, families, and handloom admirers across India
          </p>
        </div>

        <div className="testimonial-card">
          <span className="testimonial-quote-mark is-open" aria-hidden="true">
            &ldquo;
          </span>
          <blockquote className="testimonial-quote">{current.quote}</blockquote>
          <p className="testimonial-author">&ndash;{current.author}</p>
          <span className="testimonial-quote-mark is-close" aria-hidden="true">
            &rdquo;
          </span>
        </div>

        {list.length > 1 && (
          <div className="testimonial-controls">
            <div className="testimonial-bars" role="tablist" aria-label="Testimonial slides">
              {list.map((item, idx) => (
                <button
                  key={item.id || idx}
                  type="button"
                  role="tab"
                  aria-selected={idx === safeIndex}
                  aria-label={`Show testimonial from ${item.author || idx + 1}`}
                  className={`testimonial-bar ${idx === safeIndex ? 'is-active' : ''}`}
                  onClick={() => setActiveIndex(idx)}
                />
              ))}
            </div>
            <div className="testimonial-arrows">
              <button
                type="button"
                className="testimonial-arrow-btn"
                onClick={handlePrev}
                aria-label="Previous testimonial"
              >
                <ArrowLeftIcon size={15} />
              </button>
              <button
                type="button"
                className="testimonial-arrow-btn"
                onClick={handleNext}
                aria-label="Next testimonial"
              >
                <ArrowRightIcon size={15} />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function WorldSubscribeSection({ contactEmail, onNavigate }) {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [statusType, setStatusType] = useState('');

  const supportEmail = contactEmail || 'care@weavenest.in';

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clean = email.trim();
    if (!clean || !clean.includes('@')) {
      setStatusType('error');
      setStatusMsg('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    setStatusMsg('');
    setStatusType('');
    try {
      const res = await storeService.subscribeNewsletter(clean);
      setStatusType('success');
      setStatusMsg(
        res?.message || 'Thank you! You are subscribed to The WeaveNest updates.'
      );
      setEmail('');
    } catch (err) {
      setStatusType('error');
      setStatusMsg(err?.message || 'Could not subscribe right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="world-subscribe-section" aria-labelledby="world-subscribe-heading">
      <div className="container world-subscribe-layout">
        <div className="world-subscribe-media">
          <img
            src="/assets/images/product-red-gold-rangkat-banarasi.webp"
            alt="Crimson and gold Banarasi silk saree from The WeaveNest"
            loading="lazy"
            decoding="async"
          />
        </div>

        <div className="world-subscribe-inner">
          <h2 id="world-subscribe-heading" className="world-subscribe-title">
            Stay Connected with WeaveNest
          </h2>
          <p className="world-subscribe-sub">
            Discover new arrivals, beautiful collections and the latest from WeaveNest.
          </p>

          <form className="world-subscribe-form" onSubmit={handleSubmit} noValidate>
            <label htmlFor="world-subscribe-email" className="world-subscribe-label">
              Email address*
            </label>
            <div className="world-subscribe-input-wrap">
              <input
                id="world-subscribe-email"
                type="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
                required
              />
              <button
                type="submit"
                className="world-subscribe-submit"
                aria-label="Subscribe"
                disabled={submitting}
              >
                <ArrowRightIcon size={18} />
              </button>
            </div>
            {statusMsg && (
              <p
                className={`world-subscribe-status ${
                  statusType === 'error' ? 'is-error' : 'is-success'
                }`}
                role="status"
              >
                {statusMsg}
              </p>
            )}
          </form>

          <p className="world-subscribe-note">
            Receive updates on our latest collections and special offers. Unsubscribe anytime.
            Questions: <a href={`mailto:${supportEmail}`}>{supportEmail}</a>.
            <br />
            <a
              href="/privacy-policy"
              onClick={(e) => {
                e.preventDefault();
                onNavigate?.('/privacy-policy');
              }}
            >
              Privacy Policy
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
