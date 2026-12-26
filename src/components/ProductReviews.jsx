import React, { useEffect, useState } from 'react';
import { storeService } from '../services/storeService';
import { StarIcon } from './Icons';

export default function ProductReviews({
  productId,
  onReviewsLoaded,
}) {
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [ratingBreakdown, setRatingBreakdown] = useState({ 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 });
  const [loading, setLoading] = useState(true);

  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState('');
  const [formErr, setFormErr] = useState('');

  const currentUser = storeService.getUser ? storeService.getUser() : null;
  const currentUserId = currentUser?.user_id || currentUser?.id || null;

  const loadReviews = async () => {
    if (!productId) return;
    setLoading(true);
    try {
      const summary = await storeService.fetchProductReviewSummary(productId);
      setReviews(summary.reviews);
      const nextAvg = summary.totalReviews > 0 ? summary.averageRating : 0;
      const nextTotal = summary.totalReviews || 0;
      setAverageRating(nextAvg);
      setTotalReviews(nextTotal);
      setRatingBreakdown(summary.ratingBreakdown || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 });
      onReviewsLoaded?.(summary.reviews, nextAvg, nextTotal);

      if (currentUserId) {
        const mine = summary.reviews.find((r) => String(r.userId) === String(currentUserId));
        if (mine) {
          setRating(Number(mine.rating || 5));
          setTitle(mine.title || '');
          setComment(mine.comment || '');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setFormMsg('');
    setFormErr('');
    setRating(5);
    setTitle('');
    setComment('');
    loadReviews();
  }, [productId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentUserId) {
      setFormErr('Please sign in to submit a review.');
      return;
    }
    if (!comment.trim()) {
      setFormErr('Please write a short comment for your review.');
      return;
    }
    setSubmitting(true);
    setFormErr('');
    setFormMsg('');
    try {
      await storeService.submitProductReview({
        userId: currentUserId,
        productId,
        rating,
        title: title.trim(),
        comment: comment.trim(),
      });
      setFormMsg('Thank you! Your review has been saved.');
      await loadReviews();
    } catch (err) {
      setFormErr(err?.message || 'Could not submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  const myExistingReview = currentUserId
    ? reviews.find((r) => String(r.userId) === String(currentUserId))
    : null;

  const breakdownTotal = Object.values(ratingBreakdown || {}).reduce(
    (acc, n) => acc + Number(n || 0),
    0
  );

  return (
    <div className="pdp-reviews-panel">
      <div className="pdp-reviews-top-grid">
        <div className="pdp-reviews-summary">
          <div className="pdp-reviews-score-box">
            <strong className="pdp-reviews-score">
              {averageRating > 0 ? averageRating.toFixed(1) : '0.0'}
            </strong>
            <div>
              <div className="pdp-reviews-stars-row" aria-label={`Rated ${averageRating} out of 5`}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <StarIcon key={star} size={16} filled={star <= Math.round(averageRating)} />
                ))}
              </div>
              <span className="pdp-reviews-count-text">
                Based on {totalReviews} {totalReviews === 1 ? 'review' : 'reviews'}
              </span>
            </div>
          </div>

          <div className="pdp-rating-bars" aria-label="Rating breakdown">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = Number(ratingBreakdown?.[star] || 0);
              const pct = breakdownTotal > 0 ? Math.round((count / breakdownTotal) * 100) : 0;
              return (
                <div key={star} className="pdp-rating-bar-row">
                  <span className="pdp-rating-bar-label">{star} &#9733;</span>
                  <div className="pdp-rating-bar-track">
                    <div className="pdp-rating-bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="pdp-rating-bar-count">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        <form className="pdp-review-form" onSubmit={handleSubmit}>
          <div className="pdp-review-form-head">
            <h4 className="pdp-review-form-title">
              {myExistingReview ? 'Update Your Review' : 'Write a Review'}
            </h4>
            <div className="pdp-star-picker" role="group" aria-label="Select rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  className={`pdp-star-btn ${star <= rating ? 'is-active' : ''}`}
                  onClick={() => setRating(star)}
                  aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                >
                  <StarIcon size={18} filled={star <= rating} />
                </button>
              ))}
              <span className="pdp-star-label">{rating} / 5</span>
            </div>
          </div>

          <input
            type="text"
            className="pdp-review-input"
            placeholder="Review headline (optional)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={submitting}
          />

          <textarea
            rows={3}
            className="pdp-review-textarea"
            placeholder={
              currentUserId
                ? 'Share your experience with the fabric, drape, and craftsmanship...'
                : 'Sign in to write a review...'
            }
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            disabled={submitting || !currentUserId}
          />

          {formErr && (
            <p className="auth-error-msg" role="alert">
              {formErr}
            </p>
          )}
          {formMsg && (
            <p className="pdp-review-success" role="status">
              {formMsg}
            </p>
          )}

          <div className="pdp-review-form-actions">
            <button
              type="submit"
              className="btn-primary-espresso pdp-review-submit-btn"
              disabled={submitting || !currentUserId}
            >
              {submitting ? 'Saving...' : myExistingReview ? 'Update Review' : 'Submit Review'}
            </button>
          </div>
        </form>
      </div>

      {loading ? (
        <p>Loading customer reviews...</p>
      ) : reviews.length === 0 ? (
        <p className="pdp-review-empty">No written reviews yet. Be the first to review this piece!</p>
      ) : (
        <div className="pdp-reviews-list">
          {reviews.map((rev) => (
            <article key={rev.id} className="pdp-review-card">
              <div className="pdp-review-card-head">
                <span className="product-rating-pill">{rev.rating} &#9733;</span>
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
  );
}
