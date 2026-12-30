import React, { useState, useMemo, useEffect, useRef, lazy, Suspense } from 'react';
import {
  BRAND_ASSETS,
  COLOR_SWATCHES,
} from '../data/catalog';
import { ProductDetailContent } from './ProductModal';
const LocationMapPicker = lazy(() => import('./LocationMapPicker'));
import { storeService, getProductRoute } from '../services/storeService';
import { calculateCartTotals, toPriceNumber, toQuantityNumber } from '../utils/pricing';
import { matchesProductSearch } from '../utils/productSearch';
import {
  validateFullName,
  validateIndianMobile,
  validateEmail,
} from '../utils/formValidation';
import {
  HeartIcon,
  ArrowRightIcon,
  TrashIcon,
  EditIcon,
  LockIcon,
  FilterIcon,
  CloseIcon,
  ShieldCheckIcon,
} from './Icons';

const ITEMS_PER_PAGE = 6;

const OCCASION_CATEGORY_PRESETS = {
  wedding: [
    { label: 'Mother', value: 'Mother' },
    { label: 'Sister/Bhabhi', value: 'Sister/Bhabhi' },
    { label: 'Relatives', value: 'Relatives' },
  ],
  festive: [
    { label: 'Mother', value: 'Mother' },
    { label: 'Sister/Bhabhi', value: 'Sister/Bhabhi' },
    { label: 'Relatives', value: 'Relatives' },
  ],
  everyday: [
    { label: 'Chicken Lehenga', value: 'Chicken Lehenga' },
    { label: 'Suit set', value: 'Suit set' },
    { label: 'Duppatta', value: 'Duppatta' },
    { label: 'Parsi Suit Salwar', value: 'Parsi Suit Salwar' },
  ],
  gifting: [
    { label: 'Black Pottery', value: 'Black Pottery' },
  ],
};

function getOccasionPresetKey(collectionConfig, selectedOccasion = '') {
  const occ = String(selectedOccasion || collectionConfig?.occasion || '').trim().toLowerCase();
  const title = String(collectionConfig?.title || '').trim().toLowerCase();
  if (occ === 'wedding' || title === "groom's family") return 'wedding';
  if (occ === 'festive' || title === "bride's family") return 'festive';
  if (occ === 'everyday' || title === "brother's engagement") return 'everyday';
  if (occ === 'gifting' || title === 'our diwali gifts') return 'gifting';
  return '';
}

function matchesCustomCategory(product, selectedCategory) {
  if (!selectedCategory || selectedCategory === 'All') return true;
  if (product.category === selectedCategory || product.collectionGroup === selectedCategory) {
    return true;
  }
  const text = `${product.title || ''} ${product.subtitle || ''} ${product.category || ''} ${product.fabric || ''} ${product.weave || ''} ${product.description || ''}`.toLowerCase();
  if (selectedCategory === 'Mother') {
    return product.category === 'Silk Sarees' || product.category === 'Sarees';
  }
  if (selectedCategory === 'Sister/Bhabhi') {
    return product.category === 'Suits & Sets' || product.category === 'Silk Sarees';
  }
  if (selectedCategory === 'Relatives') {
    return product.category === 'Sarees' || product.category === 'Cotton';
  }
  if (selectedCategory === 'Chicken Lehenga') {
    return text.includes('chikankari') || text.includes('lehenga') || text.includes('lehenga');
  }
  if (selectedCategory === 'Suit set') {
    return product.category === 'Suits & Sets' || text.includes('suit');
  }
  if (selectedCategory === 'Duppatta') {
    return text.includes('dupatta') || text.includes('duppatta') || text.includes('stole') || text.includes('drape');
  }
  if (selectedCategory === 'Parsi Suit Salwar') {
    return (
      text.includes('pharsi') ||
      text.includes('salwar') ||
      text.includes('salvar') ||
      product.category === 'Suits & Sets'
    );
  }
  return false;
}

function readCollectionFiltersFromSearch(collectionConfig) {
  const params =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : new URLSearchParams();
  const hasUrlFilters =
    params.has('category') ||
    params.has('occasion') ||
    params.has('fabric') ||
    params.has('color') ||
    params.has('price') ||
    params.has('rating') ||
    params.has('sort') ||
    params.has('page');

  if (!hasUrlFilters) {
    return {
      category: collectionConfig?.category || 'All',
      price: collectionConfig?.price || 'all',
      fabrics: collectionConfig?.fabric ? [collectionConfig.fabric] : [],
      color: '',
      occasion: collectionConfig?.occasion || '',
      minRating: 0,
      sortBy: 'featured',
      page: 1,
    };
  }

  const rawFabrics = params.get('fabric') || '';
  const parsedPage = parseInt(params.get('page') || '1', 10);
  const parsedRating = Number(params.get('rating') || 0);

  return {
    category: params.get('category') || 'All',
    price: params.get('price') || 'all',
    fabrics: rawFabrics
      ? rawFabrics
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [],
    color: params.get('color') || '',
    occasion: params.get('occasion') || '',
    minRating: Number.isFinite(parsedRating) ? parsedRating : 0,
    sortBy: params.get('sort') || 'featured',
    page: Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1,
  };
}

