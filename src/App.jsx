import React, { useState, useMemo, useEffect, useCallback, lazy, Suspense } from 'react';
import AnnouncementBar from './components/AnnouncementBar';
import Header from './components/Header';
import HeroSection from './components/HeroSection';
import SandookEditorialSection from './components/SandookEditorialSection';
import OccasionSection from './components/OccasionSection';
import ProductSection from './components/ProductSection';
import { FeaturedCreationsSection } from './components/ShowcaseSections';
import { TestimonialsSection, WorldSubscribeSection } from './components/CommunitySections';
import ClientsPartnersSection from './components/ClientsPartnersSection';
import EventsPage from './components/EventsPage';
import GalleryPage from './components/GalleryPage';
import EventDetailPage from './components/EventDetailPage';
import HeritageBanner from './components/HeritageBanner';
import Footer from './components/Footer';
import { BagDrawer } from './components/Modals';
import {
  CollectionPage,
  ProductDetailPage,
  CartPage,
  CheckoutPage,
  WishlistPage,
} from './components/ShopPages';
import {
  AboutPage,
  BlogPage,
  CareAndLegalPage,
  NotFoundPage,
} from './components/EditorialPages';
const AuthPage = lazy(() => import('./components/AuthPage'));
const AdminPage = lazy(() => import('./components/admin/AdminPage'));
const AccountPage = lazy(() => import('./components/AccountPage'));
const OrderTrackingPage = lazy(() => import('./components/OrderTrackingPage'));
import {
  EMPTY_CART_SUMMARY,
  getProductRoute,
  isAdminUser,
  storeService,
  toProductSlug,
} from './services/storeService';
import { toQuantityNumber } from './utils/pricing';

function normalizeRoutePath(rawPath) {
  if (!rawPath || rawPath === '/') return '/';
  const withLeadingSlash = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  const trimmed = withLeadingSlash.length > 1 ? withLeadingSlash.replace(/\/+$/, '') : '/';
  if (trimmed.toLowerCase().startsWith('/product/')) {
    return `/product/${trimmed.slice('/product/'.length)}`;
  }
  if (trimmed.toLowerCase().startsWith('/track-order/')) {
    return `/track-order/${trimmed.slice('/track-order/'.length)}`;
  }
  return trimmed.toLowerCase();
}

function getCurrentRoute() {
  if (window.location.hash && window.location.hash.startsWith('#/')) {
    const cleanFromHash = normalizeRoutePath(window.location.hash.slice(1));
    window.history.replaceState(null, '', cleanFromHash);
    return cleanFromHash;
  }
  if (window.location.hash === '#') {
    window.history.replaceState(null, '', window.location.pathname || '/');
  }
  return normalizeRoutePath(window.location.pathname);
}

