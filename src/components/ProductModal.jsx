import React, { useState, useEffect } from 'react';
import { storeService } from '../services/storeService';
import { toPriceNumber } from '../utils/pricing';
import {
  CloseIcon,
  HeartIcon,
  StarIcon,
  TruckIcon,
  ShieldCheckIcon,
  ReturnIcon,
  ArrowRightIcon,
} from './Icons';

export function ProductDetailContent({
  product,
  relatedPool = [],
  wishlistIds,
  onToggleWishlist,
  onAddToBag,
  onBuyNow,
  onSelectProduct,
  onOpenFullPage,
  onSelectBrand,
  isModal = false,
}) {
  const gallery = product.gallery?.length ? product.gallery : [product.image];
  const [activeImage, setActiveImage] = useState(gallery[0]);
  const [selectedOption, setSelectedOption] = useState(product.options?.[0] || 'Standard');
  const [activeTab, setActiveTab] = useState('Description');
  const [pincode, setPincode] = useState('');
  const [pincodeResult, setPincodeResult] = useState(null);
  const [giftNote, setGiftNote] = useState('');
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  useEffect(() => {
    const nextGallery = product.gallery?.length ? product.gallery : [product.image];
    setActiveImage(nextGallery[0]);
    setSelectedOption(product.options?.[0] || 'Standard');
    setActiveTab('Description');
    setPincodeResult(null);
    setGiftNote('');

    let mounted = true;
    setReviewsLoading(true);
    storeService
      .fetchProductReviews(product.id)
      .then((list) => {
        if (mounted) setReviews(Array.isArray(list) ? list : []);
      })
      .finally(() => {
        if (mounted) setReviewsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [product]);

  const isWishlisted = wishlistIds.includes(product.id);
  const rawStock = product.stockQuantity ?? product.raw?.stock_quantity;
  const isOutOfStock = rawStock !== undefined && Number(rawStock) <= 0;
  const hasFallPicoExtra = selectedOption.includes('+₹150');
  const effectiveUnitPrice = toPriceNumber(product.price) + (hasFallPicoExtra ? 150 : 0);
  const effectiveTotalPrice = effectiveUnitPrice;

  const relatedProducts = relatedPool.filter((item) => item.id !== product.id).slice(0, 4);

  const handlePincodeCheck = (e) => {
    e.preventDefault();
    setPincodeResult(storeService.checkPincodeDelivery(pincode));
  };

  const buildCartPayload = () => ({
    ...product,
    price: effectiveUnitPrice,
    formattedPrice: `₹${effectiveUnitPrice.toLocaleString('en-IN')}`,
    selectedOption,
    giftNote: giftNote.trim(),
  });

  return (
    <div className={`pdp-wrapper ${isModal ? 'is-modal-view' : ''}`}>
      <div className="pdp-main-grid">
        {/* Left: Thumbnail rail (only when multiple same-product angles exist) + Hero Portrait */}
        <div className={`pdp-gallery-col ${gallery.length <= 1 ? 'is-single-image' : ''}`}>
          {gallery.length > 1 && (
            <div className="pdp-thumbs-rail" role="tablist" aria-label="Product angles">
              {gallery.map((imgSrc, idx) => (
                <button
                  key={`${product.id}-thumb-${idx}`}
                  type="button"
                  className={`pdp-thumb-btn ${activeImage === imgSrc ? 'is-active' : ''}`}
                  onClick={() => setActiveImage(imgSrc)}
                  aria-label={`View image ${idx + 1}`}
                >
                  <img src={imgSrc} alt={`${product.title} preview ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}

          <div className="pdp-hero-frame">
            <img src={activeImage} alt={product.alt} className="pdp-hero-img" />
            {product.badge && <span className="pdp-badge">{product.badge}</span>}
          </div>
        </div>

        {/* Right: Buy Box */}
        <div className="pdp-info-col">
          <div className="pdp-breadcrumb-row">
            <span>{product.collectionGroup}</span>
            <span>/</span>
            <span>{product.category}</span>
            {isModal && onOpenFullPage && (
              <button
                type="button"
                className="pdp-fullpage-link"
                onClick={() => onOpenFullPage(product)}
              >
                Full details &rarr;
              </button>
            )}
          </div>

          {product.brandName && (
            <div className="pdp-brand-row">
              {onSelectBrand ? (
                <button
                  type="button"
                  className="pdp-brand-link"
                  onClick={() => onSelectBrand(product.brandName)}
                >
                  Brand: <strong>{product.brandName}</strong>
                </button>
              ) : (
                <span className="pdp-brand-kicker">
                  Brand: <strong>{product.brandName}</strong>
                </span>
              )}
            </div>
          )}

          <h2 className="pdp-title">{product.title}</h2>

          <div className="pdp-price-rating-row">
            <div className="pdp-price-stack">
              <span className="pdp-price">
                &#8377;{effectiveTotalPrice.toLocaleString('en-IN')}
              </span>
              {product.discountPercent > 0 && product.formattedMrpPrice && (
                <>
                  <span className="pdp-mrp-strike">{product.formattedMrpPrice}</span>
                  <span className="pdp-discount-tag">{product.discountPercent}% off</span>
                </>
              )}
            </div>
            <div className="pdp-rating-group" aria-label={`Rated ${product.rating} out of 5`}>
              <div className="pdp-stars">
                {[1, 2, 3, 4, 5].map((n) => (
                  <StarIcon key={n} size={13} filled />
                ))}
              </div>
              <button
                type="button"
                className="pdp-review-count-btn"
                onClick={() => setActiveTab('Reviews')}
              >
                ({reviews.length > 0 ? reviews.length : product.reviewCount} reviews)
              </button>
            </div>
          </div>

          <p className="pdp-short-summary">{product.description}</p>

          {/* Dynamic Size / Finish Options */}
          {product.options?.length > 0 && (
            <div className="pdp-option-block">
              <div className="pdp-option-header">
                <span>{product.optionsLabel || 'Option'}:</span>
                <strong>{selectedOption}</strong>
              </div>
              <div className="pdp-pill-row">
                {product.options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    className={`pdp-option-pill ${selectedOption === opt ? 'is-selected' : ''}`}
                    onClick={() => setSelectedOption(opt)}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.productType === 'gift' && (
            <div className="pdp-option-block">
              <label htmlFor={`gift-note-${product.id}`} className="pdp-option-header">
                <span>Complimentary Gift Note (Optional)</span>
              </label>
              <input
                id={`gift-note-${product.id}`}
                type="text"
                className="pdp-gift-input"
                placeholder="Write a message for your keepsake card..."
                value={giftNote}
                onChange={(e) => setGiftNote(e.target.value)}
              />
            </div>
          )}

          {/* Common Single Quantity for All Products */}
          <div className="pdp-qty-row">
            <span className="pdp-qty-label">Quantity:</span>
            <span className="qty-fixed-badge">
              {isOutOfStock ? 'Out of stock' : 'Qty: 1'}
            </span>
            {!isOutOfStock && rawStock !== undefined && Number(rawStock) <= 5 && (
              <span className="pdp-stock-urgency">Hurry, only {rawStock} left!</span>
            )}
          </div>

          {/* Primary Actions */}
          <div className="pdp-cta-grid">
            <button
              type="button"
              className="btn-primary-espresso pdp-add-btn"
              disabled={isOutOfStock}
              onClick={() => onAddToBag(buildCartPayload(), 1)}
            >
              {isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
            </button>
            <button
              type="button"
              className={`pdp-wishlist-btn ${isWishlisted ? 'is-wishlisted' : ''}`}
              onClick={() => onToggleWishlist(product.id)}
            >
              <HeartIcon size={17} filled={isWishlisted} />
              <span>{isWishlisted ? 'Saved' : 'Add to Wishlist'}</span>
            </button>
          </div>

          <button
            type="button"
            className="pdp-buy-now-btn"
            disabled={isOutOfStock}
            onClick={() => onBuyNow(buildCartPayload(), 1)}
          >
            <span>Buy Now</span>
            <ArrowRightIcon size={15} />
          </button>

          {/* Pincode Checker */}
          <form className="pdp-pincode-box" onSubmit={handlePincodeCheck}>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="Enter pincode for delivery date"
              value={pincode}
              onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
            />
            <button type="submit">Check</button>
          </form>
          {pincodeResult && (
            <p className={`pdp-pincode-msg ${pincodeResult.valid ? 'is-ok' : 'is-err'}`}>
              {pincodeResult.message}
            </p>
          )}
        </div>
      </div>

      {/* 3-Column Trust Row */}
      <div className="pdp-trust-strip">
        <div className="pdp-trust-item">
          <TruckIcon size={20} />
          <div>
            <strong>Free Shipping</strong>
            <span>on orders over &#8377;1,999</span>
          </div>
        </div>
        <div className="pdp-trust-item">
          <ShieldCheckIcon size={20} />
          <div>
            <strong>Secure Checkout</strong>
            <span>Your data is safe</span>
          </div>
        </div>
        <div className="pdp-trust-item">
          <ReturnIcon size={20} />
          <div>
            <strong>Easy Returns</strong>
            <span>Within 7 days</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="pdp-tabs-section">
        <div className="pdp-tab-headers" role="tablist">
          {['Description', 'Details', 'Reviews', 'Shipping & Returns'].map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              className={`pdp-tab-btn ${activeTab === tab ? 'is-active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab === 'Reviews'
                ? `Reviews (${reviews.length > 0 ? reviews.length : product.reviewCount})`
                : tab}
            </button>
          ))}
        </div>

        <div className="pdp-tab-panel" role="tabpanel">
          {activeTab === 'Description' && <p>{product.description}</p>}
          {activeTab === 'Details' && (
            <dl className="quickview-specs">
              {product.brandName && (
                <div>
                  <dt>Brand</dt>
                  <dd>{product.brandName}</dd>
                </div>
              )}
              <div>
                <dt>Category</dt>
                <dd>{product.category}</dd>
              </div>
              {product.color && (
                <div>
                  <dt>Colour</dt>
                  <dd>{product.color}</dd>
                </div>
              )}
              <div>
                <dt>Fabric</dt>
                <dd>{product.fabric}</dd>
              </div>
              <div>
                <dt>Craft &amp; Weave</dt>
                <dd>{product.weave}</dd>
              </div>
              <div>
                <dt>Dimensions</dt>
                <dd>{product.length}</dd>
              </div>
              <div>
                <dt>Care</dt>
                <dd>{product.care}</dd>
              </div>
              {product.sku && (
                <div>
                  <dt>SKU</dt>
                  <dd>{product.sku}</dd>
                </div>
              )}
            </dl>
          )}
          {activeTab === 'Reviews' && (
            <div className="pdp-reviews-panel">
              {reviewsLoading ? (
                <p>Loading customer reviews...</p>
              ) : reviews.length === 0 ? (
                <p>
                  Rated <strong>{product.rating} / 5</strong> across {product.reviewCount} verified
                  customers. Be the first to review this piece after delivery from{' '}
                  <strong>My Orders</strong>.
                </p>
              ) : (
                <div className="pdp-reviews-list">
                  {reviews.map((rev) => (
                    <article key={rev.id} className="pdp-review-card">
                      <div className="pdp-review-card-head">
                        <span className="product-rating-pill">
                          {rev.rating} &#9733;
                        </span>
                        {rev.title && <strong>{rev.title}</strong>}
                      </div>
                      {rev.comment && <p className="pdp-review-body">{rev.comment}</p>}
                      <span className="pdp-review-author">
                        {rev.author}
                        {rev.createdAt
                          ? ` • ${new Date(rev.createdAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}`
                          : ''}
                      </span>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
          {activeTab === 'Shipping & Returns' && (
            <p>
              Complimentary delivery across India on orders above &#8377;1,999. Dispatches within
              24&ndash;48 business hours in protective muslin wrapping, backed by our 7-day easy
              return &amp; exchange promise.
            </p>
          )}
        </div>
      </div>

      {/* You may also like */}
      <div className="pdp-related-section">
        <h3 className="pdp-related-heading">You may also like</h3>
        <div className="pdp-related-grid">
          {relatedProducts.map((item) => {
            const wished = wishlistIds.includes(item.id);
            return (
              <article key={item.id} className="product-card">
                <div className="product-media-box">
                  <button
                    type="button"
                    className="product-image-trigger"
                    onClick={() => onSelectProduct(item)}
                  >
                    <img src={item.image} alt={item.alt} className="product-card-img" loading="lazy" />
                  </button>
                  <button
                    type="button"
                    className={`wishlist-heart-btn ${wished ? 'is-wishlisted' : ''}`}
                    aria-label="Toggle wishlist"
                    onClick={() => onToggleWishlist(item.id)}
                  >
                    <HeartIcon size={17} filled={wished} />
                  </button>
                </div>
                <div className="product-meta">
                  {item.brandName && (
                    <span className="product-brand-kicker">{item.brandName}</span>
                  )}
                  <h4 className="product-title">
                    <button
                      type="button"
                      className="product-title-btn"
                      onClick={() => onSelectProduct(item)}
                    >
                      {item.title}
                    </button>
                  </h4>
                  <p className="product-price">{item.formattedPrice}</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function ProductModal({
  product,
  relatedPool = [],
  wishlistIds,
  onClose,
  onToggleWishlist,
  onAddToBag,
  onBuyNow,
  onSelectProduct,
  onOpenFullPage,
}) {
  useEffect(() => {
    if (!product) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = '';
    };
  }, [product, onClose]);

  if (!product) return null;

  return (
    <div
      className="modal-backdrop pdp-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={product.title}
      onClick={onClose}
    >
      <div className="modal-card pdp-modal-sheet" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close-btn pdp-modal-close"
          aria-label="Close product details"
          onClick={onClose}
        >
          <CloseIcon size={20} />
        </button>
        <div className="pdp-modal-scroll">
          <ProductDetailContent
            product={product}
            relatedPool={relatedPool}
            wishlistIds={wishlistIds}
            onToggleWishlist={onToggleWishlist}
            onAddToBag={(payload, qty) => {
              onAddToBag(payload, qty);
            }}
            onBuyNow={(payload, qty) => {
              onBuyNow(payload, qty);
              onClose();
            }}
            onSelectProduct={onSelectProduct}
            onOpenFullPage={(prod) => {
              onClose();
              onOpenFullPage(prod);
            }}
            isModal
          />
        </div>
      </div>
    </div>
  );
}