export function CollectionPage({
  products = [],
  collectionConfig,
  searchQuery,
  wishlistIds,
  onToggleWishlist,
  onOpenProduct,
  onAddToBag,
  onClearSearch,
}) {
  const initialFilters = useMemo(
    () => readCollectionFiltersFromSearch(collectionConfig),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const [selectedCategory, setSelectedCategory] = useState(initialFilters.category);
  const [selectedPrice, setSelectedPrice] = useState(initialFilters.price);
  const [selectedFabrics, setSelectedFabrics] = useState(initialFilters.fabrics);
  const [selectedColor, setSelectedColor] = useState(initialFilters.color);
  const [selectedOccasion, setSelectedOccasion] = useState(initialFilters.occasion);
  const [selectedMinRating, setSelectedMinRating] = useState(initialFilters.minRating);
  const [sortBy, setSortBy] = useState(initialFilters.sortBy);
  const [currentPage, setCurrentPage] = useState(initialFilters.page);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const isPopStateSyncRef = useRef(false);

  useEffect(() => {
    const onPopState = () => {
      if (window.location.pathname !== '/collections') return;
      isPopStateSyncRef.current = true;
      const next = readCollectionFiltersFromSearch(collectionConfig);
      setSelectedCategory(next.category);
      setSelectedPrice(next.price);
      setSelectedFabrics(next.fabrics);
      setSelectedColor(next.color);
      setSelectedOccasion(next.occasion);
      setSelectedMinRating(next.minRating);
      setSortBy(next.sortBy);
      setCurrentPage(next.page);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [collectionConfig]);

  useEffect(() => {
    if (isPopStateSyncRef.current) {
      isPopStateSyncRef.current = false;
      return;
    }
    const next = readCollectionFiltersFromSearch(collectionConfig);
    setSelectedCategory(next.category);
    setSelectedFabrics(next.fabrics);
    setSelectedOccasion(next.occasion);
    setSelectedPrice(next.price);
    setSelectedColor(next.color);
    setSelectedMinRating(next.minRating);
    setSortBy(next.sortBy);
    setCurrentPage(next.page);
  }, [collectionConfig]);

  useEffect(() => {
    if (typeof window === 'undefined' || window.location.pathname !== '/collections') return;
    if (isPopStateSyncRef.current) {
      isPopStateSyncRef.current = false;
      return;
    }
    const params = new URLSearchParams();
    if (searchQuery && searchQuery.trim()) params.set('q', searchQuery.trim());
    if (selectedCategory && selectedCategory !== 'All') params.set('category', selectedCategory);
    if (selectedOccasion) params.set('occasion', selectedOccasion);
    if (selectedFabrics.length > 0) params.set('fabric', selectedFabrics.join(','));
    if (selectedColor) params.set('color', selectedColor);
    if (selectedPrice && selectedPrice !== 'all') params.set('price', selectedPrice);
    if (selectedMinRating > 0) params.set('rating', String(selectedMinRating));
    if (sortBy && sortBy !== 'featured') params.set('sort', sortBy);
    if (currentPage > 1) params.set('page', String(currentPage));

    const qs = params.toString();
    const targetUrl = qs ? `/collections?${qs}` : '/collections';
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (currentUrl !== targetUrl) {
      window.history.pushState(null, '', targetUrl);
    }
  }, [
    searchQuery,
    selectedCategory,
    selectedOccasion,
    selectedFabrics,
    selectedColor,
    selectedPrice,
    selectedMinRating,
    sortBy,
    currentPage,
  ]);

  const occasionPresetKey = getOccasionPresetKey(collectionConfig, selectedOccasion);
  const collectionTitleLower = String(collectionConfig?.title || '').trim().toLowerCase();
  const isNewArrivalsView = collectionTitleLower === 'new arrivals';
  const isFestiveEditView =
    selectedOccasion === 'festive' || collectionTitleLower === 'festive edit';

  const isNewArrivalProduct = (p) => {
    const occs = Array.isArray(p?.occasions)
      ? p.occasions.map((o) => String(o || '').trim().toLowerCase())
      : [];
    const badgeLower = String(p?.badge || '').trim().toLowerCase();
    return occs.includes('new_arrival') || occs.includes('new-arrival') || badgeLower === 'new arrival';
  };

  const baseFilteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (isNewArrivalsView && !isNewArrivalProduct(p)) {
        return false;
      }
      if (isFestiveEditView && isNewArrivalProduct(p)) {
        return false;
      }
      if (searchQuery && !matchesProductSearch(p, searchQuery)) {
        return false;
      }
      if (selectedOccasion && !(p.occasions || []).includes(selectedOccasion)) {
        return false;
      }
      if (selectedFabrics.length > 0 && !selectedFabrics.includes(p.fabric)) {
        return false;
      }
      if (selectedColor && p.color !== selectedColor) {
        return false;
      }
      if (selectedPrice === '0-600' && p.price >= 600) return false;
      if (selectedPrice === '600-2000' && (p.price < 600 || p.price > 2000)) return false;
      if (selectedPrice === '0-2000' && p.price > 2000) return false;
      if (selectedPrice === '2000-4000' && (p.price < 2000 || p.price > 4000)) return false;
      if (selectedPrice === '4000-45000' && (p.price < 4000 || p.price >= 45000)) return false;
      if (selectedPrice === '45000-58000' && (p.price < 45000 || p.price > 58000)) return false;
      if (selectedPrice === '0-5000' && p.price >= 5000) return false;
      if (selectedPrice === '5000-10000' && (p.price < 5000 || p.price > 10000)) return false;
      if (selectedPrice === '10000-20000' && (p.price < 10000 || p.price > 20000)) return false;
      if (selectedPrice === '20000-30000' && (p.price < 20000 || p.price > 30000)) return false;
      if (selectedPrice === '30000-50000' && (p.price < 30000 || p.price > 50000)) return false;
      if (selectedPrice === '50000-100000' && (p.price < 50000 || p.price > 100000)) return false;
      if (selectedMinRating > 0 && Number(p.rating || 0) < selectedMinRating) return false;
      return true;
    });
  }, [
    products,
    isNewArrivalsView,
    isFestiveEditView,
    searchQuery,
    selectedOccasion,
    selectedFabrics,
    selectedColor,
    selectedPrice,
    selectedMinRating,
  ]);

  const matchesStandardCategory = (p, cat) => {
    if (cat === 'All') return true;
    if (cat === 'Cotton') {
      return p.category === 'Cotton' || p.collectionGroup === 'Cotton' || p.fabric === 'Cotton';
    }
    if (cat === 'Banarasi Stoles') {
      const text = `${p.title || ''} ${p.subtitle || ''} ${p.category || ''} ${p.collectionGroup || ''}`.toLowerCase();
      return p.category === 'Banarasi Stoles' || p.collectionGroup === 'Banarasi Stoles' || text.includes('stole');
    }
    return p.category === cat || p.collectionGroup === cat;
  };

  const categoryOptions = useMemo(() => {
    const presetList = occasionPresetKey ? OCCASION_CATEGORY_PRESETS[occasionPresetKey] : null;
    if (presetList) {
      return [
        { label: 'All Pieces', value: 'All', count: baseFilteredProducts.length },
        ...presetList.map((item) => ({
          ...item,
          count: baseFilteredProducts.filter((p) => matchesCustomCategory(p, item.value)).length,
        })),
      ];
    }
    return [
      { label: 'All Pieces', value: 'All', count: baseFilteredProducts.length },
      {
        label: 'Sarees',
        value: 'Sarees',
        count: baseFilteredProducts.filter((p) => matchesStandardCategory(p, 'Sarees')).length,
      },
      {
        label: 'Silk Sarees',
        value: 'Silk Sarees',
        count: baseFilteredProducts.filter((p) => matchesStandardCategory(p, 'Silk Sarees')).length,
      },
      {
        label: 'Suits & Sets',
        value: 'Suits & Sets',
        count: baseFilteredProducts.filter((p) => matchesStandardCategory(p, 'Suits & Sets')).length,
      },
      {
        label: 'Banarasi Stoles',
        value: 'Banarasi Stoles',
        count: baseFilteredProducts.filter((p) => matchesStandardCategory(p, 'Banarasi Stoles')).length,
      },
      {
        label: 'Cotton',
        value: 'Cotton',
        count: baseFilteredProducts.filter((p) => matchesStandardCategory(p, 'Cotton')).length,
      },
      {
        label: 'Black Pottery',
        value: 'Black Pottery',
        count: baseFilteredProducts.filter((p) => matchesStandardCategory(p, 'Black Pottery')).length,
      },
    ];
  }, [occasionPresetKey, baseFilteredProducts]);

  const filteredProducts = useMemo(() => {
    const list = baseFilteredProducts.filter((p) => {
      if (selectedCategory && selectedCategory !== 'All') {
        if (occasionPresetKey) {
          return matchesCustomCategory(p, selectedCategory);
        }
        return matchesStandardCategory(p, selectedCategory);
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sortBy === 'rating') {
      return [...list].sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
    }
    if (sortBy === 'discount') {
      return [...list].sort((a, b) => Number(b.discountPercent || 0) - Number(a.discountPercent || 0));
    }
    return [...list].sort((a, b) => a.featuredOrder - b.featuredOrder);
  }, [baseFilteredProducts, selectedCategory, occasionPresetKey, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = filteredProducts.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const toggleFabric = (fabric) => {
    setCurrentPage(1);
    setSelectedFabrics((prev) =>
      prev.includes(fabric) ? prev.filter((f) => f !== fabric) : [...prev, fabric]
    );
  };

  const resetAllFilters = () => {
    setSelectedCategory('All');
    setSelectedPrice('all');
    setSelectedFabrics([]);
    setSelectedColor('');
    setSelectedOccasion('');
    setSelectedMinRating(0);
    setCurrentPage(1);
    onClearSearch();
  };

  const bannerTitle = searchQuery
    ? `Search: "${searchQuery}"`
    : collectionConfig?.title || 'The Collection';
  const bannerSubtitle = searchQuery
    ? `${filteredProducts.length} handcrafted pieces found`
    : collectionConfig?.subtitle || 'Grace in every weave';

  const filterSidebarBody = (
    <div className="filter-sidebar-inner">
      <div className="filter-sidebar-head">
        <h3>Filter By</h3>
        <button type="button" className="filter-clear-link" onClick={resetAllFilters}>
          Reset
        </button>
      </div>

      <div className="filter-group">
        <h4>Category</h4>
        {categoryOptions.map((cat) => (
          <label key={cat.value} className="filter-radio-row">
            <input
              type="radio"
              name="category"
              checked={selectedCategory === cat.value}
              onChange={() => {
                setSelectedCategory(cat.value);
                setCurrentPage(1);
              }}
            />
            <span>
              {cat.label} ({cat.count})
            </span>
          </label>
        ))}
      </div>

      <div className="filter-group">
        <h4>Price</h4>
        {[
          { label: 'All Prices', value: 'all' },
          { label: 'Under ₹600', value: '0-600' },
          { label: '₹600 – ₹2,000', value: '600-2000' },
          { label: '₹2,000 – ₹4,000', value: '2000-4000' },
          { label: '₹4,000 – ₹45,000', value: '4000-45000' },
          { label: '₹45,000 – ₹58,000', value: '45000-58000' },
        ].map((p) => (
          <label key={p.value} className="filter-radio-row">
            <input
              type="radio"
              name="price"
              checked={selectedPrice === p.value}
              onChange={() => {
                setSelectedPrice(p.value);
                setCurrentPage(1);
              }}
            />
            <span>{p.label}</span>
          </label>
        ))}
      </div>

      <div className="filter-group">
        <h4>Fabric</h4>
        {['Silk', 'Banarasi', 'Cotton', 'Chanderi', 'Georgette'].map((fab) => (
          <label key={fab} className="filter-check-row">
            <input
              type="checkbox"
              checked={selectedFabrics.includes(fab)}
              onChange={() => toggleFabric(fab)}
            />
            <span>{fab}</span>
          </label>
        ))}
      </div>

      <div className="filter-group">
        <h4>Customer Ratings</h4>
        <label className="filter-check-row">
          <input
            type="checkbox"
            checked={selectedMinRating === 4}
            onChange={() => {
              setSelectedMinRating((prev) => (prev === 4 ? 0 : 4));
              setCurrentPage(1);
            }}
          />
          <span>4&#9733; &amp; above</span>
        </label>
      </div>

      <div className="filter-group">
        <h4>Colour</h4>
        <div className="filter-swatch-grid">
          {COLOR_SWATCHES.map((sw) => (
            <button
              key={sw.name}
              type="button"
              className={`filter-swatch-dot ${selectedColor === sw.name ? 'is-selected' : ''}`}
              style={{ backgroundColor: sw.hex }}
              title={sw.name}
              aria-label={`Filter by ${sw.name}`}
              onClick={() => {
                setSelectedColor((prev) => (prev === sw.name ? '' : sw.name));
                setCurrentPage(1);
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="page-view">
      {/* Collection Hero Banner */}
      <section className="collection-hero">
        <img
          src={
            selectedCategory === 'Black Pottery'
              ? BRAND_ASSETS.blackPotteryBannerImg
              : BRAND_ASSETS.heritageFabricBannerImg
          }
          alt={
            selectedCategory === 'Black Pottery'
              ? 'Nizamabad handcrafted black pottery'
              : 'Crimson gold Banarasi silk texture'
          }
          className="collection-hero-img"
        />
        <div className="collection-hero-overlay" aria-hidden="true" />
        <div className="container collection-hero-content">
          <h1>{bannerTitle}</h1>
          <p>{bannerSubtitle}</p>
        </div>
      </section>

      <div className="container collection-layout">
        {/* Desktop Sidebar */}
        <aside className="collection-sidebar" aria-label="Product filters">
          {filterSidebarBody}
        </aside>

        {/* Main Product Area */}
        <div
          className={`collection-main ${
            selectedCategory === 'Black Pottery' ? 'is-black-pottery' : ''
          }`}
        >
          {selectedCategory === 'Black Pottery' && (
            <div className="collection-craft-intro">
              <h2>Nizamabad GI-Tagged Black Pottery</h2>
              <p>
                Originating in Nizamabad, Azamgarh (UP), this craft achieves its deep lustrous black
                finish through traditional rice-husk smoke-firing rather than paint.
              </p>
            </div>
          )}

          <div className="collection-toolbar">
            <button
              type="button"
              className="mobile-filter-trigger"
              onClick={() => setMobileFiltersOpen(true)}
            >
              <FilterIcon size={16} />
              <span>Filter By</span>
            </button>

            <span className="collection-count">
              Showing {paginatedProducts.length} of {filteredProducts.length} pieces
            </span>

            <label className="collection-sort-label">
              <span>Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="collection-sort-select"
              >
                <option value="featured">Latest First</option>
                <option value="rating">Customer Rating</option>
                <option value="discount">Discount</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </label>
          </div>

          {(selectedCategory !== 'All' ||
            selectedPrice !== 'all' ||
            selectedFabrics.length > 0 ||
            selectedColor ||
            selectedMinRating > 0 ||
            searchQuery) && (
            <div className="collection-active-chips">
              {searchQuery && (
                <button
                  type="button"
                  className="collection-chip"
                  onClick={onClearSearch}
                >
                  Search: {searchQuery} &times;
                </button>
              )}
              {selectedCategory !== 'All' && (
                <button
                  type="button"
                  className="collection-chip"
                  onClick={() => setSelectedCategory('All')}
                >
                  {selectedCategory} &times;
                </button>
              )}
              {selectedPrice !== 'all' && (
                <button
                  type="button"
                  className="collection-chip"
                  onClick={() => setSelectedPrice('all')}
                >
                  Price: &#8377;{selectedPrice} &times;
                </button>
              )}
              {selectedFabrics.map((fab) => (
                <button
                  key={fab}
                  type="button"
                  className="collection-chip"
                  onClick={() => toggleFabric(fab)}
                >
                  {fab} &times;
                </button>
              ))}
              {selectedColor && (
                <button
                  type="button"
                  className="collection-chip"
                  onClick={() => setSelectedColor('')}
                >
                  Color: {selectedColor} &times;
                </button>
              )}
              {selectedMinRating > 0 && (
                <button
                  type="button"
                  className="collection-chip"
                  onClick={() => setSelectedMinRating(0)}
                >
                  4&#9733; &amp; above &times;
                </button>
              )}
            </div>
          )}

          {paginatedProducts.length === 0 ? (
            <div className="empty-collection-state">
              <p>No weaves match your selected filters.</p>
              <button type="button" className="btn-primary-espresso" onClick={resetAllFilters}>
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="collection-product-grid">
              {paginatedProducts.map((product) => {
                const isWishlisted = wishlistIds.includes(product.id);
                return (
                  <article key={product.id} className="product-card">
                    <div className="product-media-box">
                      <a
                        href={getProductRoute(product)}
                        className="product-image-trigger"
                        onClick={(e) => {
                          e.preventDefault();
                          onOpenProduct(product);
                        }}
                        aria-label={`View ${product.title}`}
                      >
                        <img
                          src={product.image}
                          alt={product.alt}
                          className="product-card-img"
                          loading="lazy"
                        />
                      </a>

                      <button
                        type="button"
                        className={`wishlist-heart-btn ${isWishlisted ? 'is-wishlisted' : ''}`}
                        aria-label="Toggle wishlist"
                        onClick={() => onToggleWishlist(product.id)}
                      >
                        <HeartIcon size={18} filled={isWishlisted} />
                      </button>

                      <div className="product-hover-bar">
                        <button
                          type="button"
                          className="product-hover-btn"
                          onClick={() => onOpenProduct(product)}
                        >
                          Quick View
                        </button>
                        <button
                          type="button"
                          className="product-hover-btn product-hover-btn-dark"
                          onClick={() => onAddToBag(product)}
                        >
                          Add to Bag
                        </button>
                      </div>
                    </div>

                    <div className="product-meta">
                      <div className="product-title-row">
                        <h3 className="product-title">
                          <button
                            type="button"
                            className="product-title-btn"
                            onClick={() => onOpenProduct(product)}
                          >
                            {product.title}
                          </button>
                        </h3>
                        <span className="product-rating-pill" title={`${product.rating} out of 5`}>
                          {product.rating.toFixed(1)} &#9733;
                        </span>
                      </div>
                      <p className="product-price-row">
                        <span className="product-price">{product.formattedPrice}</span>
                        {product.discountPercent > 0 && product.formattedMrpPrice && (
                          <>
                            <span className="product-mrp-strike">{product.formattedMrpPrice}</span>
                            <span className="product-discount-pct">{product.discountPercent}% off</span>
                          </>
                        )}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {totalPages > 1 && (
            <nav className="pagination-bar" aria-label="Pagination">
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  className={`page-num-btn ${safePage === pageNum ? 'is-active' : ''}`}
                  onClick={() => {
                    setCurrentPage(pageNum);
                    window.scrollTo({ top: 180, behavior: 'smooth' });
                  }}
                >
                  {pageNum}
                </button>
              ))}
              {safePage < totalPages && (
                <button
                  type="button"
                  className="page-num-btn"
                  aria-label="Next page"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                >
                  <ArrowRightIcon size={14} />
                </button>
              )}
            </nav>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          className="drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Filter products"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <aside className="side-drawer filter-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <h2 className="drawer-title">Refine Collection</h2>
              <button
                type="button"
                className="drawer-close-btn"
                aria-label="Close filters"
                onClick={() => setMobileFiltersOpen(false)}
              >
                <CloseIcon size={20} />
              </button>
            </div>
            <div className="drawer-body">{filterSidebarBody}</div>
            <div className="drawer-footer">
              <button
                type="button"
                className="btn-primary-espresso drawer-checkout-btn"
                onClick={() => setMobileFiltersOpen(false)}
              >
                Show {filteredProducts.length} Pieces
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

export function ProductDetailPage({
  product,
  allProducts = [],
  wishlistIds,
  whatsappNumber = '',
  onToggleWishlist,
  onAddToBag,
  onBuyNow,
  onSelectProduct,
}) {
  return (
    <div className="page-view pdp-page-shell">
      <div className="container">
        <ProductDetailContent
          product={product}
          relatedPool={allProducts}
          wishlistIds={wishlistIds}
          whatsappNumber={whatsappNumber}
          onToggleWishlist={onToggleWishlist}
          onAddToBag={onAddToBag}
          onBuyNow={onBuyNow}
          onSelectProduct={onSelectProduct}
        />
      </div>
    </div>
  );
}

export function CartPage({
  items,
  summary,
  appliedCoupon,
  onApplyCoupon,
  onRemoveCoupon,
  onUpdateQty,
  onRemoveItem,
  onClearAll,
  onProceedCheckout,
  onContinueShopping,
}) {
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponBusy, setCouponBusy] = useState(false);

  const computed = summary || calculateCartTotals(items);
  const { subtotal, shipping, total, totalCount } = computed;
  const totalMrp = computed.totalMrp ?? subtotal;
  const totalDiscount = computed.totalDiscount ?? 0;
  const couponDiscount = Number(appliedCoupon?.discountAmount || 0);
  const finalTotal = Math.max(0, total - couponDiscount);
  const combinedSavings = totalDiscount + couponDiscount;

  const handleCouponSubmit = async (e) => {
    e.preventDefault();
    if (!onApplyCoupon) return;
    setCouponError('');
    setCouponBusy(true);
    try {
      const res = await onApplyCoupon(couponInput);
      if (!res?.valid) {
        setCouponError(res?.message || 'Invalid coupon code.');
      } else {
        setCouponInput('');
      }
    } finally {
      setCouponBusy(false);
    }
  };

  return (
    <div className="page-view cart-page-shell">
      <div className="container">
        <div className="cart-page-header">
          <h1 className="page-heading-serif">Your Cart ({totalCount})</h1>
          {items.length > 0 && (
            <button type="button" className="cart-clear-all-btn" onClick={onClearAll}>
              <TrashIcon size={15} />
              <span>Clear All</span>
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="empty-collection-state">
            <p>Your shopping bag is currently empty.</p>
            <button type="button" className="btn-primary-espresso" onClick={onContinueShopping}>
              Continue Shopping
            </button>
          </div>
        ) : (
          <div className="cart-page-grid">
            <div className="cart-items-col">
              {items.map((item) => (
                <div key={item.cartKey || item.id} className="cart-line-row">
                  <div className="cart-line-thumb-wrap">
                    <img src={item.image} alt={item.title} className="cart-line-img" />
                  </div>

                  <div className="cart-line-info">
                    <div className="cart-line-top">
                      <div>
                        <h3>{item.title}</h3>
                        <p className="cart-line-variant">{item.subtitle || item.color}</p>
                        <span
                          className={`cart-stock-pill ${
                            item.availableStock > 0 && item.availableStock <= 5 ? 'is-low' : ''
                          }`}
                        >
                          {item.availableStock <= 0
                            ? 'Out of stock'
                            : item.availableStock <= 5
                              ? `Only ${item.availableStock} left`
                              : 'In stock'}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="cart-trash-btn"
                        aria-label={`Remove ${item.title}`}
                        onClick={() => onRemoveItem(item.cartKey || item.id)}
                      >
                        <TrashIcon size={17} />
                      </button>
                    </div>

                    <div className="cart-line-bottom">
                      <span className="cart-line-unit">
                        &#8377;{toPriceNumber(item.price).toLocaleString('en-IN')}
                        {item.mrp > item.price && (
                          <>
                            <span className="cart-mrp-strike">
                              &#8377;{toPriceNumber(item.mrp).toLocaleString('en-IN')}
                            </span>
                            <span className="cart-discount-tag">{item.discountPercent}% OFF</span>
                          </>
                        )}
                      </span>

                      <span className="qty-fixed-badge">Qty: 1</span>

                      <strong className="cart-line-subtotal">
                        &#8377;{toPriceNumber(item.price).toLocaleString('en-IN')}
                      </strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <aside className="cart-summary-card">
              {totalDiscount > 0 && (
                <>
                  <div className="summary-row">
                    <span>Total MRP</span>
                    <span>&#8377;{totalMrp.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="summary-row">
                    <span>Discount on MRP</span>
                    <span className="cart-discount-tag">
                      &minus;&#8377;{totalDiscount.toLocaleString('en-IN')}
                    </span>
                  </div>
                </>
              )}
              <div className="summary-row">
                <span>Subtotal ({totalCount} {totalCount === 1 ? 'item' : 'items'})</span>
                <span>&#8377;{subtotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="summary-row">
                <span>Delivery</span>
                <span>{shipping === 0 ? 'Free' : `₹${shipping}`}</span>
              </div>
              {appliedCoupon ? (
                <div className="coupon-applied-pill">
                  <span>
                    Coupon <strong>{appliedCoupon.code}</strong> (&minus;&#8377;
                    {couponDiscount.toLocaleString('en-IN')})
                  </span>
                  <button
                    type="button"
                    className="btn-link-underline"
                    onClick={() => {
                      setCouponError('');
                      onRemoveCoupon?.();
                    }}
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form className="coupon-inline-form" onSubmit={handleCouponSubmit}>
                  <input
                    type="text"
                    placeholder="Coupon code (e.g. WELCOME10)"
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value.toUpperCase());
                      if (couponError) setCouponError('');
                    }}
                    aria-label="Coupon code"
                  />
                  <button type="submit" disabled={couponBusy}>
                    {couponBusy ? '...' : 'Apply'}
                  </button>
                </form>
              )}
              {couponError && <p className="form-error-msg">{couponError}</p>}
              {couponDiscount > 0 && (
                <div className="summary-row coupon-discount-row">
                  <span>Coupon Discount ({appliedCoupon.code})</span>
                  <span>&minus;&#8377;{couponDiscount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="summary-row summary-total-row">
                <span>Total Amount</span>
                <strong>&#8377;{finalTotal.toLocaleString('en-IN')}</strong>
              </div>
              {combinedSavings > 0 && (
                <p className="cart-savings-banner">
                  You save &#8377;{combinedSavings.toLocaleString('en-IN')} on this order
                </p>
              )}

              <button
                type="button"
                className="btn-primary-espresso summary-cta-btn"
                onClick={onProceedCheckout}
              >
                <span>Proceed to Checkout</span>
                <ArrowRightIcon size={15} />
              </button>

              <button
                type="button"
                className="summary-secondary-btn"
                onClick={onContinueShopping}
              >
                Continue Shopping
              </button>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

export function CheckoutPage({
  items,
  summary,
  appliedCoupon = null,
  onApplyCoupon,
  onRemoveCoupon,
  addresses = [],
  currentUser = null,
  onLoadBootstrap,
  onCreateAddress,
  onUpdateAddress,
  onDeleteAddress,
  onPlaceOrder,
  onVerifyRazorpayOrder,
  onInlineLogin,
  onInlineRegister,
  onCompleteInlineAuth,
  onSendVerification,
  onVerifyEmail,
  onForgotPassword,
  onResetPassword,
  onUpdatePassword,
  onRequireLogin,
  onNavigate,
  onBackToShop,
  onTrackOrder,
}) {
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [termsError, setTermsError] = useState('');
  const [shipPhoneError, setShipPhoneError] = useState('');
  const [billPhoneError, setBillPhoneError] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponBusy, setCouponBusy] = useState(false);
  const [checkoutConfig, setCheckoutConfig] = useState(null);
  const [countries, setCountries] = useState([]);
  const [shippingStates, setShippingStates] = useState([]);
  const [shippingCities, setShippingCities] = useState([]);
  const [billingStates, setBillingStates] = useState([]);
  const [billingCities, setBillingCities] = useState([]);
  const [bootstrapLoading, setBootstrapLoading] = useState(true);
  const [bootstrapError, setBootstrapError] = useState('');

  // Inline Registration, Password / Confirm Password & Email Verification state inside Step 1
  const [inlineAuthTab, setInlineAuthTab] = useState('register');
  const [showInlineRegister, setShowInlineRegister] = useState(false);
  const [regForm, setRegForm] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotOtpSent, setForgotOtpSent] = useState(false);
  const [forgotDevCode, setForgotDevCode] = useState('');
  const [forgotForm, setForgotForm] = useState({
    email: '',
    code: '',
    password: '',
    confirmPassword: '',
  });
  const [showRegPass, setShowRegPass] = useState(false);
  const [showRegConfirmPass, setShowRegConfirmPass] = useState(false);
  const [inlineAuthBusy, setInlineAuthBusy] = useState(false);
  const [inlineAuthError, setInlineAuthError] = useState('');
  const [regFieldErrors, setRegFieldErrors] = useState({});
  const [loginFieldErrors, setLoginFieldErrors] = useState({});
  const [pendingInlineUser, setPendingInlineUser] = useState(null);
  const [inlineOtp, setInlineOtp] = useState('');
  const [inlineDevCode, setInlineDevCode] = useState('');
  const [inlineOtpInfo, setInlineOtpInfo] = useState('');

  // Signed-in account email verification & password/confirm-password update state
  const [showAccountVerify, setShowAccountVerify] = useState(false);
  const [accountOtp, setAccountOtp] = useState('');
  const [accountDevCode, setAccountDevCode] = useState('');
  const [accountVerifyBusy, setAccountVerifyBusy] = useState(false);
  const [accountVerifyError, setAccountVerifyError] = useState('');

  const [showChangePassword, setShowChangePassword] = useState(false);
  const [passForm, setPassForm] = useState({ password: '', confirmPassword: '' });
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmNewPass, setShowConfirmNewPass] = useState(false);
  const [savingPass, setSavingPass] = useState(false);
  const [passError, setPassError] = useState('');
  const [passSuccess, setPassSuccess] = useState('');

  const defaultSelectedId =
    addresses.find((a) => a.isDefault)?.id || addresses[0]?.id || '';
  const [selectedAddressId, setSelectedAddressId] = useState(defaultSelectedId);
  const [addingAddress, setAddingAddress] = useState(addresses.length === 0);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [newAddr, setNewAddr] = useState({
    name: currentUser?.name || '',
    phone: currentUser?.phone || '',
    pincode: '',
    line1: '',
    line2: '',
    countryId: '',
    country: '',
    stateId: '',
    state: '',
    cityId: '',
    city: '',
    addressType: '',
    latitude: null,
    longitude: null,
    formattedLocation: '',
    isDefault: addresses.length === 0,
  });
  const [showMapPicker, setShowMapPicker] = useState(true);
  const [shippingStateManual, setShippingStateManual] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);

  const [billingSameAsShipping, setBillingSameAsShipping] = useState(true);
  const [billingAddr, setBillingAddr] = useState({
    name: currentUser?.name || '',
    phone: currentUser?.phone || '',
    pincode: '',
    line1: '',
    line2: '',
    countryId: '',
    country: '',
    stateId: '',
    state: '',
    cityId: '',
    city: '',
  });
  const [billingStateManual, setBillingStateManual] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState('');
  const [savedUpis, setSavedUpis] = useState([]);
  const [savedCards, setSavedCards] = useState([]);
  const [selectedSavedUpiId, setSelectedSavedUpiId] = useState('');
  const [selectedSavedCardId, setSelectedSavedCardId] = useState('');
  const [quickUpiInput, setQuickUpiInput] = useState('');
  const [quickUpiMsg, setQuickUpiMsg] = useState('');
  const [savingQuickUpi, setSavingQuickUpi] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatusLabel, setSubmitStatusLabel] = useState('');
  const [formError, setFormError] = useState('');
  const [billingError, setBillingError] = useState('');
  const [submitError, setSubmitError] = useState('');

  const shippingSectionRef = useRef(null);
  const billingSectionRef = useRef(null);
  const onLoadBootstrapRef = useRef(onLoadBootstrap);
  onLoadBootstrapRef.current = onLoadBootstrap;

  // Load 100% live checkout data from PostgreSQL once per user session
  useEffect(() => {
    let active = true;
    setBootstrapLoading(true);
    setBootstrapError('');

    const loader = onLoadBootstrapRef.current
      ? onLoadBootstrapRef.current()
      : storeService.fetchCheckoutBootstrap(currentUser?.user_id || currentUser?.id);

    loader
      .then((data) => {
        if (!active || !data) return;
        const cfg = data.config || null;
        const liveCountries = Array.isArray(data.countries) ? data.countries : [];

        setCheckoutConfig(cfg);
        setCountries(liveCountries);

        if (cfg?.paymentMethods?.length > 0) {
          setPaymentMethod((prev) =>
            prev && cfg.paymentMethods.some((m) => (m.label || m.code) === prev)
              ? prev
              : cfg.paymentMethods[0].label || cfg.paymentMethods[0].code || ''
          );
        }

        const firstCountry = liveCountries[0] || null;
        const defaultAddrType = cfg?.addressTypes?.[0]?.code || '';

        setNewAddr((prev) => ({
          ...prev,
          addressType: prev.addressType || defaultAddrType,
          countryId: prev.countryId || (firstCountry ? String(firstCountry.country_id) : ''),
          country: prev.country || (firstCountry ? firstCountry.country_name : ''),
        }));
        setBillingAddr((prev) => ({
          ...prev,
          countryId: prev.countryId || (firstCountry ? String(firstCountry.country_id) : ''),
          country: prev.country || (firstCountry ? firstCountry.country_name : ''),
        }));
      })
      .catch((err) => {
        if (active) {
          setBootstrapError(err?.message || 'Unable to load live checkout configuration.');
        }
      })
      .finally(() => {
        if (active) setBootstrapLoading(false);
      });

    return () => {
      active = false;
    };
  }, [currentUser?.user_id, currentUser?.id]);

  useEffect(() => {
    const uid = currentUser?.user_id || currentUser?.id || null;
    if (!uid) {
      setSavedUpis([]);
      setSavedCards([]);
      setSelectedSavedUpiId('');
      setSelectedSavedCardId('');
      return undefined;
    }
    let mounted = true;
    Promise.all([
      storeService.fetchSavedUpis(uid),
      storeService.fetchSavedCards(uid),
    ]).then(([upis, cards]) => {
      if (!mounted) return;
      const uList = Array.isArray(upis) ? upis : [];
      const cList = Array.isArray(cards) ? cards : [];
      setSavedUpis(uList);
      setSavedCards(cList);
      if (uList[0]?.id) setSelectedSavedUpiId((prev) => prev || uList[0].id);
      if (cList[0]?.id) setSelectedSavedCardId((prev) => prev || cList[0].id);
    });
    return () => {
      mounted = false;
    };
  }, [currentUser?.user_id, currentUser?.id]);

  // Dynamically load States whenever Shipping Country changes
  useEffect(() => {
    let active = true;
    if (!newAddr.countryId) {
      setShippingStates([]);
      return undefined;
    }
    storeService.fetchStates(newAddr.countryId).then((list) => {
      if (!active) return;
      setShippingStates(list);
      if (list.length === 0) {
        setShippingStateManual(true);
      } else {
        setShippingStateManual((prevManual) => {
          if (newAddr.state && !newAddr.stateId) {
            const matched = list.find(
              (s) => s.state_name.toLowerCase() === newAddr.state.trim().toLowerCase()
            );
            if (matched) {
              setNewAddr((p) => ({ ...p, stateId: String(matched.state_id) }));
              return false;
            }
            return true;
          }
          return prevManual && list.length > 0 ? prevManual : false;
        });
      }
    });
    return () => {
      active = false;
    };
  }, [newAddr.countryId]);

  // Dynamically load Cities whenever Shipping State changes
  useEffect(() => {
    let active = true;
    if (!newAddr.stateId) {
      setShippingCities([]);
      return undefined;
    }
    storeService.fetchCities(newAddr.stateId).then((list) => {
      if (active) setShippingCities(list);
    });
    return () => {
      active = false;
    };
  }, [newAddr.stateId]);

  // Dynamically load States whenever Billing Country changes
  useEffect(() => {
    let active = true;
    if (!billingAddr.countryId) {
      setBillingStates([]);
      return undefined;
    }
    storeService.fetchStates(billingAddr.countryId).then((list) => {
      if (!active) return;
      setBillingStates(list);
      setBillingStateManual(list.length === 0);
    });
    return () => {
      active = false;
    };
  }, [billingAddr.countryId]);

  // Dynamically load Cities whenever Billing State changes
  useEffect(() => {
    let active = true;
    if (!billingAddr.stateId) {
      setBillingCities([]);
      return undefined;
    }
    storeService.fetchCities(billingAddr.stateId).then((list) => {
      if (active) setBillingCities(list);
    });
    return () => {
      active = false;
    };
  }, [billingAddr.stateId]);

  useEffect(() => {
    if (addresses.length === 0) {
      setAddingAddress(true);
      setSelectedAddressId('');
    } else if (!addresses.some((a) => a.id === selectedAddressId)) {
      const preferred = addresses.find((a) => a.isDefault) || addresses[0];
      setSelectedAddressId(preferred?.id || '');
    }
  }, [addresses, selectedAddressId]);

  useEffect(() => {
    if (!currentUser) return;
    setNewAddr((prev) => ({
      ...prev,
      name: prev.name || currentUser.name || '',
      phone: prev.phone || currentUser.phone || '',
    }));
    setBillingAddr((prev) => ({
      ...prev,
      name: prev.name || currentUser.name || '',
      phone: prev.phone || currentUser.phone || '',
    }));
  }, [currentUser]);

  const subtotal = summary?.subtotal ?? 0;
  const shipping = 0;
  const total = summary?.subtotal ?? summary?.total ?? 0;
  const currency = checkoutConfig?.currencySymbol || '';
  const paymentMethods = (checkoutConfig?.paymentMethods || []).filter(
    (m) => !/\bcod\b|cash\s*on\s*delivery/i.test(`${m?.id || ''} ${m?.code || ''} ${m?.label || ''}`)
  );
  const addressTypes = checkoutConfig?.addressTypes || [];
  const freeThreshold = 0;
  const freeRemaining = 0;

  const activeAddress =
    addresses.find((a) => a.id === selectedAddressId) || addresses[0] || null;

  const openNewAddressForm = () => {
    setFormError('');
    setSubmitError('');
    setEditingAddressId(null);
    setShippingStateManual(false);
    const firstCountry = countries[0] || null;
    setNewAddr({
      name: currentUser?.name || '',
      phone: currentUser?.phone || '',
      pincode: '',
      line1: '',
      line2: '',
      countryId: firstCountry ? String(firstCountry.country_id) : '',
      country: firstCountry ? firstCountry.country_name : '',
      stateId: '',
      state: '',
      cityId: '',
      city: '',
      addressType: addressTypes[0]?.code || '',
      latitude: null,
      longitude: null,
      formattedLocation: '',
      isDefault: addresses.length === 0,
    });
    setShowMapPicker(true);
    setAddingAddress(true);
  };

  const openEditAddressForm = (addr, e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    setFormError('');
    setSubmitError('');
    const matchedCountry =
      countries.find((c) => String(c.country_id) === String(addr.countryId)) ||
      countries.find(
        (c) =>
          addr.country && c.country_name.toLowerCase() === addr.country.trim().toLowerCase()
      ) ||
      countries[0] ||
      null;
    const matchedState = shippingStates.find(
      (s) =>
        (addr.stateId && String(s.state_id) === String(addr.stateId)) ||
        (addr.state && s.state_name.toLowerCase() === addr.state.trim().toLowerCase())
    );
    setShippingStateManual(Boolean(addr.state && !matchedState));
    setEditingAddressId(addr.id);
    setNewAddr({
      name: addr.name || currentUser?.name || '',
      phone: addr.phone || currentUser?.phone || '',
      pincode: addr.pincode || '',
      line1: addr.line1 || '',
      line2: addr.line2 || '',
      countryId: matchedCountry ? String(matchedCountry.country_id) : addr.countryId ? String(addr.countryId) : '',
      country: matchedCountry ? matchedCountry.country_name : addr.country || '',
      stateId: matchedState ? String(matchedState.state_id) : addr.stateId ? String(addr.stateId) : '',
      state: addr.state || '',
      cityId: addr.cityId ? String(addr.cityId) : '',
      city: addr.city || '',
      addressType: addr.addressType || addressTypes[0]?.code || '',
      latitude: addr.latitude ?? null,
      longitude: addr.longitude ?? null,
      formattedLocation: addr.formattedLocation || '',
      isDefault: Boolean(addr.isDefault),
    });
    setSelectedAddressId(addr.id);
    setShowMapPicker(true);
    setAddingAddress(true);
  };

  const handleMapLocationResolved = (geo) => {
    if (!geo) return;
    setFormError('');
    setNewAddr((prev) => {
      const matchedCountry = geo.country
        ? countries.find((c) => c.country_name.toLowerCase() === geo.country.trim().toLowerCase())
        : null;
      const nextCountryId = matchedCountry ? String(matchedCountry.country_id) : prev.countryId;
      const nextCountryName = matchedCountry?.country_name || geo.country || prev.country;

      const matchedState =
        geo.state && shippingStates.length > 0
          ? shippingStates.find((s) => s.state_name.toLowerCase() === geo.state.trim().toLowerCase())
          : null;
      if (geo.state && !matchedState) {
        setShippingStateManual(true);
      } else if (matchedState) {
        setShippingStateManual(false);
      }

      return {
        ...prev,
        latitude: geo.latitude ?? prev.latitude,
        longitude: geo.longitude ?? prev.longitude,
        formattedLocation: geo.formattedLocation || prev.formattedLocation,
        countryId: nextCountryId,
        country: nextCountryName,
        stateId: matchedState ? String(matchedState.state_id) : geo.state ? '' : prev.stateId,
        state: geo.state || prev.state,
        city: geo.city || prev.city,
        cityId: '',
        pincode: geo.pincode || prev.pincode,
        line1: geo.street || prev.line1,
        line2: geo.locality || prev.line2,
      };
    });
  };

  const handleShippingCountryChange = (e) => {
    const selectedId = e.target.value;
    const match = countries.find((c) => String(c.country_id) === String(selectedId));
    setNewAddr((prev) => ({
      ...prev,
      countryId: selectedId,
      country: match?.country_name || '',
      stateId: '',
      state: '',
      cityId: '',
      city: '',
    }));
  };

  const handleShippingStateSelect = (e) => {
    const val = e.target.value;
    if (val === '__custom__') {
      setShippingStateManual(true);
      setNewAddr((prev) => ({ ...prev, stateId: '', state: '', cityId: '', city: '' }));
      return;
    }
    const match = shippingStates.find((s) => String(s.state_id) === String(val));
    setNewAddr((prev) => ({
      ...prev,
      stateId: val,
      state: match?.state_name || '',
      cityId: '',
      city: '',
    }));
  };

  const handleShippingCityChange = (val) => {
    const match = shippingCities.find(
      (c) => c.city_name.toLowerCase() === String(val).trim().toLowerCase()
    );
    setNewAddr((prev) => ({
      ...prev,
      city: val,
      cityId: match ? String(match.city_id) : '',
    }));
  };

  const handleBillingCountryChange = (e) => {
    const selectedId = e.target.value;
    const match = countries.find((c) => String(c.country_id) === String(selectedId));
    setBillingAddr((prev) => ({
      ...prev,
      countryId: selectedId,
      country: match?.country_name || '',
      stateId: '',
      state: '',
      cityId: '',
      city: '',
    }));
  };

  const handleBillingStateSelect = (e) => {
    const val = e.target.value;
    if (val === '__custom__') {
      setBillingStateManual(true);
      setBillingAddr((prev) => ({ ...prev, stateId: '', state: '', cityId: '', city: '' }));
      return;
    }
    const match = billingStates.find((s) => String(s.state_id) === String(val));
    setBillingAddr((prev) => ({
      ...prev,
      stateId: val,
      state: match?.state_name || '',
      cityId: '',
      city: '',
    }));
  };

  const handleBillingCityChange = (val) => {
    const match = billingCities.find(
      (c) => c.city_name.toLowerCase() === String(val).trim().toLowerCase()
    );
    setBillingAddr((prev) => ({
      ...prev,
      city: val,
      cityId: match ? String(match.city_id) : '',
    }));
  };

  const validateAddressFields = (addr) => {
    if (!addr.name?.trim()) return 'Please enter recipient full name.';
    const phoneErr = validateIndianMobile(addr.phone, { required: true });
    if (phoneErr) return phoneErr;
    if (!/^\d{6}$/.test(String(addr.pincode || '').trim())) {
      return 'Please enter a valid 6-digit postal / pin code.';
    }
    if (!addr.line1?.trim()) return 'Please enter house no., building, and street address.';
    if (!addr.country?.trim()) return 'Please select a country.';
    if (!addr.state?.trim()) return 'Please select or enter a state.';
    if (!addr.city?.trim()) return 'Please enter a city / town.';
    return '';
  };

  const saveOrUpdateAddressFromForm = async () => {
    const validationError = validateAddressFields(newAddr);
    if (validationError) {
      setFormError(validationError);
      return null;
    }

    setFormError('');
    setSavingAddress(true);
    try {
      const payload = {
        name: newAddr.name.trim(),
        phone: newAddr.phone.trim(),
        pincode: newAddr.pincode.trim(),
        line1: newAddr.line1.trim(),
        line2: newAddr.line2.trim(),
        countryId: newAddr.countryId || null,
        country: newAddr.country.trim(),
        stateId: newAddr.stateId || null,
        state: newAddr.state.trim(),
        cityId: newAddr.cityId || null,
        city: newAddr.city.trim(),
        addressType: newAddr.addressType || addressTypes[0]?.code || '',
        latitude: newAddr.latitude ?? null,
        longitude: newAddr.longitude ?? null,
        formattedLocation: newAddr.formattedLocation || '',
        isDefault: Boolean(newAddr.isDefault || addresses.length === 0),
      };

      const saved = editingAddressId
        ? await onUpdateAddress?.(editingAddressId, payload)
        : await onCreateAddress?.(payload);

      if (saved?.id) {
        setSelectedAddressId(saved.id);
      }
      setEditingAddressId(null);
      setAddingAddress(false);
      return saved || { id: editingAddressId, ...payload };
    } catch (err) {
      const msg = err?.message || 'Could not save shipping address.';
      setFormError(msg);
      return null;
    } finally {
      setSavingAddress(false);
    }
  };

  const handleSaveNewAddress = async (e) => {
    e.preventDefault();
    await saveOrUpdateAddressFromForm();
  };

  const handleRemoveAddress = async (addressId, e) => {
    e.preventDefault();
    e.stopPropagation();
    if (String(editingAddressId) === String(addressId)) {
      setEditingAddressId(null);
      setAddingAddress(false);
    }
    await onDeleteAddress?.(addressId);
  };

  const validateRegField = (field, value) => {
    let msg = '';
    if (field === 'name') msg = validateFullName(value);
    else if (field === 'phone') msg = validateIndianMobile(value, { required: true });
    else if (field === 'email') msg = validateEmail(value);
    setRegFieldErrors((prev) => ({ ...prev, [field]: msg }));
    return msg;
  };

  // Inline Registration / Login / Email Verification / Confirm Password Handlers in Step 1
  const handleInlineRegisterSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = regForm.email.trim();
    const nameErr = validateFullName(regForm.name);
    const phoneErr = validateIndianMobile(regForm.phone, { required: true });
    const emailErr = validateEmail(cleanEmail);
    setRegFieldErrors({
      name: nameErr,
      phone: phoneErr,
      email: emailErr,
    });
    if (nameErr || phoneErr || emailErr) {
      setInlineAuthError('');
      return;
    }
    if (regForm.password.length < 6) {
      setInlineAuthError('Password must be at least 6 characters.');
      return;
    }
    if (!regForm.confirmPassword) {
      setInlineAuthError('Please confirm your password.');
      return;
    }
    if (regForm.password !== regForm.confirmPassword) {
      setInlineAuthError('Passwords do not match.');
      return;
    }

    setInlineAuthError('');
    setInlineOtpInfo('');
    setInlineAuthBusy(true);
    try {
      const created = await onInlineRegister?.({
        name: regForm.name.trim(),
        phone: regForm.phone.trim(),
        email: cleanEmail,
        password: regForm.password,
        confirmPassword: regForm.confirmPassword,
      });
      if (created) {
        await onCompleteInlineAuth?.(created, `Welcome, ${created.name}!`);
        setShowInlineRegister(false);
        setPendingInlineUser(null);
        setInlineDevCode('');
        setInlineOtp('');
      }
    } catch (err) {
      setInlineAuthError(err?.message || 'Registration failed.');
    } finally {
      setInlineAuthBusy(false);
    }
  };

  const handleInlineVerifyOtpSubmit = async (e) => {
    e.preventDefault();
    const cleanOtp = inlineOtp.replace(/\D/g, '');
    if (cleanOtp.length !== 6) {
      setInlineAuthError('Please enter the 6-digit verification code.');
      return;
    }
    setInlineAuthError('');
    setInlineAuthBusy(true);
    try {
      const targetEmail = pendingInlineUser?.email || regForm.email.trim().toLowerCase();
      const res = await onVerifyEmail?.({ email: targetEmail, code: cleanOtp });
      const verifiedUser = res?.user || { ...pendingInlineUser, isEmailVerified: true };
      await onCompleteInlineAuth?.(verifiedUser, 'Email verified! Now complete your delivery address.');
      setPendingInlineUser(null);
      setShowInlineRegister(false);
      setInlineDevCode('');
      setInlineOtp('');
    } catch (err) {
      setInlineAuthError(err?.message || 'Invalid verification code.');
    } finally {
      setInlineAuthBusy(false);
    }
  };

  const handleInlineResendOtp = async () => {
    const targetEmail = pendingInlineUser?.email || regForm.email.trim().toLowerCase();
    if (!targetEmail || inlineAuthBusy) return;
    setInlineAuthError('');
    setInlineAuthBusy(true);
    try {
      const res = await onSendVerification?.(targetEmail);
      setInlineDevCode(res?.devVerificationCode || '');
      setInlineOtpInfo(res?.message || 'Verification code sent.');
    } catch (err) {
      setInlineAuthError(err?.message || 'Could not resend OTP.');
    } finally {
      setInlineAuthBusy(false);
    }
  };

  const handleInlineLoginSubmit = async (e) => {
    e.preventDefault();
    const emailErr = validateEmail(loginForm.email);
    setLoginFieldErrors({ email: emailErr });
    if (emailErr) {
      setInlineAuthError('');
      return;
    }
    if (!loginForm.password) {
      setInlineAuthError('Please enter your password.');
      return;
    }
    setInlineAuthError('');
    setInlineAuthBusy(true);
    try {
      await onInlineLogin?.({ email: loginForm.email.trim(), password: loginForm.password });
      setShowInlineRegister(false);
    } catch (err) {
      setInlineAuthError(err?.message || 'Sign in failed.');
    } finally {
      setInlineAuthBusy(false);
    }
  };

  const handleInlineSendResetOtp = async (e) => {
    e?.preventDefault?.();
    const cleanEmail = (forgotForm.email || loginForm.email).trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setInlineAuthError('Please enter your registered email address.');
      return;
    }
    setInlineAuthError('');
    setInlineAuthBusy(true);
    try {
      const res = await onForgotPassword?.(cleanEmail);
      setForgotForm((f) => ({ ...f, email: cleanEmail }));
      setForgotDevCode(res?.devVerificationCode || '');
      setForgotOtpSent(true);
      setInlineOtpInfo(res?.message || 'Reset OTP sent to your email.');
    } catch (err) {
      setInlineAuthError(err?.message || 'Could not send password reset code.');
    } finally {
      setInlineAuthBusy(false);
    }
  };

  const openInlineForgotFlow = async () => {
    const typedEmail = loginForm.email.trim().toLowerCase();
    setForgotMode(true);
    setForgotOtpSent(false);
    setForgotDevCode('');
    setForgotForm({
      email: typedEmail,
      code: '',
      password: '',
      confirmPassword: '',
    });
    setInlineAuthError('');

    if (typedEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(typedEmail)) {
      setInlineAuthBusy(true);
      try {
        const res = await onForgotPassword?.(typedEmail);
        setForgotDevCode(res?.devVerificationCode || '');
        setForgotOtpSent(true);
        setInlineOtpInfo(res?.message || 'Reset OTP sent to your email.');
      } catch (err) {
        setInlineAuthError(err?.message || 'Could not send password reset code.');
      } finally {
        setInlineAuthBusy(false);
      }
    }
  };

  const handleInlineResetPasswordSubmit = async (e) => {
    e.preventDefault();
    const cleanOtp = forgotForm.code.replace(/\D/g, '');
    if (cleanOtp.length !== 6) {
      setInlineAuthError('Please enter the 6-digit reset OTP.');
      return;
    }
    if (forgotForm.password.length < 6) {
      setInlineAuthError('New password must be at least 6 characters.');
      return;
    }
    if (forgotForm.password !== forgotForm.confirmPassword) {
      setInlineAuthError('Passwords do not match.');
      return;
    }
    setInlineAuthError('');
    setInlineAuthBusy(true);
    try {
      await onResetPassword?.({
        email: forgotForm.email.trim().toLowerCase(),
        code: cleanOtp,
        password: forgotForm.password,
        confirmPassword: forgotForm.confirmPassword,
      });
      setForgotMode(false);
      setForgotOtpSent(false);
      setForgotDevCode('');
      setForgotForm({ email: '', code: '', password: '', confirmPassword: '' });
      setShowInlineRegister(false);
    } catch (err) {
      setInlineAuthError(err?.message || 'Could not reset password.');
    } finally {
      setInlineAuthBusy(false);
    }
  };

  const handleTriggerAccountVerify = async () => {
    if (!currentUser?.email || accountVerifyBusy) return;
    setAccountVerifyError('');
    setAccountVerifyBusy(true);
    try {
      const res = await onSendVerification?.(currentUser.email);
      setAccountDevCode(res?.devVerificationCode || '');
      setShowAccountVerify(true);
    } catch (err) {
      setAccountVerifyError(err?.message || 'Could not send verification OTP.');
    } finally {
      setAccountVerifyBusy(false);
    }
  };

  const handleConfirmAccountOtp = async (e) => {
    e.preventDefault();
    const cleanOtp = accountOtp.replace(/\D/g, '');
    if (cleanOtp.length !== 6) {
      setAccountVerifyError('Please enter the 6-digit verification code.');
      return;
    }
    setAccountVerifyError('');
    setAccountVerifyBusy(true);
    try {
      await onVerifyEmail?.({ email: currentUser.email, code: cleanOtp });
      setShowAccountVerify(false);
      setAccountOtp('');
      setAccountDevCode('');
    } catch (err) {
      setAccountVerifyError(err?.message || 'Invalid verification code.');
    } finally {
      setAccountVerifyBusy(false);
    }
  };

  const handleUpdatePasswordSubmit = async (e) => {
    e.preventDefault();
    setPassError('');
    setPassSuccess('');
    if (passForm.password.length < 6) {
      setPassError('Password must be at least 6 characters.');
      return;
    }
    if (!passForm.confirmPassword) {
      setPassError('Please confirm your password.');
      return;
    }
    if (passForm.password !== passForm.confirmPassword) {
      setPassError('Passwords do not match.');
      return;
    }
    setSavingPass(true);
    try {
      await onUpdatePassword?.({
        password: passForm.password,
        confirmPassword: passForm.confirmPassword,
      });
      setPassSuccess('Password updated.');
      setPassForm({ password: '', confirmPassword: '' });
      setShowChangePassword(false);
    } catch (err) {
      setPassError(err?.message || 'Could not update password.');
    } finally {
      setSavingPass(false);
    }
  };

  const handleOrderSubmit = async () => {
    if (items.length === 0 || isSubmitting) return;
    setSubmitError('');

    if (!currentUser || showInlineRegister) {
      const msg = 'Please complete Sign In / Account Registration in Step 1 above.';
      setInlineAuthError((prev) => prev || msg);
      setSubmitError(msg);
      shippingSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    let orderAddress = activeAddress;
    if (!orderAddress || addingAddress) {
      const saved = await saveOrUpdateAddressFromForm();
      if (!saved) {
        setAddingAddress(true);
        const msg =
          'Please complete and save your Shipping Address above before placing your order.';
        setFormError((prev) => prev || msg);
        setSubmitError(msg);
        shippingSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      orderAddress = saved;
    }

    let resolvedBilling = orderAddress;
    if (!billingSameAsShipping) {
      const billErr = validateAddressFields(billingAddr);
      if (billErr) {
        setBillingError(billErr);
        setSubmitError(billErr);
        billingSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      setBillingError('');
      resolvedBilling = {
        ...billingAddr,
        name: billingAddr.name.trim(),
        phone: billingAddr.phone.trim(),
        pincode: billingAddr.pincode.trim(),
        line1: billingAddr.line1.trim(),
        line2: billingAddr.line2.trim(),
        city: billingAddr.city.trim(),
        state: billingAddr.state.trim(),
        country: billingAddr.country.trim(),
      };
    } else {
      setBillingError('');
    }

    if (paymentMethods.length > 0 && !paymentMethod) {
      setSubmitError('Please select a payment method.');
      return;
    }

    if (!acceptedTerms) {
      setTermsError('Please accept the Terms & Conditions and Privacy Policy to continue.');
      return;
    }
    setTermsError('');

    const activeCouponCode = appliedCoupon?.code || '';
    const activeDiscountAmount = Number(appliedCoupon?.discountAmount || 0);

    setIsSubmitting(true);
    setSubmitStatusLabel('Initializing Razorpay...');
    try {
      {
        const rzpOrder = await storeService.createRazorpayOrder({
          items,
          paymentMethod,
          couponCode: activeCouponCode,
          discountAmount: activeDiscountAmount,
        });

        setSubmitStatusLabel('Awaiting Payment in Razorpay...');
        const rzpResponse = await storeService.openRazorpayCheckout(
          {
            key: rzpOrder.key_id,
            amount: rzpOrder.amount,
            currency: rzpOrder.currency || 'INR',
            name: 'The WeaveNest',
            description:
              items.length === 1
                ? items[0].title
                : `${items.length} Handcrafted Weaves`,
            order_id: rzpOrder.razorpay_order_id,
            prefill: {
              name: orderAddress.name || currentUser?.name || '',
              email: currentUser?.email || '',
              contact: orderAddress.phone || currentUser?.phone || '',
            },
            notes: {
              shipping_city: orderAddress.city || '',
              payment_option: paymentMethod || 'Razorpay',
            },
            theme: {
              color: '#3a1c10',
            },
          },
          {
            userId: currentUser?.id || null,
            paymentMethod,
            amountInr: rzpOrder.total_amount,
          }
        );

        setSubmitStatusLabel('Verifying Payment...');
        const verifiedOrder = await onVerifyRazorpayOrder({
          razorpay_order_id: rzpResponse.razorpay_order_id,
          razorpay_payment_id: rzpResponse.razorpay_payment_id,
          razorpay_signature: rzpResponse.razorpay_signature,
          items,
          address: orderAddress,
          billingAddress: resolvedBilling,
          paymentMethod,
          couponCode: activeCouponCode,
          discountAmount: activeDiscountAmount,
        });
        setPlacedOrder(verifiedOrder);
      }
    } catch (err) {
      setSubmitError(err?.message || 'Payment or order placement failed. Please try again.');
    } finally {
      setIsSubmitting(false);
      setSubmitStatusLabel('');
    }
  };

  if (placedOrder) {
    const ship = placedOrder.address || {};
    const bill = placedOrder.billingAddress || ship;
    return (
      <div className="page-view checkout-page-shell">
        <div className="container checkout-confirm-wrap">
          <div className="checkout-confirm-card">
            <ShieldCheckIcon size={34} />
            <span className="modal-eyebrow">ORDER CONFIRMED</span>
            <h1 className="page-heading-serif">Thank you, {ship.name || currentUser?.name}</h1>
            <p>
              Your order <strong>{placedOrder.id}</strong> has been recorded for{' '}
              <strong>
                {currency}
                {toPriceNumber(placedOrder.total).toLocaleString('en-IN')}
              </strong>{' '}
              via {placedOrder.paymentMethod}.
            </p>
            {placedOrder.razorpayPaymentId && (
              <div className="checkout-payment-badge">
                <span>Payment Verified &bull; PAID</span>
                <span>Razorpay ID: {placedOrder.razorpayPaymentId}</span>
              </div>
            )}
            <div className="checkout-confirm-addresses">
              <div>
                <strong>Shipping Address</strong>
                <span>
                  {ship.name}
                  {ship.phone ? ` • ${ship.phone}` : ''}
                </span>
                <span>
                  {[ship.line1, ship.line2].filter(Boolean).join(', ')}, {ship.city} &ndash;{' '}
                  {ship.pincode}
                </span>
                <span>{[ship.state, ship.country].filter(Boolean).join(', ')}</span>
                {placedOrder.shippingLatitude != null && placedOrder.shippingLongitude != null && (
                  <span className="address-gps-pill">
                    GPS Pin: {Number(placedOrder.shippingLatitude).toFixed(5)},{' '}
                    {Number(placedOrder.shippingLongitude).toFixed(5)}
                  </span>
                )}
              </div>
              <div>
                <strong>Billing Address</strong>
                <span>
                  {bill.name}
                  {bill.phone ? ` • ${bill.phone}` : ''}
                </span>
                <span>
                  {[bill.line1, bill.line2].filter(Boolean).join(', ')}, {bill.city} &ndash;{' '}
                  {bill.pincode}
                </span>
                <span>{[bill.state, bill.country].filter(Boolean).join(', ')}</span>
              </div>
            </div>
            <div className="checkout-confirm-actions">
              {onTrackOrder && placedOrder.id && (
                <button
                  type="button"
                  className="btn-primary-espresso"
                  onClick={() => onTrackOrder(placedOrder.id)}
                >
                  <span>Track Your Order</span>
                  <ArrowRightIcon size={15} />
                </button>
              )}
              <button
                type="button"
                className={onTrackOrder ? 'btn-outline-espresso' : 'btn-primary-espresso'}
                onClick={onBackToShop}
              >
                <span>Continue Exploring</span>
                <ArrowRightIcon size={15} />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (bootstrapLoading && items.length === 0) {
    return (
      <div className="page-view checkout-page-shell">
        <div className="container">
          <div className="empty-collection-state">
            <p>Loading live checkout details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="page-view checkout-page-shell">
        <div className="container">
          <div className="empty-collection-state">
            <p>Add a weave to your bag before checking out.</p>
            <button type="button" className="btn-primary-espresso" onClick={onBackToShop}>
              Browse Collection
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-view checkout-page-shell">
      <div className="container">
        <h1 className="page-heading-serif checkout-heading">
          {checkoutConfig?.checkoutTitle || 'Checkout'}
        </h1>

        {bootstrapError && <p className="form-error-msg">{bootstrapError}</p>}

        <div className="checkout-grid">
          {/* Left Column */}
          <div className="checkout-left-col">
            {/* Step 1: Shipping Address */}
            <section className="checkout-step-box" ref={shippingSectionRef}>
              <div className="checkout-step-head">
                <div className="checkout-step-title">
                  <span className="step-num">1</span>
                  <h2>Shipping Address</h2>
                </div>
                {currentUser && addresses.length > 0 && (
                  <button
                    type="button"
                    className="checkout-link-action"
                    onClick={() => {
                      if (addingAddress) {
                        setAddingAddress(false);
                        setEditingAddressId(null);
                      } else {
                        openNewAddressForm();
                      }
                    }}
                  >
                    {addingAddress ? 'Cancel' : '+ Add New Address'}
                  </button>
                )}
              </div>

              {(!currentUser || showInlineRegister) ? (
                <div className="checkout-inline-auth-box">
                  <div className="checkout-inline-auth-head">
                    <div className="checkout-inline-auth-tabs">
                      <button
                        type="button"
                        className={`checkout-inline-tab ${inlineAuthTab === 'register' ? 'is-active' : ''}`}
                        onClick={() => {
                          setInlineAuthTab('register');
                          setInlineAuthError('');
                        }}
                      >
                        Create Account &amp; Verify Email
                      </button>
                      <button
                        type="button"
                        className={`checkout-inline-tab ${inlineAuthTab === 'login' ? 'is-active' : ''}`}
                        onClick={() => {
                          setInlineAuthTab('login');
                          setPendingInlineUser(null);
                          setInlineAuthError('');
                        }}
                      >
                        Sign In
                      </button>
                    </div>
                    {currentUser && (
                      <button
                        type="button"
                        className="checkout-link-action"
                        onClick={() => {
                          setShowInlineRegister(false);
                          setPendingInlineUser(null);
                          setInlineAuthError('');
                        }}
                      >
                        Back to Saved Addresses
                      </button>
                    )}
                  </div>

                  {inlineAuthTab === 'login' ? (
                    forgotMode ? (
                      <form
                        className="checkout-inline-auth-form"
                        onSubmit={forgotOtpSent ? handleInlineResetPasswordSubmit : handleInlineSendResetOtp}
                        noValidate
                      >
                        <p className="address-form-caption">RESET PASSWORD VIA EMAIL OTP</p>
                        <div className="address-form-grid">
                          <div className="address-field full-span">
                            <label htmlFor="chk-forgot-email">Registered Email Address *</label>
                            <input
                              id="chk-forgot-email"
                              type="email"
                              placeholder="you@example.com"
                              value={forgotForm.email}
                              onChange={(e) =>
                                setForgotForm({ ...forgotForm, email: e.target.value })
                              }
                            />
                          </div>
                          {forgotOtpSent && (
                            <>
                              {forgotDevCode && (
                                <div className="auth-dev-code-banner full-span">
                                  <span>
                                    Reset preview code (SMTP off): <strong>{forgotDevCode}</strong>
                                  </span>
                                  <button
                                    type="button"
                                    className="auth-fill-otp-btn"
                                    onClick={() =>
                                      setForgotForm((f) => ({ ...f, code: forgotDevCode }))
                                    }
                                  >
                                    Auto-fill
                                  </button>
                                </div>
                              )}
                              <div className="address-field full-span">
                                <label htmlFor="chk-forgot-otp">6-Digit OTP *</label>
                                <input
                                  id="chk-forgot-otp"
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={6}
                                  placeholder="Enter 6-digit OTP"
                                  value={forgotForm.code}
                                  onChange={(e) =>
                                    setForgotForm({
                                      ...forgotForm,
                                      code: e.target.value.replace(/\D/g, ''),
                                    })
                                  }
                                />
                              </div>
                              <div className="address-field">
                                <label htmlFor="chk-forgot-pass">New Password *</label>
                                <input
                                  id="chk-forgot-pass"
                                  type="password"
                                  placeholder="Minimum 6 characters"
                                  value={forgotForm.password}
                                  onChange={(e) =>
                                    setForgotForm({ ...forgotForm, password: e.target.value })
                                  }
                                />
                              </div>
                              <div className="address-field">
                                <label htmlFor="chk-forgot-cpass">Confirm New Password *</label>
                                <input
                                  id="chk-forgot-cpass"
                                  type="password"
                                  placeholder="Re-enter password"
                                  value={forgotForm.confirmPassword}
                                  onChange={(e) =>
                                    setForgotForm({
                                      ...forgotForm,
                                      confirmPassword: e.target.value,
                                    })
                                  }
                                />
                              </div>
                            </>
                          )}
                        </div>
                        {inlineAuthError && <p className="form-error-msg">{inlineAuthError}</p>}
                        <div className="address-form-actions">
                          <button
                            type="submit"
                            className="btn-primary-espresso"
                            disabled={inlineAuthBusy}
                          >
                            {inlineAuthBusy
                              ? 'Please wait...'
                              : forgotOtpSent
                              ? 'Reset Password & Sign In'
                              : 'Send Reset OTP'}
                          </button>
                          <button
                            type="button"
                            className="btn-link-underline"
                            onClick={() => {
                              setForgotMode(false);
                              setForgotOtpSent(false);
                              setInlineAuthError('');
                            }}
                          >
                            Back to Sign In
                          </button>
                        </div>
                      </form>
                    ) : (
                      <form className="checkout-inline-auth-form" onSubmit={handleInlineLoginSubmit} noValidate>
                        <div className="address-form-grid">
                          <div className="address-field">
                            <label htmlFor="chk-login-email">Email Address *</label>
                            <input
                              id="chk-login-email"
                              type="email"
                              autoComplete="email"
                              placeholder="you@example.com"
                              value={loginForm.email}
                              aria-invalid={Boolean(loginFieldErrors.email)}
                              onChange={(e) => {
                                const val = e.target.value;
                                setLoginForm({ ...loginForm, email: val });
                                if (loginFieldErrors.email) {
                                  setLoginFieldErrors({ email: validateEmail(val) });
                                }
                              }}
                              onBlur={(e) =>
                                setLoginFieldErrors({ email: validateEmail(e.target.value) })
                              }
                            />
                            {loginFieldErrors.email && (
                              <p className="form-error-msg" role="alert">
                                {loginFieldErrors.email}
                              </p>
                            )}
                          </div>
                          <div className="address-field">
                            <label htmlFor="chk-login-pass">Password *</label>
                            <div className="auth-password-wrap">
                              <input
                                id="chk-login-pass"
                                type={showLoginPass ? 'text' : 'password'}
                                autoComplete="current-password"
                                placeholder="Enter your password"
                                value={loginForm.password}
                                onChange={(e) =>
                                  setLoginForm({ ...loginForm, password: e.target.value })
                                }
                              />
                              <button
                                type="button"
                                className="auth-password-toggle"
                                onClick={() => setShowLoginPass((v) => !v)}
                                aria-label={showLoginPass ? 'Hide password' : 'Show password'}
                              >
                                {showLoginPass ? 'Hide' : 'Show'}
                              </button>
                            </div>
                          </div>
                        </div>
                        {inlineAuthError && (
                          <div className="checkout-error-with-action">
                            <p className="form-error-msg">{inlineAuthError}</p>
                            <button
                              type="button"
                              className="btn-link-underline"
                              onClick={openInlineForgotFlow}
                            >
                              Reset password via Email OTP
                            </button>
                          </div>
                        )}
                        <div className="address-form-actions">
                          <button
                            type="submit"
                            className="btn-primary-espresso"
                            disabled={inlineAuthBusy}
                          >
                            {inlineAuthBusy ? 'Signing In...' : 'Sign In & Continue Checkout'}
                          </button>
                          <button
                            type="button"
                            className="btn-link-underline"
                            onClick={openInlineForgotFlow}
                          >
                            Forgot Password?
                          </button>
                        </div>
                      </form>
                    )
                  ) : pendingInlineUser ? (
                    <form className="checkout-inline-otp-form" onSubmit={handleInlineVerifyOtpSubmit} noValidate>
                      <p className="auth-info-msg">
                        {inlineOtpInfo || `Verify 6-digit OTP sent to ${pendingInlineUser.email}`}
                      </p>
                      {inlineDevCode && (
                        <div className="auth-dev-code-banner">
                          <span>
                            Email preview code (SMTP off): <strong>{inlineDevCode}</strong>
                          </span>
                          <button
                            type="button"
                            className="auth-fill-otp-btn"
                            onClick={() => setInlineOtp(inlineDevCode)}
                          >
                            Auto-fill
                          </button>
                        </div>
                      )}
                      <div className="checkout-otp-inline-row">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="Enter 6-digit OTP"
                          value={inlineOtp}
                          onChange={(e) => setInlineOtp(e.target.value.replace(/\D/g, ''))}
                        />
                        <button
                          type="submit"
                          className="btn-primary-espresso"
                          disabled={inlineAuthBusy}
                        >
                          {inlineAuthBusy ? 'Verifying...' : 'Verify Email'}
                        </button>
                        <button
                          type="button"
                          className="btn-link-underline"
                          disabled={inlineAuthBusy}
                          onClick={handleInlineResendOtp}
                        >
                          Resend OTP
                        </button>
                      </div>
                      {inlineAuthError && <p className="form-error-msg">{inlineAuthError}</p>}
                    </form>
                  ) : (
                    <form className="checkout-inline-auth-form" onSubmit={handleInlineRegisterSubmit} noValidate>
                      <div className="address-form-grid">
                        <div className="address-field">
                          <label htmlFor="chk-reg-name">Full Name *</label>
                          <input
                            id="chk-reg-name"
                            type="text"
                            autoComplete="name"
                            placeholder="First and last name"
                            value={regForm.name}
                            aria-invalid={Boolean(regFieldErrors.name)}
                            onChange={(e) => {
                              const val = e.target.value;
                              setRegForm({ ...regForm, name: val });
                              if (regFieldErrors.name) validateRegField('name', val);
                            }}
                            onBlur={(e) => validateRegField('name', e.target.value)}
                          />
                          {regFieldErrors.name && (
                            <p className="form-error-msg" role="alert">
                              {regFieldErrors.name}
                            </p>
                          )}
                        </div>
                        <div className="address-field">
                          <label htmlFor="chk-reg-phone">Mobile Number *</label>
                          <input
                            id="chk-reg-phone"
                            type="tel"
                            inputMode="numeric"
                            autoComplete="tel"
                            maxLength={15}
                            placeholder="10-digit mobile number"
                            value={regForm.phone}
                            aria-invalid={Boolean(regFieldErrors.phone)}
                            onChange={(e) => {
                              const val = e.target.value;
                              setRegForm({ ...regForm, phone: val });
                              if (regFieldErrors.phone) validateRegField('phone', val);
                            }}
                            onBlur={(e) => validateRegField('phone', e.target.value)}
                          />
                          {regFieldErrors.phone && (
                            <p className="form-error-msg" role="alert">
                              {regFieldErrors.phone}
                            </p>
                          )}
                        </div>
                        <div className="address-field full-span">
                          <label htmlFor="chk-reg-email">Email Address *</label>
                          <input
                            id="chk-reg-email"
                            type="email"
                            autoComplete="email"
                            placeholder="you@example.com"
                            value={regForm.email}
                            aria-invalid={Boolean(regFieldErrors.email)}
                            onChange={(e) => {
                              const val = e.target.value;
                              setRegForm({ ...regForm, email: val });
                              if (regFieldErrors.email) validateRegField('email', val);
                            }}
                            onBlur={(e) => validateRegField('email', e.target.value)}
                          />
                          {regFieldErrors.email && (
                            <p className="form-error-msg" role="alert">
                              {regFieldErrors.email}
                            </p>
                          )}
                        </div>
                        <div className="address-field">
                          <label htmlFor="chk-reg-pass">Password *</label>
                          <div className="auth-password-wrap">
                            <input
                              id="chk-reg-pass"
                              type={showRegPass ? 'text' : 'password'}
                              autoComplete="new-password"
                              placeholder="Minimum 6 characters"
                              value={regForm.password}
                              onChange={(e) =>
                                setRegForm({ ...regForm, password: e.target.value })
                              }
                            />
                            <button
                              type="button"
                              className="auth-password-toggle"
                              onClick={() => setShowRegPass((v) => !v)}
                            >
                              {showRegPass ? 'Hide' : 'Show'}
                            </button>
                          </div>
                        </div>
                        <div className="address-field">
                          <label htmlFor="chk-reg-cpass">Confirm Password *</label>
                          <div className="auth-password-wrap">
                            <input
                              id="chk-reg-cpass"
                              type={showRegConfirmPass ? 'text' : 'password'}
                              autoComplete="new-password"
                              placeholder="Re-enter password"
                              value={regForm.confirmPassword}
                              onChange={(e) =>
                                setRegForm({ ...regForm, confirmPassword: e.target.value })
                              }
                            />
                            <button
                              type="button"
                              className="auth-password-toggle"
                              onClick={() => setShowRegConfirmPass((v) => !v)}
                            >
                              {showRegConfirmPass ? 'Hide' : 'Show'}
                            </button>
                          </div>
                          {regForm.confirmPassword && regForm.password === regForm.confirmPassword && (
                            <span className="auth-password-status is-valid">✓ Passwords match</span>
                          )}
                          {regForm.confirmPassword && regForm.password !== regForm.confirmPassword && (
                            <span className="auth-password-status is-invalid">
                              Passwords do not match
                            </span>
                          )}
                        </div>
                      </div>
                      {inlineAuthError && <p className="form-error-msg">{inlineAuthError}</p>}
                      <button
                        type="submit"
                        className="btn-primary-espresso"
                        disabled={inlineAuthBusy}
                      >
                        {inlineAuthBusy
                          ? 'Creating Account...'
                          : 'Create Account & Continue'}
                      </button>
                    </form>
                  )}
                </div>
              ) : (
                <>
                  {/* Account Strip inside Step 1 */}
                  <div className="checkout-account-strip">
                    <div className="checkout-account-info">
                      <span className="checkout-account-kicker">CUSTOMER ACCOUNT</span>
                      <div className="checkout-account-identity">
                        <strong>{currentUser.name}</strong>
                        <span>{currentUser.email}</span>
                      </div>
                      {passSuccess && (
                        <span className="auth-password-status is-valid">{passSuccess}</span>
                      )}
                    </div>
                    <div className="checkout-account-actions">
                      <button
                        type="button"
                        className="checkout-link-action"
                        onClick={() => {
                          setShowChangePassword((v) => !v);
                          setPassError('');
                          setPassSuccess('');
                        }}
                      >
                        {showChangePassword ? 'Close Password' : 'Set / Change Password'}
                      </button>
                      <button
                        type="button"
                        className="checkout-link-action"
                        onClick={() => {
                          setShowInlineRegister(true);
                          setInlineAuthTab('register');
                          setInlineAuthError('');
                        }}
                      >
                        Register / Switch Account
                      </button>
                    </div>
                  </div>

                  {showChangePassword && (
                    <form className="address-form-panel checkout-password-panel" onSubmit={handleUpdatePasswordSubmit}>
                      <p className="address-form-caption">ACCOUNT SECURITY &mdash; UPDATE PASSWORD</p>
                      <div className="address-form-grid">
                        <div className="address-field">
                          <label htmlFor="chk-upd-pass">New Password *</label>
                          <div className="auth-password-wrap">
                            <input
                              id="chk-upd-pass"
                              type={showNewPass ? 'text' : 'password'}
                              placeholder="Minimum 6 characters"
                              value={passForm.password}
                              onChange={(e) =>
                                setPassForm({ ...passForm, password: e.target.value })
                              }
                            />
                            <button
                              type="button"
                              className="auth-password-toggle"
                              onClick={() => setShowNewPass((v) => !v)}
                            >
                              {showNewPass ? 'Hide' : 'Show'}
                            </button>
                          </div>
                        </div>
                        <div className="address-field">
                          <label htmlFor="chk-upd-cpass">Confirm Password *</label>
                          <div className="auth-password-wrap">
                            <input
                              id="chk-upd-cpass"
                              type={showConfirmNewPass ? 'text' : 'password'}
                              placeholder="Re-enter new password"
                              value={passForm.confirmPassword}
                              onChange={(e) =>
                                setPassForm({ ...passForm, confirmPassword: e.target.value })
                              }
                            />
                            <button
                              type="button"
                              className="auth-password-toggle"
                              onClick={() => setShowConfirmNewPass((v) => !v)}
                            >
                              {showConfirmNewPass ? 'Hide' : 'Show'}
                            </button>
                          </div>
                          {passForm.confirmPassword && passForm.password === passForm.confirmPassword && (
                            <span className="auth-password-status is-valid">✓ Passwords match</span>
                          )}
                          {passForm.confirmPassword && passForm.password !== passForm.confirmPassword && (
                            <span className="auth-password-status is-invalid">
                              Passwords do not match
                            </span>
                          )}
                        </div>
                      </div>
                      {passError && <p className="form-error-msg">{passError}</p>}
                      <div className="address-form-actions">
                        <button type="submit" className="btn-primary-espresso" disabled={savingPass}>
                          {savingPass ? 'Updating...' : 'Save Password'}
                        </button>
                        <button
                          type="button"
                          className="btn-link-underline"
                          onClick={() => {
                            setShowChangePassword(false);
                            setPassError('');
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                  {addresses.length > 0 && (
                    <div className="address-cards-stack">
                      {addresses.map((addr) => {
                        const isSelected = activeAddress?.id === addr.id;
                        return (
                          <label
                            key={addr.id}
                            className={`address-radio-card ${isSelected ? 'is-selected' : ''}`}
                          >
                            <input
                              type="radio"
                              name="shipping-address"
                              checked={isSelected}
                              onChange={() => {
                                setSelectedAddressId(addr.id);
                                setFormError('');
                              }}
                            />
                            <div className="address-radio-body">
                              <div className="address-card-top">
                                <div className="address-card-identity">
                                  <strong>{addr.name || currentUser.name}</strong>
                                  {addr.addressType && (
                                    <span className="address-type-badge">{addr.addressType}</span>
                                  )}
                                  {addr.phone && (
                                    <span className="address-phone-text">{addr.phone}</span>
                                  )}
                                </div>
                                <div className="address-card-actions">
                                  <button
                                    type="button"
                                    className="address-edit-btn"
                                    title="Edit address"
                                    aria-label={`Edit address for ${addr.name || currentUser.name}`}
                                    onClick={(e) => openEditAddressForm(addr, e)}
                                  >
                                    <EditIcon size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    className="address-delete-btn"
                                    title="Remove address"
                                    aria-label={`Remove address for ${addr.name || currentUser.name}`}
                                    onClick={(e) => handleRemoveAddress(addr.id, e)}
                                  >
                                    <TrashIcon size={14} />
                                  </button>
                                </div>
                              </div>
                              <span className="address-line-detail">
                                {[addr.line1, addr.line2].filter(Boolean).join(', ')}
                              </span>
                              <span className="address-line-detail">
                                {[addr.city, addr.state].filter(Boolean).join(', ')}
                                {addr.pincode ? (
                                  <>
                                    {' '}
                                    &ndash; <strong>{addr.pincode}</strong>
                                  </>
                                ) : null}
                                {addr.country ? `, ${addr.country}` : ''}
                              </span>
                              {addr.latitude != null && addr.longitude != null && (
                                <span className="address-gps-pill">
                                  GPS Pin: {Number(addr.latitude).toFixed(4)},{' '}
                                  {Number(addr.longitude).toFixed(4)}
                                </span>
                              )}
                              {isSelected && (
                                <span className="address-delivering-tag">Delivering Here</span>
                              )}
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {(addingAddress || addresses.length === 0) && (
                    <form className="address-form-panel" onSubmit={handleSaveNewAddress} noValidate>
                      <div className="address-form-header-row">
                        <p className="address-form-caption">
                          {editingAddressId ? 'EDIT SHIPPING ADDRESS' : 'ADD A NEW DELIVERY ADDRESS'}
                        </p>
                        <button
                          type="button"
                          className="checkout-link-action"
                          onClick={() => setShowMapPicker((v) => !v)}
                        >
                          {showMapPicker ? 'Hide Map Picker' : 'Show Live Map & GPS'}
                        </button>
                      </div>

                      {showMapPicker && (
                        <Suspense fallback={<p>Loading map...</p>}>
                          <LocationMapPicker
                            latitude={newAddr.latitude}
                            longitude={newAddr.longitude}
                            formattedLocation={newAddr.formattedLocation}
                            onLocationResolved={handleMapLocationResolved}
                          />
                        </Suspense>
                      )}

                      <div className="address-form-grid">
                        <div className="address-field">
                          <label htmlFor="ship-name">Full Name (First and Last name) *</label>
                          <input
                            id="ship-name"
                            type="text"
                            placeholder="Recipient full name"
                            value={newAddr.name}
                            onChange={(e) => setNewAddr({ ...newAddr, name: e.target.value })}
                          />
                        </div>
                        <div className="address-field">
                          <label htmlFor="ship-phone">Mobile Number *</label>
                          <input
                            id="ship-phone"
                            type="tel"
                            inputMode="numeric"
                            autoComplete="tel"
                            maxLength={15}
                            placeholder="10-digit mobile number"
                            value={newAddr.phone}
                            aria-invalid={Boolean(shipPhoneError)}
                            onChange={(e) => {
                              const val = e.target.value;
                              setNewAddr({ ...newAddr, phone: val });
                              if (shipPhoneError) {
                                setShipPhoneError(validateIndianMobile(val, { required: true }));
                              }
                            }}
                            onBlur={(e) =>
                              setShipPhoneError(validateIndianMobile(e.target.value, { required: true }))
                            }
                          />
                          {shipPhoneError && (
                            <p className="form-error-msg" role="alert">
                              {shipPhoneError}
                            </p>
                          )}
                        </div>
                        <div className="address-field">
                          <label htmlFor="ship-country">Country *</label>
                          <select
                            id="ship-country"
                            value={newAddr.countryId}
                            onChange={handleShippingCountryChange}
                          >
                            <option value="">Select country</option>
                            {countries.map((c) => (
                              <option key={c.country_id} value={String(c.country_id)}>
                                {c.country_name}
                                {c.phone_code ? ` (${c.phone_code})` : ''}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="address-field">
                          <label htmlFor="ship-state">State *</label>
                          {shippingStates.length > 0 && !shippingStateManual ? (
                            <select
                              id="ship-state"
                              value={newAddr.stateId}
                              onChange={handleShippingStateSelect}
                            >
                              <option value="">Select state</option>
                              {shippingStates.map((s) => (
                                <option key={s.state_id} value={String(s.state_id)}>
                                  {s.state_name}
                                </option>
                              ))}
                              <option value="__custom__">Other state (enter manually)</option>
                            </select>
                          ) : (
                            <div className="address-custom-state-wrap">
                              <input
                                id="ship-state"
                                type="text"
                                placeholder="Enter state"
                                value={newAddr.state}
                                onChange={(e) =>
                                  setNewAddr({ ...newAddr, state: e.target.value, stateId: '' })
                                }
                              />
                              {shippingStates.length > 0 && (
                                <button
                                  type="button"
                                  className="address-inline-reset"
                                  onClick={() => setShippingStateManual(false)}
                                >
                                  List
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="address-field">
                          <label htmlFor="ship-city">City / District / Town *</label>
                          <input
                            id="ship-city"
                            type="text"
                            list="shipping-city-options"
                            placeholder="Select or type city"
                            value={newAddr.city}
                            onChange={(e) => handleShippingCityChange(e.target.value)}
                          />
                          <datalist id="shipping-city-options">
                            {shippingCities.map((ci) => (
                              <option key={ci.city_id} value={ci.city_name} />
                            ))}
                          </datalist>
                        </div>
                        <div className="address-field">
                          <label htmlFor="ship-pincode">Pincode (6 digits) *</label>
                          <input
                            id="ship-pincode"
                            type="text"
                            maxLength={6}
                            placeholder="6-digit postal code"
                            value={newAddr.pincode}
                            onChange={(e) =>
                              setNewAddr({ ...newAddr, pincode: e.target.value.replace(/\D/g, '') })
                            }
                          />
                          {newAddr.pincode.length === 6 && (
                            <span className="auth-password-status is-valid">✓ Valid 6-digit PIN</span>
                          )}
                          {newAddr.pincode.length > 0 && newAddr.pincode.length < 6 && (
                            <span className="auth-password-status is-invalid">
                              Enter 6-digit PIN code
                            </span>
                          )}
                        </div>
                        <div className="address-field full-span">
                          <label htmlFor="ship-line1">Address (House No., Building, Street, Area) *</label>
                          <input
                            id="ship-line1"
                            type="text"
                            placeholder="House no., building name, street"
                            value={newAddr.line1}
                            onChange={(e) => setNewAddr({ ...newAddr, line1: e.target.value })}
                          />
                        </div>
                        <div className="address-field full-span">
                          <label htmlFor="ship-line2">Locality / Landmark (Optional)</label>
                          <input
                            id="ship-line2"
                            type="text"
                            placeholder="Apartment, area, or nearby landmark"
                            value={newAddr.line2}
                            onChange={(e) => setNewAddr({ ...newAddr, line2: e.target.value })}
                          />
                        </div>
                      </div>

                      {addressTypes.length > 0 && (
                        <div className="address-type-row">
                          <span>Address Type</span>
                          <div className="address-type-pills">
                            {addressTypes.map((opt) => (
                              <label
                                key={opt.code}
                                className={`address-type-pill ${
                                  newAddr.addressType === opt.code ? 'is-selected' : ''
                                }`}
                              >
                                <input
                                  type="radio"
                                  name="address-type"
                                  checked={newAddr.addressType === opt.code}
                                  onChange={() =>
                                    setNewAddr({ ...newAddr, addressType: opt.code })
                                  }
                                />
                                <span>{opt.label}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      )}

                      <label className="checkout-checkbox-row">
                        <input
                          type="checkbox"
                          checked={newAddr.isDefault}
                          onChange={(e) => setNewAddr({ ...newAddr, isDefault: e.target.checked })}
                        />
                        <span>Make this my default shipping address</span>
                      </label>

                      {formError && <p className="form-error-msg">{formError}</p>}

                      <div className="address-form-actions">
                        <button
                          type="submit"
                          className="btn-primary-espresso"
                          disabled={savingAddress}
                        >
                          {savingAddress
                            ? editingAddressId
                              ? 'Updating...'
                              : 'Saving...'
                            : editingAddressId
                            ? 'Update and Deliver Here'
                            : 'Save and Deliver Here'}
                        </button>
                        {addresses.length > 0 && (
                          <button
                            type="button"
                            className="btn-link-underline"
                            onClick={() => {
                              setAddingAddress(false);
                              setEditingAddressId(null);
                              setFormError('');
                            }}
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </form>
                  )}
                </>
              )}
            </section>

            {/* Step 2: Billing Address */}
            <section className="checkout-step-box" ref={billingSectionRef}>
              <div className="checkout-step-head">
                <div className="checkout-step-title">
                  <span className="step-num">2</span>
                  <h2>Billing Address</h2>
                </div>
              </div>

              <label className="checkout-checkbox-row billing-same-toggle">
                <input
                  type="checkbox"
                  checked={billingSameAsShipping}
                  onChange={(e) => {
                    setBillingSameAsShipping(e.target.checked);
                    setBillingError('');
                  }}
                />
                <span>Billing address is the same as shipping address.</span>
              </label>

              {billingSameAsShipping ? (
                activeAddress ? (
                  <div className="billing-mirror-preview">
                    <strong>{activeAddress.name || currentUser?.name}</strong>
                    {activeAddress.phone ? ` • ${activeAddress.phone}` : ''}
                    <p>
                      {[activeAddress.line1, activeAddress.line2].filter(Boolean).join(', ')},{' '}
                      {[activeAddress.city, activeAddress.state].filter(Boolean).join(', ')}
                      {activeAddress.pincode ? ` – ${activeAddress.pincode}` : ''}
                      {activeAddress.country ? `, ${activeAddress.country}` : ''}
                    </p>
                  </div>
                ) : (
                  <p className="billing-empty-hint">
                    Add a shipping address above to auto-fill your billing details.
                  </p>
                )
              ) : (
                <div className="address-form-panel billing-form-panel">
                  <p className="address-form-caption">ENTER DIFFERENT BILLING ADDRESS</p>
                  <div className="address-form-grid">
                    <div className="address-field">
                      <label htmlFor="bill-name">Billing Full Name / Company *</label>
                      <input
                        id="bill-name"
                        type="text"
                        placeholder="Recipient or company name"
                        value={billingAddr.name}
                        onChange={(e) => setBillingAddr({ ...billingAddr, name: e.target.value })}
                      />
                    </div>
                    <div className="address-field">
                      <label htmlFor="bill-phone">Mobile Number *</label>
                      <input
                        id="bill-phone"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel"
                        maxLength={15}
                        placeholder="10-digit mobile number"
                        value={billingAddr.phone}
                        aria-invalid={Boolean(billPhoneError)}
                        onChange={(e) => {
                          const val = e.target.value;
                          setBillingAddr({ ...billingAddr, phone: val });
                          if (billPhoneError) {
                            setBillPhoneError(validateIndianMobile(val, { required: true }));
                          }
                        }}
                        onBlur={(e) =>
                          setBillPhoneError(validateIndianMobile(e.target.value, { required: true }))
                        }
                      />
                      {billPhoneError && (
                        <p className="form-error-msg" role="alert">
                          {billPhoneError}
                        </p>
                      )}
                    </div>
                    <div className="address-field">
                      <label htmlFor="bill-country">Country *</label>
                      <select
                        id="bill-country"
                        value={billingAddr.countryId}
                        onChange={handleBillingCountryChange}
                      >
                        <option value="">Select country</option>
                        {countries.map((c) => (
                          <option key={c.country_id} value={String(c.country_id)}>
                            {c.country_name}
                            {c.phone_code ? ` (${c.phone_code})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="address-field">
                      <label htmlFor="bill-state">State *</label>
                      {billingStates.length > 0 && !billingStateManual ? (
                        <select
                          id="bill-state"
                          value={billingAddr.stateId}
                          onChange={handleBillingStateSelect}
                        >
                          <option value="">Select state</option>
                          {billingStates.map((s) => (
                            <option key={s.state_id} value={String(s.state_id)}>
                              {s.state_name}
                            </option>
                          ))}
                          <option value="__custom__">Other state (enter manually)</option>
                        </select>
                      ) : (
                        <div className="address-custom-state-wrap">
                          <input
                            id="bill-state"
                            type="text"
                            placeholder="Enter state"
                            value={billingAddr.state}
                            onChange={(e) =>
                              setBillingAddr({ ...billingAddr, state: e.target.value, stateId: '' })
                            }
                          />
                          {billingStates.length > 0 && (
                            <button
                              type="button"
                              className="address-inline-reset"
                              onClick={() => setBillingStateManual(false)}
                            >
                              List
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="address-field">
                      <label htmlFor="bill-city">City / District / Town *</label>
                      <input
                        id="bill-city"
                        type="text"
                        list="billing-city-options"
                        placeholder="Select or type city"
                        value={billingAddr.city}
                        onChange={(e) => handleBillingCityChange(e.target.value)}
                      />
                      <datalist id="billing-city-options">
                        {billingCities.map((ci) => (
                          <option key={ci.city_id} value={ci.city_name} />
                        ))}
                      </datalist>
                    </div>
                    <div className="address-field">
                      <label htmlFor="bill-pincode">Pincode (6 digits) *</label>
                      <input
                        id="bill-pincode"
                        type="text"
                        maxLength={6}
                        placeholder="6-digit postal code"
                        value={billingAddr.pincode}
                        onChange={(e) =>
                          setBillingAddr({
                            ...billingAddr,
                            pincode: e.target.value.replace(/\D/g, ''),
                          })
                        }
                      />
                    </div>
                    <div className="address-field full-span">
                      <label htmlFor="bill-line1">
                        Billing Street Address (House No., Building, Street) *
                      </label>
                      <input
                        id="bill-line1"
                        type="text"
                        placeholder="House no., building name, street"
                        value={billingAddr.line1}
                        onChange={(e) => setBillingAddr({ ...billingAddr, line1: e.target.value })}
                      />
                    </div>
                    <div className="address-field full-span">
                      <label htmlFor="bill-line2">Locality / Landmark (Optional)</label>
                      <input
                        id="bill-line2"
                        type="text"
                        placeholder="Apartment, area, or nearby landmark"
                        value={billingAddr.line2}
                        onChange={(e) => setBillingAddr({ ...billingAddr, line2: e.target.value })}
                      />
                    </div>
                  </div>
                  {billingError && <p className="form-error-msg">{billingError}</p>}
                </div>
              )}
            </section>

            {/* Step 3: Payment Method */}
            <section className="checkout-step-box">
              <div className="checkout-step-head">
                <div className="checkout-step-title">
                  <span className="step-num">3</span>
                  <h2>Payment Method</h2>
                </div>
              </div>

              {paymentMethods.length === 0 ? (
                <p className="billing-empty-hint">Loading active payment options...</p>
              ) : (
                <div className="payment-methods-list">
                  {paymentMethods.map((method) => {
                    const value = method.label || method.code;
                    const isUpiOption = /upi/i.test(value);
                    const isCardOption = /card/i.test(value);
                    const isSelected = paymentMethod === value;
                    return (
                      <div key={method.id || value} className="payment-radio-block">
                        <label className="payment-radio-row">
                          <input
                            type="radio"
                            name="payment-method"
                            checked={isSelected}
                            onChange={() => setPaymentMethod(value)}
                          />
                          <div className="payment-method-meta">
                            <span>{method.label}</span>
                            {method.description && <small>{method.description}</small>}
                          </div>
                        </label>

                        {isSelected && currentUser && isUpiOption && (
                          <div className="checkout-saved-pay-box">
                            {savedUpis.length > 0 && (
                              <div className="checkout-saved-pay-pills">
                                {savedUpis.map((u) => (
                                  <button
                                    key={u.id}
                                    type="button"
                                    className={`checkout-saved-pay-pill ${
                                      selectedSavedUpiId === u.id ? 'is-selected' : ''
                                    }`}
                                    onClick={() => setSelectedSavedUpiId(u.id)}
                                  >
                                    <strong>{u.provider}</strong>
                                    <span>{u.upiId}</span>
                                  </button>
                                ))}
                              </div>
                            )}
                            <div className="checkout-quick-upi-row">
                              <input
                                type="text"
                                placeholder="Add & save UPI ID (e.g. name@oksbi)"
                                value={quickUpiInput}
                                onChange={(e) => {
                                  setQuickUpiInput(e.target.value);
                                  setQuickUpiMsg('');
                                }}
                              />
                              <button
                                type="button"
                                className="btn-outline-espresso"
                                disabled={savingQuickUpi}
                                onClick={async () => {
                                  const uid = currentUser?.user_id || currentUser?.id;
                                  setSavingQuickUpi(true);
                                  setQuickUpiMsg('');
                                  try {
                                    const updated = await storeService.addSavedUpiBackend(uid, {
                                      upiId: quickUpiInput,
                                    });
                                    setSavedUpis(updated);
                                    if (updated[0]?.id) setSelectedSavedUpiId(updated[0].id);
                                    setQuickUpiInput('');
                                    setQuickUpiMsg('Saved to your account.');
                                  } catch (err) {
                                    setQuickUpiMsg(err?.message || 'Invalid UPI ID.');
                                  } finally {
                                    setSavingQuickUpi(false);
                                  }
                                }}
                              >
                                {savingQuickUpi ? 'Saving...' : 'Save UPI'}
                              </button>
                            </div>
                            {quickUpiMsg && <small className="checkout-quick-pay-msg">{quickUpiMsg}</small>}
                          </div>
                        )}

                        {isSelected && currentUser && isCardOption && savedCards.length > 0 && (
                          <div className="checkout-saved-pay-box">
                            <div className="checkout-saved-pay-pills">
                              {savedCards.map((c) => (
                                <button
                                  key={c.id}
                                  type="button"
                                  className={`checkout-saved-pay-pill ${
                                    selectedSavedCardId === c.id ? 'is-selected' : ''
                                  }`}
                                  onClick={() => setSelectedSavedCardId(c.id)}
                                >
                                  <strong>
                                    {c.bankName} ({c.network})
                                  </strong>
                                  <span>
                                    {c.maskedNumber} &bull; Exp {c.expiry}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <label className="billing-same-toggle checkout-terms-check">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => {
                  setAcceptedTerms(e.target.checked);
                  if (e.target.checked) setTermsError('');
                }}
              />
              <span>
                I agree to the{' '}
                <a
                  href="/terms"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate?.('/terms');
                  }}
                >
                  Terms &amp; Conditions
                </a>{' '}
                and{' '}
                <a
                  href="/privacy-policy"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate?.('/privacy-policy');
                  }}
                >
                  Privacy Policy
                </a>
                .
              </span>
            </label>
            {termsError && (
              <p className="form-error-msg" role="alert">
                {termsError}
              </p>
            )}

            {submitError && submitError !== termsError && (
              <p className="form-error-msg" role="alert">
                {submitError}
              </p>
            )}

            <button
              type="button"
              className="btn-primary-espresso checkout-place-btn"
              onClick={handleOrderSubmit}
              disabled={isSubmitting || bootstrapLoading}
            >
              <span>
                {!currentUser
                  ? 'Sign In & Place Order'
                  : isSubmitting
                  ? submitStatusLabel || 'Processing...'
                  : `Pay ${currency}${Math.max(0, toPriceNumber(total) - Number(appliedCoupon?.discountAmount || 0)).toLocaleString('en-IN')} via Razorpay`}
              </span>
              <ArrowRightIcon size={15} />
            </button>

            {checkoutConfig?.securePaymentNote && (
              <p className="checkout-secure-note">
                <LockIcon size={14} />
                <span>{checkoutConfig.securePaymentNote}</span>
              </p>
            )}
          </div>

          {/* Right Column */}
          <aside className="checkout-summary-box">
            <h2>Order Summary</h2>
            <div className="checkout-items-list">
              {items.map((item) => (
                <div key={item.cartKey || item.id} className="checkout-summary-item">
                  <img src={item.image} alt={item.title} />
                  <div>
                    <strong>{item.title}</strong>
                    <span>
                      Qty {item.qty} &bull; {currency}
                      {(toPriceNumber(item.price) * toQuantityNumber(item.qty, 0)).toLocaleString(
                        'en-IN'
                      )}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="checkout-totals">
              <div className="summary-row">
                <span>Subtotal</span>
                <span>
                  {currency}
                  {toPriceNumber(subtotal).toLocaleString('en-IN')}
                </span>
              </div>
              <div className="summary-row">
                <span>Shipping</span>
                <span>
                  {shipping === 0
                    ? 'Free'
                    : `${currency}${toPriceNumber(shipping).toLocaleString('en-IN')}`}
                </span>
              </div>
              {freeThreshold > 0 && freeRemaining > 0 && (
                <p className="checkout-free-shipping-note">
                  Add {currency}
                  {toPriceNumber(freeRemaining).toLocaleString('en-IN')} more for complimentary
                  delivery (orders over {currency}
                  {toPriceNumber(freeThreshold).toLocaleString('en-IN')}).
                </p>
              )}
              {appliedCoupon ? (
                <div className="coupon-applied-pill">
                  <span>
                    Coupon <strong>{appliedCoupon.code}</strong> (&minus;{currency}
                    {Number(appliedCoupon.discountAmount || 0).toLocaleString('en-IN')})
                  </span>
                  <button
                    type="button"
                    className="btn-link-underline"
                    onClick={() => {
                      setCouponError('');
                      onRemoveCoupon?.();
                    }}
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form
                  className="coupon-inline-form"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!onApplyCoupon) return;
                    setCouponError('');
                    setCouponBusy(true);
                    try {
                      const res = await onApplyCoupon(couponInput);
                      if (!res?.valid) {
                        setCouponError(res?.message || 'Invalid coupon code.');
                      } else {
                        setCouponInput('');
                      }
                    } finally {
                      setCouponBusy(false);
                    }
                  }}
                >
                  <input
                    type="text"
                    placeholder="Coupon code (e.g. WELCOME10)"
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value.toUpperCase());
                      if (couponError) setCouponError('');
                    }}
                    aria-label="Coupon code"
                  />
                  <button type="submit" disabled={couponBusy}>
                    {couponBusy ? '...' : 'Apply'}
                  </button>
                </form>
              )}
              {couponError && <p className="form-error-msg">{couponError}</p>}
              {Number(appliedCoupon?.discountAmount || 0) > 0 && (
                <div className="summary-row coupon-discount-row">
                  <span>Coupon ({appliedCoupon.code})</span>
                  <span>
                    &minus;{currency}
                    {Number(appliedCoupon.discountAmount || 0).toLocaleString('en-IN')}
                  </span>
                </div>
              )}
              <div className="summary-row summary-total-row">
                <span>Total</span>
                <strong>
                  {currency}
                  {Math.max(
                    0,
                    toPriceNumber(total) - Number(appliedCoupon?.discountAmount || 0)
                  ).toLocaleString('en-IN')}
                </strong>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export function WishlistPage({
  products,
  onToggleWishlist,
  onMoveToBag,
  onOpenProduct,
  onContinueShopping,
}) {
  return (
    <div className="page-view wishlist-page-shell">
      <div className="container">
        <div className="wishlist-page-header">
          <div>
            <h1 className="page-heading-serif">My Wishlist</h1>
            <p className="wishlist-count-sub">
              You have {products.length} {products.length === 1 ? 'item' : 'items'} in your wishlist.
            </p>
          </div>
          <button type="button" className="view-all-link" onClick={onContinueShopping}>
            <span>Continue Shopping</span>
            <ArrowRightIcon size={15} />
          </button>
        </div>

        {products.length === 0 ? (
          <div className="empty-collection-state">
            <p>Tap the heart icon on any saree or suit set to save it here.</p>
            <button type="button" className="btn-primary-espresso" onClick={onContinueShopping}>
              Explore Weaves
            </button>
          </div>
        ) : (
          <div className="product-grid">
            {products.map((product) => (
              <article key={product.id} className="product-card">
                <div className="product-media-box">
                  <button
                    type="button"
                    className="product-image-trigger"
                    onClick={() => onOpenProduct(product)}
                  >
                    <img
                      src={product.image}
                      alt={product.alt}
                      className="product-card-img"
                      loading="lazy"
                    />
                  </button>
                  <button
                    type="button"
                    className="wishlist-heart-btn is-wishlisted"
                    aria-label="Remove from wishlist"
                    onClick={() => onToggleWishlist(product.id)}
                  >
                    <HeartIcon size={18} filled />
                  </button>
                </div>

                <div className="product-meta">
                  {product.brandName && (
                    <span className="product-brand-kicker">{product.brandName}</span>
                  )}
                  <h3 className="product-title">
                    <button
                      type="button"
                      className="product-title-btn"
                      onClick={() => onOpenProduct(product)}
                    >
                      {product.title}
                    </button>
                  </h3>
                  <p className="product-price">{product.formattedPrice}</p>
                  <button
                    type="button"
                    className="wishlist-move-btn"
                    onClick={() => onMoveToBag(product)}
                  >
                    Move to Cart
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

