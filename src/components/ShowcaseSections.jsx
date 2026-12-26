import React from 'react';
import { resolveMediaUrl } from '../services/apiClient';

const banarasiImg = '/assets/images/product-crimson-shikargah-banarasi.webp';
const ikatImg = '/assets/images/product-jamuni-patola-banarasi.webp';
const silkSareeImg = '/assets/images/product-kanjivaram-teal-saree.webp';
const cottonSareeImg = '/assets/images/product-soft-cotton-saree.webp';

const under5kImg = '/assets/images/product-soft-cotton-saree.webp';
const range5to10kImg = '/assets/images/product-organza-ivory-saree.webp';
const range10to20kImg = '/assets/images/product-cotton-pink-saree.webp';
const range20to30kImg = '/assets/images/product-maroon-floral-banarasi.webp';
const range30to50kImg = '/assets/images/product-royal-blue-banarasi-saree.webp';
const range50kto1LImg = '/assets/images/product-red-gold-rangkat-banarasi.webp';

const FEATURED_CREATIONS = [
  {
    id: 'banarasi',
    label: 'Banarasi',
    image: banarasiImg,
    filter: {
      fabric: 'Banarasi',
      title: 'Banarasi Weaves',
      subtitle: 'Handcrafted Varanasi brocades',
    },
  },
  {
    id: 'ikat',
    label: 'Ikat',
    image: ikatImg,
    filter: {
      fabric: 'Ikat',
      title: 'Ikat Weaves',
      subtitle: 'Handloom resist-dyed patterns',
    },
  },
  {
    id: 'silk-sarees',
    label: 'Silk Sarees',
    image: silkSareeImg,
    filter: {
      category: 'Silk Sarees',
      title: 'Silk Sarees',
      subtitle: 'Luminous heirloom weaves',
    },
  },
  {
    id: 'cotton-sarees',
    label: 'Cotton Sarees',
    image: cottonSareeImg,
    filter: {
      category: 'Cotton',
      title: 'Cotton Sarees',
      subtitle: 'Breathable handloom cotton weaves',
    },
  },
];

const PRICE_BUCKETS = [
  {
    id: 'under-5k',
    label: 'Under ₹5k',
    image: under5kImg,
    filter: {
      category: 'All',
      price: '0-5000',
      title: 'Under ₹5,000',
      subtitle: 'Everyday weaves and thoughtful gifts',
    },
  },
  {
    id: '5k-10k',
    label: '₹5k - ₹10k',
    image: range5to10kImg,
    filter: {
      category: 'All',
      price: '5000-10000',
      title: '₹5,000 – ₹10,000',
      subtitle: 'Effortless festive and occasion silhouettes',
    },
  },
  {
    id: '10k-20k',
    label: '₹10k - ₹20k',
    image: range10to20kImg,
    filter: {
      category: 'All',
      price: '10000-20000',
      title: '₹10,000 – ₹20,000',
      subtitle: 'Handwoven zari and silk ensembles',
    },
  },
  {
    id: '20k-30k',
    label: '₹20k - ₹30k',
    image: range20to30kImg,
    filter: {
      category: 'All',
      price: '20000-30000',
      title: '₹20,000 – ₹30,000',
      subtitle: 'Signature bridal and celebration drapes',
    },
  },
  {
    id: '30k-50k',
    label: '₹30k - ₹50k',
    image: range30to50kImg,
    filter: {
      category: 'All',
      price: '30000-50000',
      title: '₹30,000 – ₹50,000',
      subtitle: 'Heirloom Banarasi & Kanjivaram weaves',
    },
  },
  {
    id: '50k-1l',
    label: '₹50k - 1L',
    image: range50kto1LImg,
    filter: {
      category: 'All',
      price: '50000-100000',
      title: '₹50,000 – ₹1,00,000',
      subtitle: 'Collector-grade bridal masterworks',
    },
  },
];

const FEATURED_FALLBACK_IMAGES = {
  banarasi: banarasiImg,
  ikat: ikatImg,
  'silk-sarees': silkSareeImg,
  'cotton-sarees': cottonSareeImg,
};

const PRICE_FALLBACK_IMAGES = {
  'under-5k': under5kImg,
  '5k-10k': range5to10kImg,
  '10k-20k': range10to20kImg,
  '20k-30k': range20to30kImg,
  '30k-50k': range30to50kImg,
  '50k-1l': range50kto1LImg,
};

export function FeaturedCreationsSection({ items, onSelectCollection }) {
  const list = Array.isArray(items) && items.length > 0 ? items : FEATURED_CREATIONS;
  return (
    <section className="showcase-strip-section" aria-labelledby="featured-creations-heading">
      <div className="container">
        <div className="showcase-strip-head">
          <h2 id="featured-creations-heading" className="showcase-strip-title">
            Featured Creations
          </h2>
          <p className="showcase-strip-sub">
            Discover the beauty of our most-loved sarees and signature designs
          </p>
        </div>

        <div className="featured-creations-grid">
          {list.map((item) => {
            const fallbackSrc = FEATURED_FALLBACK_IMAGES[item.id] || banarasiImg;
            const imgSrc = item.imageUrl ? resolveMediaUrl(item.imageUrl) : item.image || fallbackSrc;
            return (
              <button
                key={item.id}
                type="button"
                className="showcase-strip-card"
                onClick={() => onSelectCollection?.(item.filter)}
              >
                <div className="showcase-strip-media">
                  <img
                    src={imgSrc}
                    alt={item.label}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      if (e.currentTarget.src !== fallbackSrc) {
                        e.currentTarget.src = fallbackSrc;
                      }
                    }}
                  />
                </div>
                <span className="showcase-strip-label">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function ShopByPriceSection({ items, onSelectPrice }) {
  const list = Array.isArray(items) && items.length > 0 ? items : PRICE_BUCKETS;
  return (
    <section className="showcase-strip-section" aria-labelledby="shop-price-heading">
      <div className="container">
        <div className="showcase-strip-head">
          <h2 id="shop-price-heading" className="showcase-strip-title">
            Shop by Price
          </h2>
          <p className="showcase-strip-sub">
            Every Weave Tells a Story &mdash; Discover the Beauty of Indian Handloom.
          </p>
        </div>

        <div className="shop-price-grid">
          {list.map((bucket) => {
            const fallbackSrc = PRICE_FALLBACK_IMAGES[bucket.id] || under5kImg;
            const imgSrc = bucket.imageUrl
              ? resolveMediaUrl(bucket.imageUrl)
              : bucket.image || fallbackSrc;
            return (
              <button
                key={bucket.id}
                type="button"
                className="showcase-strip-card"
                onClick={() => onSelectPrice?.(bucket.filter)}
              >
                <div className="showcase-strip-media">
                  <img
                    src={imgSrc}
                    alt={bucket.label}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      if (e.currentTarget.src !== fallbackSrc) {
                        e.currentTarget.src = fallbackSrc;
                      }
                    }}
                  />
                </div>
                <span className="showcase-strip-label">{bucket.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