export default function App() {
  const [route, setRoute] = useState(getCurrentRoute);
  const [collectionConfig, setCollectionConfig] = useState({
    category: 'All',
    title: 'The Collection',
    subtitle: 'Grace in every weave',
  });
  const [searchQuery, setSearchQuery] = useState(() => {
    if (typeof window === 'undefined' || window.location.pathname !== '/collections') return '';
    return new URLSearchParams(window.location.search).get('q') || '';
  });
  const [appliedCoupon, setAppliedCoupon] = useState(() => {
    try {
      const saved = localStorage.getItem('weavenest_applied_coupon');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [cookieConsent, setCookieConsent] = useState(() => {
    try {
      return localStorage.getItem('weavenest_cookie_consent') || '';
    } catch {
      return '';
    }
  });
  const [currentUser, setCurrentUser] = useState(() => storeService.getUser());
  const [pendingWishlistId, setPendingWishlistId] = useState(null);
  const [postLoginRoute, setPostLoginRoute] = useState('/');
  const [authInitialMode, setAuthInitialMode] = useState('login');
  const [wishlistIds, setWishlistIds] = useState(() => storeService.getWishlist());
  const [bagItems, setBagItems] = useState([]);
  const [cartSummary, setCartSummary] = useState(EMPTY_CART_SUMMARY);
  const [addresses, setAddresses] = useState(() => storeService.getAddresses());
  const [orders, setOrders] = useState(() => storeService.getOrders());
  const [bagDrawerOpen, setBagDrawerOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [occasions, setOccasions] = useState([]);
  const [homeSlides, setHomeSlides] = useState([]);
  const [homeSlidesLoading, setHomeSlidesLoading] = useState(true);
  const [footerConfig, setFooterConfig] = useState(null);
  const [siteConfig, setSiteConfig] = useState(null);
  const [storefrontReady, setStorefrontReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    const safetyTimer = setTimeout(() => {
      if (mounted) setStorefrontReady(true);
    }, 2200);

    const productsTask = storeService
      .fetchProducts({ limit: 50, isActive: true, sort: 'featured' })
      .then((liveProducts) => {
        if (mounted) {
          setCatalogProducts(liveProducts);
          const featured = liveProducts.filter((p) => p.isFeatured);
          setFeaturedProducts(featured.length > 0 ? featured : liveProducts.slice(0, 8));
        }
      });

    const occasionsTask = storeService.fetchOccasions({ activeOnly: true }).then((liveOccasions) => {
      if (mounted) {
        setOccasions(liveOccasions);
      }
    });

    const footerTask = storeService.fetchFooterConfig().then((liveFooter) => {
      if (mounted) {
        setFooterConfig(liveFooter);
      }
    });

    const siteConfigTask = storeService.fetchSiteConfig().then((liveSiteConfig) => {
      if (mounted) {
        setSiteConfig(liveSiteConfig);
      }
    });

    const cartTask = storeService.fetchCart().then((snapshot) => {
      if (mounted) {
        setBagItems(snapshot.items);
        setCartSummary(snapshot.summary);
      }
    });

    const authTask = storeService.hasAuthToken()
      ? storeService.fetchCurrentUser().then((result) => {
          if (!mounted || !result) return;
          if (result.expired) {
            setCurrentUser(null);
            setWishlistIds([]);
            setOrders([]);
            return;
          }
          if (result.user) {
            setCurrentUser(result.user);
          }
        })
      : Promise.resolve();

    const slidesTask = storeService
      .fetchHomeSliders({ activeOnly: true })
      .then((liveSlides) => {
        if (mounted) {
          setHomeSlides(liveSlides);
        }
      })
      .finally(() => {
        if (mounted) {
          setHomeSlidesLoading(false);
        }
      });

    Promise.allSettled([
      productsTask,
      occasionsTask,
      footerTask,
      siteConfigTask,
      cartTask,
      authTask,
      slidesTask,
    ]).finally(() => {
      clearTimeout(safetyTimer);
      if (mounted) {
        setStorefrontReady(true);
      }
    });

    return () => {
      mounted = false;
      clearTimeout(safetyTimer);
    };
  }, []);

  // Normalize numeric /product/:id URLs to clean product name slugs
  useEffect(() => {
    if (!route.startsWith('/product/') || catalogProducts.length === 0) return;
    const rawSlug = route.replace('/product/', '');
    let decodedSlug = rawSlug;
    try {
      decodedSlug = decodeURIComponent(rawSlug);
    } catch {
      decodedSlug = rawSlug;
    }
    const slugLower = decodedSlug.toLowerCase();
    const matched = catalogProducts.find(
      (p) =>
        String(p.slug || '').toLowerCase() === slugLower ||
        toProductSlug(p.title).toLowerCase() === slugLower ||
        String(p.id) === decodedSlug
    );
    if (matched) {
      const targetRoute = getProductRoute(matched);
      if (targetRoute !== route) {
        window.history.replaceState(null, '', targetRoute);
        setRoute(targetRoute);
      }
    }
  }, [route, catalogProducts]);

  // User Wishlist Sync when signed in
  useEffect(() => {
    const userId = currentUser?.user_id || currentUser?.id;
    if (!userId) return;

    let mounted = true;
    storeService.fetchWishlist(userId).then((ids) => {
      if (mounted && Array.isArray(ids) && ids.length > 0) {
        setWishlistIds(ids);
      }
    });

    return () => {
      mounted = false;
    };
  }, [currentUser]);

  // Lazy-load addresses and orders only when visiting checkout or account
  useEffect(() => {
    const userId = currentUser?.user_id || currentUser?.id;
    if (!userId) return;
    const isAccountRoute = route === '/account' || route.startsWith('/account/');
    if (route !== '/checkout' && !isAccountRoute) return;

    let mounted = true;
    storeService.fetchAddresses(userId).then((addr) => {
      if (mounted && Array.isArray(addr)) {
        setAddresses(addr);
      }
    });

    if (isAccountRoute) {
      storeService.fetchOrders(userId).then((ord) => {
        if (mounted && Array.isArray(ord)) {
          setOrders(ord);
        }
      });
    }

    return () => {
      mounted = false;
    };
  }, [currentUser, route]);

  useEffect(() => {
    const onLocationChange = () => {
      const nextRoute = getCurrentRoute();
      setRoute(nextRoute);
      if (nextRoute === '/collections') {
        const q = new URLSearchParams(window.location.search).get('q') || '';
        setSearchQuery(q);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('popstate', onLocationChange);
    window.addEventListener('hashchange', onLocationChange);
    return () => {
      window.removeEventListener('popstate', onLocationChange);
      window.removeEventListener('hashchange', onLocationChange);
    };
  }, []);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const timer = setTimeout(() => setToastMessage(''), 2800);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    const ROUTE_SEO = {
      '/': {
        title: 'The Weavenest — Timeless Weaves • Festive Collection',
        description:
          'Explore handcrafted Banarasi sarees, Kanjeevaram silks, soft cotton weaves, Lucknowi Chikankari suits, and artisanal black pottery at The Weavenest.',
      },
      '/collections': {
        title: 'Collections — Handcrafted Sarees, Suits & Black Pottery | The Weavenest',
        description:
          'Browse curated Banarasi silk sarees, Kanjeevaram weaves, cotton drapes, suit sets, and Diwali black pottery gifts.',
      },
      '/our-story': {
        title: 'Our Story — Heritage Indian Weaves | The Weavenest',
        description:
          'Discover the story behind The Weavenest and our dedication to timeless Indian handloom craftsmanship.',
      },
      '/our-craft': {
        title: 'Our Craft & Looms — Pit-Loom Weaving & Chikankari | The Weavenest',
        description:
          'Learn how master artisans weave kadwa brocade and hand-embroidered Chikankari pieces for The Weavenest.',
      },
      '/blog': {
        title: 'The Weavenest Journal — Craft Stories & Draping Guides',
        description:
          'Read stories on Banarasi brocades, textile heritage, and care guides from The Weavenest.',
      },
      '/contact': {
        title: 'Contact Us — Customer Care | The Weavenest',
        description:
          'Reach The Weavenest customer care for styling help, custom drape queries, and order support.',
      },
      '/shipping': {
        title: 'Shipping & Delivery | The Weavenest',
        description: 'Shipping timelines and complimentary delivery details across India.',
      },
      '/returns': {
        title: 'Returns & Exchange | The Weavenest',
        description: '7-day return and exchange policy for The Weavenest orders.',
      },
      '/faqs': {
        title: 'Frequently Asked Questions | The Weavenest',
        description: 'Answers about weaves, care, shipping, and returns at The Weavenest.',
      },
      '/privacy-policy': {
        title: 'Privacy Policy | The Weavenest',
        description: 'How The Weavenest collects, uses, and protects your personal information.',
      },
      '/terms': {
        title: 'Terms & Conditions | The Weavenest',
        description: 'Terms and conditions for shopping at The Weavenest.',
      },
      '/cart': {
        title: 'Your Shopping Bag | The Weavenest',
        description: 'Review items in your shopping bag and apply festive coupons.',
      },
      '/checkout': {
        title: 'Secure Checkout | The Weavenest',
        description: 'Complete your order securely at The Weavenest.',
      },
      '/login': {
        title: 'Sign In or Create Account | The Weavenest',
        description: 'Sign in to manage saved addresses, wishlist, and order tracking.',
      },
    };

    let matchedProduct = null;
    if (route.startsWith('/product/')) {
      let rawSlug = route.slice('/product/'.length);
      try {
        rawSlug = decodeURIComponent(rawSlug);
      } catch {
        // Keep rawSlug
      }
      const slugLower = rawSlug.toLowerCase();
      matchedProduct = catalogProducts.find(
        (p) =>
          String(p.id) === rawSlug ||
          toProductSlug(p.title).toLowerCase() === slugLower ||
          String(p.sku || '').toLowerCase() === slugLower
      );
    }

    const seo = matchedProduct
      ? {
          title: `${matchedProduct.title} | The Weavenest`,
          description:
            matchedProduct.description ||
            matchedProduct.subtitle ||
            `${matchedProduct.title} handcrafted weave from The Weavenest.`,
          image: matchedProduct.image || 'https://weavenest.in/weavenest-logo.png',
        }
      : ROUTE_SEO[route] || {
          title: 'The Weavenest — Timeless Indian Weaves',
          description: 'Handcrafted Indian sarees, suits, and artisanal gifting.',
          image: 'https://weavenest.in/weavenest-logo.png',
        };

    document.title = seo.title;
    const canonicalUrl = `https://weavenest.in${route === '/' ? '/' : route}`;

    const setMeta = (attr, key, val) => {
      let el = document.head.querySelector(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', val);
    };

    setMeta('name', 'description', seo.description);
    setMeta('property', 'og:title', seo.title);
    setMeta('property', 'og:description', seo.description);
    setMeta('property', 'og:url', canonicalUrl);
    if (seo.image) {
      const absImg = seo.image.startsWith('http') ? seo.image : `https://weavenest.in${seo.image}`;
      setMeta('property', 'og:image', absImg);
      setMeta('name', 'twitter:image', absImg);
    }
    setMeta('name', 'twitter:title', seo.title);
    setMeta('name', 'twitter:description', seo.description);

    let canonicalEl = document.head.querySelector('link[rel="canonical"]');
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute('href', canonicalUrl);

    const existingLd = document.getElementById('product-jsonld');
    if (matchedProduct) {
      const script = existingLd || document.createElement('script');
      script.id = 'product-jsonld';
      script.type = 'application/ld+json';
      const absImg = matchedProduct.image?.startsWith('http')
        ? matchedProduct.image
        : `https://weavenest.in${matchedProduct.image || '/weavenest-logo.png'}`;
      script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: matchedProduct.title,
        image: [absImg],
        description: matchedProduct.description || seo.description,
        sku: matchedProduct.sku || String(matchedProduct.id),
        brand: { '@type': 'Brand', name: 'The Weavenest' },
        offers: {
          '@type': 'Offer',
          url: canonicalUrl,
          priceCurrency: 'INR',
          price: Number(matchedProduct.price || 0),
          availability:
            Number(matchedProduct.stockQuantity ?? 1) > 0
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
        },
      });
      if (!existingLd) document.head.appendChild(script);
    } else if (existingLd) {
      existingLd.remove();
    }
  }, [route, catalogProducts]);

  const navigate = useCallback((targetRoute) => {
    const clean = normalizeRoutePath(targetRoute);
    if (window.location.pathname !== clean || window.location.hash) {
      window.history.pushState(null, '', clean);
    }
    setRoute(clean);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const scrollToOccasions = useCallback(() => {
    const scrollTarget = () => {
      const el = document.getElementById('occasions');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
    if (route === '/') {
      scrollTarget();
      return;
    }
    if (window.location.pathname !== '/' || window.location.hash) {
      window.history.pushState(null, '', '/');
    }
    setRoute('/');
    setTimeout(() => {
      requestAnimationFrame(scrollTarget);
    }, 80);
  }, [route]);

  const navigateCollection = useCallback((config) => {
    const nextCfg = config || {
      category: 'All',
      title: 'The Collection',
      subtitle: 'Grace in every weave',
    };
    setSearchQuery('');
    setCollectionConfig(nextCfg);
    const params = new URLSearchParams();
    if (nextCfg.category && nextCfg.category !== 'All') params.set('category', nextCfg.category);
    if (nextCfg.occasion) params.set('occasion', nextCfg.occasion);
    if (nextCfg.fabric) params.set('fabric', nextCfg.fabric);
    const qs = params.toString();
    const targetUrl = qs ? `/collections?${qs}` : '/collections';
    if (`${window.location.pathname}${window.location.search}` !== targetUrl) {
      window.history.pushState(null, '', targetUrl);
    }
    setRoute('/collections');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const showToast = (msg) => setToastMessage(msg);

  const completeAuthSuccess = (user, welcomeMsg) => {
    setCurrentUser(user);
    storeService.fetchCart().then((snapshot) => {
      setBagItems(snapshot.items);
      setCartSummary(snapshot.summary);
    });
    if (pendingWishlistId) {
      const userId = user?.user_id || user?.id;
      if (userId) {
        storeService.toggleWishlistBackend(userId, pendingWishlistId);
      }
      setWishlistIds((prev) => {
        const next = prev.includes(pendingWishlistId) ? prev : [...prev, pendingWishlistId];
        storeService.saveWishlist(next);
        return next;
      });
      const target = postLoginRoute && postLoginRoute !== '/login' ? postLoginRoute : '/wishlist';
      setPendingWishlistId(null);
      setPostLoginRoute('/');
      showToast('Signed in & added to your wishlist.');
      navigate(target);
      return;
    }
    if (postLoginRoute && postLoginRoute !== '/' && postLoginRoute !== '/login') {
      const target = postLoginRoute;
      setPostLoginRoute('/');
      showToast(welcomeMsg);
      navigate(target);
      return;
    }
    showToast(welcomeMsg);
    navigate(isAdminUser(user) ? '/admin' : '/account');
  };

  const handleLogin = async ({ email, password }) => {
    const user = await storeService.loginUser({ email, password });
    completeAuthSuccess(user, `Welcome back, ${user.name}.`);
  };

  const handleRegister = async ({ name, email, password, confirmPassword, phone }) => {
    const user = await storeService.registerUser({
      name,
      email,
      password,
      confirmPassword,
      phone,
    });
    return user;
  };

  const handleSendVerification = async (email) => {
    const res = await storeService.sendVerificationCode(email);
    showToast(res.message || 'Verification code sent.');
    return res;
  };

  const handleVerifyEmail = async ({ email, code }) => {
    const res = await storeService.verifyEmailCode({ email, code });
    if (res?.user) {
      setCurrentUser(res.user);
    }
    showToast(res?.message || 'Email verified successfully.');
    return res;
  };

  const handleUpdateProfile = async ({ name, phone, password, confirmPassword }) => {
    const updated = await storeService.updateProfile({ name, phone, password, confirmPassword });
    setCurrentUser(updated);
    showToast(password ? 'Password updated securely.' : 'Profile updated.');
    return updated;
  };

  const handleCompleteInlineCheckoutAuth = async (user, msg) => {
    setCurrentUser(user);
    const snapshot = await storeService.fetchCart();
    applyCartSnapshot(snapshot);
    const userId = user?.user_id || user?.id;
    if (userId) {
      const addrList = await storeService.fetchAddresses(userId);
      setAddresses(addrList);
    }
    if (msg) showToast(msg);
  };

  const handleInlineCheckoutLogin = async ({ email, password }) => {
    const user = await storeService.loginUser({ email, password });
    await handleCompleteInlineCheckoutAuth(user, `Signed in as ${user.name}.`);
    return user;
  };

  const handleForgotPassword = async (email) => {
    const res = await storeService.requestPasswordReset(email);
    showToast(res.message || 'Password reset OTP sent.');
    return res;
  };

  const handleInlineResetPassword = async ({ email, code, password, confirmPassword }) => {
    const user = await storeService.resetPasswordWithOtp({
      email,
      code,
      password,
      confirmPassword,
    });
    await handleCompleteInlineCheckoutAuth(
      user,
      `Password reset! Signed in as ${user.name}.`
    );
    return user;
  };

  const handleAuthPageResetPassword = async ({ email, code, password, confirmPassword }) => {
    const user = await storeService.resetPasswordWithOtp({
      email,
      code,
      password,
      confirmPassword,
    });
    completeAuthSuccess(user, `Password reset! Welcome back, ${user.name}.`);
    return user;
  };

  const handleLogout = (redirectTo = '/') => {
    storeService.logoutUser();
    setCurrentUser(null);
    setWishlistIds([]);
    setAddresses([]);
    setOrders([]);
    storeService.fetchCart().then((snapshot) => {
      setBagItems(snapshot.items);
      setCartSummary(snapshot.summary);
    });
    showToast('You have been signed out.');
    navigate(typeof redirectTo === 'string' ? redirectTo : '/');
  };

  const handleToggleWishlist = (productId) => {
    if (!currentUser) {
      setPendingWishlistId(productId);
      setPostLoginRoute(route);
      showToast('Please sign in to add items to your wishlist.');
      navigate('/login');
      return;
    }

    const userId = currentUser?.user_id || currentUser?.id;
    if (userId) {
      storeService.toggleWishlistBackend(userId, productId);
    }

    setWishlistIds((prev) => {
      const exists = prev.includes(productId);
      const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      storeService.saveWishlist(next);
      showToast(exists ? 'Removed from wishlist.' : 'Added to your wishlist.');
      return next;
    });
  };

  const applyCartSnapshot = useCallback((snapshot) => {
    if (!snapshot) return;
    setBagItems(snapshot.items);
    setCartSummary(snapshot.summary);
  }, []);

  const handleAddToBag = async (product) => {
    const alreadyInBag = bagItems.some((item) => String(item.id) === String(product.id));
    if (alreadyInBag) {
      showToast(`${product.title} is already in your cart (1 piece available).`);
      return;
    }
    try {
      const snapshot = await storeService.addToCartBackend({
        productId: product.id,
        quantity: 1,
        mode: 'set',
      });
      applyCartSnapshot(snapshot);
      showToast(`${product.title} added to your cart.`);
    } catch (err) {
      showToast(err.message || 'Could not add item to cart.');
    }
  };

  const handleBuyNow = async (product) => {
    try {
      const snapshot = await storeService.addToCartBackend({
        productId: product.id,
        quantity: 1,
        mode: 'set',
      });
      applyCartSnapshot(snapshot);
      setBagDrawerOpen(false);
      navigate('/checkout');
    } catch (err) {
      showToast(err.message || 'Could not proceed to checkout.');
    }
  };

  const handleUpdateBagQty = async (cartKey, nextQty) => {
    const safeQty = toQuantityNumber(nextQty, 0);
    const targetItem = bagItems.find((item) => (item.cartKey || item.id) === cartKey);
    if (!targetItem?.cartItemId) return;

    try {
      const snapshot = await storeService.updateCartQtyBackend(targetItem.cartItemId, safeQty);
      applyCartSnapshot(snapshot);
    } catch (err) {
      showToast(err.message || 'Could not update cart quantity.');
    }
  };

  const handleRemoveBagItem = async (cartKey) => {
    const itemToRemove = bagItems.find((item) => (item.cartKey || item.id) === cartKey);
    if (!itemToRemove?.cartItemId) return;

    try {
      const snapshot = await storeService.removeCartItemBackend(itemToRemove.cartItemId);
      applyCartSnapshot(snapshot);
    } catch (err) {
      showToast(err.message || 'Could not remove item from cart.');
    }
  };

  const persistCoupon = useCallback((couponObj) => {
    setAppliedCoupon(couponObj);
    try {
      if (couponObj) {
        localStorage.setItem('weavenest_applied_coupon', JSON.stringify(couponObj));
      } else {
        localStorage.removeItem('weavenest_applied_coupon');
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleApplyCoupon = useCallback(
    async (code) => {
      const subtotal = cartSummary?.subtotal ?? calculateCartTotals(bagItems).subtotal;
      const res = await storeService.validateCoupon(code, bagItems, subtotal);
      if (res?.valid) {
        persistCoupon({
          code: res.code,
          discountAmount: Number(res.discountAmount || 0),
          description: res.description || '',
        });
        showToast(res.message || `Coupon ${res.code} applied!`);
      }
      return res;
    },
    [bagItems, cartSummary, persistCoupon]
  );

  const handleRemoveCoupon = useCallback(() => {
    persistCoupon(null);
    showToast('Coupon removed.');
  }, [persistCoupon]);

  useEffect(() => {
    if (!appliedCoupon?.code) return;
    if (bagItems.length === 0) {
      persistCoupon(null);
      return;
    }
    const subtotal = cartSummary?.subtotal ?? calculateCartTotals(bagItems).subtotal;
    storeService.validateCoupon(appliedCoupon.code, bagItems, subtotal).then((res) => {
      if (!res?.valid) {
        persistCoupon(null);
      } else if (Number(res.discountAmount || 0) !== Number(appliedCoupon.discountAmount || 0)) {
        persistCoupon({
          code: res.code,
          discountAmount: Number(res.discountAmount || 0),
          description: res.description || '',
        });
      }
    });
  }, [bagItems, cartSummary, appliedCoupon?.code, appliedCoupon?.discountAmount, persistCoupon]);

  const handleClearBag = async () => {
    try {
      const snapshot = await storeService.clearCartBackend();
      applyCartSnapshot(snapshot);
      persistCoupon(null);
      showToast('Your cart has been cleared.');
    } catch (err) {
      showToast(err.message || 'Could not clear cart.');
    }
  };

  const handleSaveAddresses = (updated) => {
    setAddresses(updated);
    storeService.saveAddresses(updated);
  };

  const handleCreateAddress = async (addrPayload) => {
    const userId = currentUser?.user_id || currentUser?.id;
    const { created, addresses: nextList } = await storeService.createAddressBackend(
      userId,
      addrPayload
    );
    setAddresses(nextList);
    showToast('Shipping address saved.');
    return created;
  };

  const handleUpdateAddress = async (addressId, addrPayload) => {
    const userId = currentUser?.user_id || currentUser?.id;
    const { updated, addresses: nextList } = await storeService.updateAddressBackend(
      addressId,
      userId,
      addrPayload
    );
    setAddresses(nextList);
    showToast('Shipping address updated.');
    return updated;
  };

  const handleDeleteAddress = async (addressId) => {
    try {
      const userId = currentUser?.user_id || currentUser?.id;
      const nextList = await storeService.deleteAddressBackend(addressId, userId);
      setAddresses(nextList);
      showToast('Address removed.');
    } catch (err) {
      showToast(err?.message || 'Could not remove address.');
    }
  };

  const currentUserId = currentUser?.user_id || currentUser?.id || null;

  const handleLoadCheckoutBootstrap = useCallback(async () => {
    const data = await storeService.fetchCheckoutBootstrap(currentUserId);
    if (data?.cart) {
      applyCartSnapshot(data.cart);
    }
    if (Array.isArray(data?.addresses)) {
      setAddresses(data.addresses);
    }
    return data;
  }, [currentUserId, applyCartSnapshot]);

  const handlePlaceOrder = async (orderPayload) => {
    const userId = currentUser?.user_id || currentUser?.id;
    const order = await storeService.placeOrder({ ...orderPayload, userId });
    setOrders(storeService.getOrders());
    setBagItems([]);
    setCartSummary(EMPTY_CART_SUMMARY);
    persistCoupon(null);
    showToast(`Order ${order.id} placed successfully!`);
    return order;
  };

  const handleVerifyRazorpayOrder = async (paymentPayload) => {
    const userId = currentUser?.user_id || currentUser?.id;
    const order = await storeService.verifyRazorpayPayment({ ...paymentPayload, userId });
    setOrders(storeService.getOrders());
    setBagItems([]);
    setCartSummary(EMPTY_CART_SUMMARY);
    persistCoupon(null);
    showToast(`Payment successful! Order ${order.id} confirmed.`);
    return order;
  };

  const totalBagCount = useMemo(
    () =>
      cartSummary?.totalCount ??
      bagItems.reduce((sum, item) => sum + toQuantityNumber(item.qty, 0), 0),
    [cartSummary, bagItems]
  );

  const wishlistProducts = useMemo(
    () => catalogProducts.filter((p) => wishlistIds.includes(p.id)),
    [catalogProducts, wishlistIds]
  );

  const renderPage = () => {
    if (route === '/') {
      return (
        <>
          <HeroSection
            slides={homeSlides}
            loading={homeSlidesLoading}
            onExploreCollection={() =>
              navigateCollection({
                category: 'All',
                title: 'The Festive Collection',
                subtitle: 'Timeless silhouettes crafted for moments worth keeping',
              })
            }
            onDiscoverStory={() => navigate('/our-story')}
            onNavigate={navigate}
          />
          <SandookEditorialSection
            onDiscoverStory={() => navigate('/our-story')}
            onNavigate={navigate}
          />
          <OccasionSection occasions={occasions} onSelectOccasion={navigateCollection} />
          <ProductSection
            products={featuredProducts.length > 0 ? featuredProducts : catalogProducts.slice(0, 8)}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            onOpenProduct={(prod) => navigate(getProductRoute(prod))}
            onAddToBag={(prod) => handleAddToBag(prod, 1)}
            onViewAll={() =>
              navigateCollection({
                category: 'All',
                title: 'All Curated Pieces',
                subtitle: 'Grace in every weave',
              })
            }
          />
          <FeaturedCreationsSection
            items={siteConfig?.featuredCreations}
            onSelectCollection={navigateCollection}
          />
          <TestimonialsSection testimonials={siteConfig?.testimonials} />
          <ClientsPartnersSection />
          <WorldSubscribeSection
            contactEmail={siteConfig?.contactInfo?.email}
            onNavigate={navigate}
          />
          <HeritageBanner
            quote={siteConfig?.heritageQuote}
            imageUrl={siteConfig?.heritageImageUrl}
            imageAlt={siteConfig?.heritageImageAlt}
            active={siteConfig ? siteConfig.heritageActive : false}
          />
        </>
      );
    }

    if (route === '/events') {
      return (
        <EventsPage
          onSelectEvent={(ev) => navigate(`/events/${encodeURIComponent(ev.slug || ev.event_id)}`)}
          onOpenGallery={() => navigate('/gallery')}
        />
      );
    }

    if (route === '/gallery') {
      return (
        <GalleryPage
          onSelectEvent={(ev) => navigate(`/events/${encodeURIComponent(ev.slug || ev.event_id)}`)}
          onOpenEvents={() => navigate('/events')}
        />
      );
    }

    if (route.startsWith('/events/')) {
      const rawEventId = route.slice('/events/'.length);
      let decodedEventId = rawEventId;
      try {
        decodedEventId = decodeURIComponent(rawEventId);
      } catch {
        decodedEventId = rawEventId;
      }
      return (
        <EventDetailPage
          idOrSlug={decodedEventId}
          onBack={() => navigate('/events')}
        />
      );
    }

    if (route === '/collections') {
      return (
        <CollectionPage
          products={catalogProducts}
          collectionConfig={collectionConfig}
          searchQuery={searchQuery}
          wishlistIds={wishlistIds}
          onToggleWishlist={handleToggleWishlist}
          onOpenProduct={(prod) => navigate(getProductRoute(prod))}
          onAddToBag={(prod) => handleAddToBag(prod, 1)}
          onClearSearch={() => setSearchQuery('')}
        />
      );
    }

    if (route.startsWith('/product/')) {
      const rawSlug = route.replace('/product/', '');
      let decodedSlug = rawSlug;
      try {
        decodedSlug = decodeURIComponent(rawSlug);
      } catch {
        decodedSlug = rawSlug;
      }
      const slugLower = decodedSlug.toLowerCase();
      const found = catalogProducts.find(
        (p) =>
          String(p.slug || '').toLowerCase() === slugLower ||
          toProductSlug(p.title).toLowerCase() === slugLower ||
          String(p.id) === decodedSlug
      );
      if (!found) {
        return <NotFoundPage onGoHome={() => navigate('/')} />;
      }
      return (
        <ProductDetailPage
          product={found}
          allProducts={catalogProducts}
          wishlistIds={wishlistIds}
          whatsappNumber={siteConfig?.contactInfo?.whatsapp || ''}
          onToggleWishlist={handleToggleWishlist}
          onAddToBag={handleAddToBag}
          onBuyNow={handleBuyNow}
          onSelectProduct={(prod) => navigate(getProductRoute(prod))}
        />
      );
    }

    if (route === '/cart') {
      return (
        <CartPage
          items={bagItems}
          summary={cartSummary}
          appliedCoupon={appliedCoupon}
          onApplyCoupon={handleApplyCoupon}
          onRemoveCoupon={handleRemoveCoupon}
          onUpdateQty={handleUpdateBagQty}
          onRemoveItem={handleRemoveBagItem}
          onClearAll={handleClearBag}
          onProceedCheckout={() => navigate('/checkout')}
          onContinueShopping={() =>
            navigateCollection({
              category: 'All',
              title: 'The Collection',
              subtitle: 'Grace in every weave',
            })
          }
        />
      );
    }

    if (route === '/checkout') {
      return (
        <CheckoutPage
          items={bagItems}
          summary={cartSummary}
          appliedCoupon={appliedCoupon}
          onApplyCoupon={handleApplyCoupon}
          onRemoveCoupon={handleRemoveCoupon}
          addresses={addresses}
          currentUser={currentUser}
          onLoadBootstrap={handleLoadCheckoutBootstrap}
          onCreateAddress={handleCreateAddress}
          onUpdateAddress={handleUpdateAddress}
          onDeleteAddress={handleDeleteAddress}
          onPlaceOrder={handlePlaceOrder}
          onVerifyRazorpayOrder={handleVerifyRazorpayOrder}
          onInlineLogin={handleInlineCheckoutLogin}
          onInlineRegister={handleRegister}
          onCompleteInlineAuth={handleCompleteInlineCheckoutAuth}
          onSendVerification={handleSendVerification}
          onVerifyEmail={handleVerifyEmail}
          onForgotPassword={handleForgotPassword}
          onResetPassword={handleInlineResetPassword}
          onUpdatePassword={handleUpdateProfile}
          onRequireLogin={(targetMode = 'login') => {
            setAuthInitialMode(targetMode);
            setPostLoginRoute('/checkout');
            navigate('/login');
          }}
          onNavigate={navigate}
          onBackToShop={() => navigate('/')}
          onTrackOrder={(orderNum) => navigate(`/track-order/${encodeURIComponent(orderNum)}`)}
        />
      );
    }

    if (route === '/wishlist') {
      return (
        <WishlistPage
          products={wishlistProducts}
          onToggleWishlist={handleToggleWishlist}
          onMoveToBag={(prod) => {
            handleAddToBag(prod, 1);
            handleToggleWishlist(prod.id);
          }}
          onOpenProduct={(prod) => navigate(getProductRoute(prod))}
          onContinueShopping={() =>
            navigateCollection({
              category: 'All',
              title: 'The Collection',
              subtitle: 'Grace in every weave',
            })
          }
        />
      );
    }

    if (route === '/admin') {
      return (
        <AdminPage
          currentUser={currentUser}
          onNavigate={navigate}
          onRequireLogin={() => {
            setPostLoginRoute('/admin');
            navigate('/login');
          }}
          onSwitchAccount={() => {
            setPostLoginRoute('/admin');
            handleLogout('/login');
          }}
          onLogout={handleLogout}
          onStorefrontConfigUpdated={async () => {
            const [sc, fc] = await Promise.all([
              storeService.fetchSiteConfig(),
              storeService.fetchFooterConfig(),
            ]);
            if (sc) setSiteConfig(sc);
            if (fc) setFooterConfig(fc);
          }}
        />
      );
    }

    const accountSectionMap = {
      '/account': 'profile',
      '/account/orders': 'orders',
      '/account/addresses': 'addresses',
      '/account/security': 'security',
      '/account/upi': 'upi',
      '/account/cards': 'cards',
    };

    if (route === '/track-order' || route.startsWith('/track-order/')) {
      const orderNum =
        route === '/track-order'
          ? ''
          : decodeURIComponent(route.slice('/track-order/'.length));
      return (
        <OrderTrackingPage
          initialOrderNumber={orderNum}
          currentUser={currentUser}
          orders={orders}
          onNavigate={navigate}
        />
      );
    }

    if (accountSectionMap[route]) {
      return (
        <AccountPage
          activeSection={accountSectionMap[route]}
          currentUser={currentUser}
          orders={orders}
          addresses={addresses}
          catalogProducts={catalogProducts}
          wishlistCount={wishlistIds.length}
          bagCount={totalBagCount}
          onUpdateProfile={handleUpdateProfile}
          onSendVerification={handleSendVerification}
          onVerifyEmail={handleVerifyEmail}
          onCreateAddress={handleCreateAddress}
          onUpdateAddress={handleUpdateAddress}
          onDeleteAddress={handleDeleteAddress}
          onOrdersUpdated={async () => {
            if (currentUserId) {
              const ord = await storeService.fetchOrders(currentUserId);
              if (Array.isArray(ord)) setOrders(ord);
            }
          }}
          onLogout={handleLogout}
          onNavigate={navigate}
          onNotify={showToast}
        />
      );
    }

    if (route === '/login') {
      if (currentUser) {
        return (
          <AccountPage
            activeSection="profile"
            currentUser={currentUser}
            orders={orders}
            addresses={addresses}
            catalogProducts={catalogProducts}
            wishlistCount={wishlistIds.length}
            bagCount={totalBagCount}
            onUpdateProfile={handleUpdateProfile}
            onSendVerification={handleSendVerification}
            onVerifyEmail={handleVerifyEmail}
            onCreateAddress={handleCreateAddress}
            onUpdateAddress={handleUpdateAddress}
            onDeleteAddress={handleDeleteAddress}
            onOrdersUpdated={async () => {
              if (currentUserId) {
                const ord = await storeService.fetchOrders(currentUserId);
                if (Array.isArray(ord)) setOrders(ord);
              }
            }}
            onLogout={handleLogout}
            onNavigate={navigate}
            onNotify={showToast}
          />
        );
      }
      const pendingProduct = pendingWishlistId
        ? catalogProducts.find((p) => p.id === pendingWishlistId)
        : null;
      return (
        <AuthPage
          initialMode={authInitialMode}
          pendingWishlistProduct={pendingProduct}
          onLogin={handleLogin}
          onRegister={handleRegister}
          onVerifyEmail={handleVerifyEmail}
          onResendVerification={handleSendVerification}
          onForgotPassword={handleForgotPassword}
          onResetPassword={handleAuthPageResetPassword}
          onCompleteAuth={completeAuthSuccess}
          onBackToShop={() => navigate('/collections')}
        />
      );
    }

    if (route === '/our-story') {
      return <AboutPage mode="story" onNavigate={navigate} />;
    }

    if (route === '/our-craft') {
      return <AboutPage mode="craft" onNavigate={navigate} />;
    }

    if (route === '/blog') {
      return <BlogPage onNotify={showToast} />;
    }

    const staticRoutes = {
      '/shipping': 'shipping',
      '/returns': 'returns',
      '/faqs': 'faqs',
      '/contact': 'contact',
      '/privacy-policy': 'privacy',
      '/terms': 'terms',
    };

    if (staticRoutes[route]) {
      return (
        <CareAndLegalPage
          pageKey={staticRoutes[route]}
          orders={orders}
          addresses={addresses}
          currentUser={currentUser}
          siteConfig={siteConfig}
          onUpdateProfile={handleUpdateProfile}
          onSendVerification={handleSendVerification}
          onVerifyEmail={handleVerifyEmail}
          onLogout={handleLogout}
          onNavigate={navigate}
          onNotify={showToast}
        />
      );
    }

    return <NotFoundPage onGoHome={() => navigate('/')} />;
  };

  if (!storefrontReady) {
    return (
      <div className="wn-boot-shell" aria-busy="true" aria-label="Loading storefront">
        <div className="wn-boot-topbar" />
        <div className="wn-boot-nav">
          <div className="wn-shimmer wn-boot-logo" />
          <div className="wn-boot-links">
            <span className="wn-shimmer wn-boot-pill" />
            <span className="wn-shimmer wn-boot-pill" />
            <span className="wn-shimmer wn-boot-pill" />
            <span className="wn-shimmer wn-boot-pill" />
          </div>
          <div className="wn-shimmer wn-boot-actions" />
        </div>
        <div className="wn-boot-hero wn-shimmer" />
      </div>
    );
  }

  return (
    <div className="page-shell is-ready">
      <AnnouncementBar
        text={siteConfig?.announcementText}
        active={siteConfig ? siteConfig.announcementActive : false}
      />

      <Header
        config={siteConfig}
        products={catalogProducts}
        currentRoute={route}
        currentUser={currentUser}
        wishlistCount={wishlistIds.length}
        bagCount={totalBagCount}
        searchQuery={searchQuery}
        onSearchSubmit={(query) => {
          const cleanQ = String(query || '').trim();
          setSearchQuery(cleanQ);
          const targetUrl = cleanQ ? `/collections?q=${encodeURIComponent(cleanQ)}` : '/collections';
          if (`${window.location.pathname}${window.location.search}` !== targetUrl) {
            window.history.pushState(null, '', targetUrl);
          }
          setRoute('/collections');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigate={navigate}
        onNavigateCollection={navigateCollection}
        onScrollToOccasions={scrollToOccasions}
        onOpenBagDrawer={() => setBagDrawerOpen(true)}
        onLogout={handleLogout}
      />

      <main className="main-content">
        <Suspense
          fallback={
            <div className="container" style={{ padding: '48px 16px', textAlign: 'center' }}>
              Loading...
            </div>
          }
        >
          {renderPage()}
        </Suspense>
      </main>

      <Footer config={footerConfig} onNavigate={navigate} onNotify={showToast} />

      <BagDrawer
        open={bagDrawerOpen}
        items={bagItems}
        summary={cartSummary}
        appliedCoupon={appliedCoupon}
        onApplyCoupon={handleApplyCoupon}
        onRemoveCoupon={handleRemoveCoupon}
        onClose={() => setBagDrawerOpen(false)}
        onUpdateQty={handleUpdateBagQty}
        onRemoveItem={handleRemoveBagItem}
        onViewCart={() => {
          setBagDrawerOpen(false);
          navigate('/cart');
        }}
        onCheckout={() => {
          setBagDrawerOpen(false);
          navigate('/checkout');
        }}
      />

      {!cookieConsent && (
        <aside className="cookie-consent-banner" role="dialog" aria-label="Cookie consent">
          <div className="container cookie-consent-inner">
            <p className="cookie-consent-text">
              We use essential cookies to keep your bag, preferences, and checkout secure. Read our{' '}
              <a
                href="/privacy-policy"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/privacy-policy');
                }}
              >
                Privacy Policy
              </a>{' '}
              and{' '}
              <a
                href="/terms"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/terms');
                }}
              >
                Terms &amp; Conditions
              </a>
              .
            </p>
            <div className="cookie-consent-actions">
              <button
                type="button"
                className="cookie-btn-secondary"
                onClick={() => {
                  try {
                    localStorage.setItem('weavenest_cookie_consent', 'essential');
                  } catch {}
                  setCookieConsent('essential');
                }}
              >
                Essential Only
              </button>
              <button
                type="button"
                className="btn-primary-espresso cookie-btn-accept"
                onClick={() => {
                  try {
                    localStorage.setItem('weavenest_cookie_consent', 'accepted');
                  } catch {}
                  setCookieConsent('accepted');
                }}
              >
                Accept All
              </button>
            </div>
          </div>
        </aside>
      )}

      {toastMessage && (
        <div className="toast-banner" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
