// Store service wired for Node.js + PostgreSQL REST APIs with localStorage fallback
// so the frontend works seamlessly before and after backend deployment.

import { apiRequest, resolveMediaUrl, uploadImageFile } from './apiClient';
import { calculateCartTotals, formatInr, toPriceNumber, toQuantityNumber } from '../utils/pricing';

function normalizeHomeSlider(item) {
  if (!item) return null;
  const mediaType = String(item.mediaType || 'image').toLowerCase() === 'video' ? 'video' : 'image';
  return {
    id: String(item.id),
    title: item.title || '',
    description: item.description || '',
    mediaType,
    mediaUrl: resolveMediaUrl(item.mediaUrl),
    thumbnailUrl: resolveMediaUrl(item.thumbnailUrl),
    order: Number(item.order) || 0,
    isActive: Boolean(item.isActive),
  };
}

function normalizeOccasion(item) {
  if (!item) return null;
  return {
    id: String(item.id),
    title: item.title || '',
    filterKey: item.filterKey || '',
    subtitle: item.subtitle || '',
    imageUrl: resolveMediaUrl(item.imageUrl),
    altText: item.altText || item.title || '',
    order: Number(item.order) || 0,
    isActive: Boolean(item.isActive),
  };
}

function normalizeFooterConfig(item) {
  if (!item) return null;
  const linkColumns = Array.isArray(item.linkColumns)
    ? [...item.linkColumns]
        .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0))
        .map((col) => ({
          heading: col.heading || '',
          order: Number(col.order) || 0,
          links: Array.isArray(col.links)
            ? col.links.filter((lnk) => lnk && lnk.isActive !== false)
            : [],
        }))
    : [];

  const socialLinks = Array.isArray(item.socialLinks)
    ? item.socialLinks.filter((s) => s && s.isActive !== false)
    : [];

  const legalLinks = Array.isArray(item.legalLinks)
    ? item.legalLinks.filter((l) => l && l.isActive !== false)
    : [];

  return {
    id: String(item.id),
    logoUrl: resolveMediaUrl(item.logoUrl),
    logoAlt: item.logoAlt || 'WeaveNest',
    tagline: item.tagline || '',
    linkColumns,
    newsletterHeading: item.newsletterHeading || 'Join our family',
    newsletterPlaceholder: item.newsletterPlaceholder || 'Enter your email address',
    newsletterSuccessText: item.newsletterSuccessText || 'Thank you for joining us',
    shippingNote: item.shippingNote || '',
    socialLinks,
    copyrightText: item.copyrightText || '',
    legalLinks,
    isActive: Boolean(item.isActive),
  };
}

function normalizeSiteConfig(item) {
  if (!item) return null;
  return {
    id: String(item.id),
    announcementText: item.announcementText || '',
    announcementActive: Boolean(item.announcementActive),
    headerLogoUrl: resolveMediaUrl(item.headerLogoUrl),
    headerLogoAlt: item.headerLogoAlt || 'WeaveNest',
    navDropdowns: Array.isArray(item.navDropdowns) ? item.navDropdowns : [],
    navLinks: Array.isArray(item.navLinks) ? item.navLinks : [],
    searchPlaceholder: item.searchPlaceholder || 'Search Banarasi silk, cotton sarees, suit sets...',
    heritageQuote: item.heritageQuote || '',
    heritageImageUrl: resolveMediaUrl(item.heritageImageUrl),
    heritageImageAlt: item.heritageImageAlt || 'Heritage craftsmanship',
    heritageActive: Boolean(item.heritageActive),
    faqs: Array.isArray(item.faqs) ? item.faqs : [],
    privacyContent: Array.isArray(item.privacyContent) ? item.privacyContent : [],
    termsContent: Array.isArray(item.termsContent) ? item.termsContent : [],
    contactInfo: item.contactInfo && typeof item.contactInfo === 'object' ? item.contactInfo : {},
    featuredCreations: Array.isArray(item.featuredCreations)
      ? item.featuredCreations.map((fc) => ({
          ...fc,
          imageUrl: fc?.imageUrl ? resolveMediaUrl(fc.imageUrl) : '',
        }))
      : [],
    shopByPrice: Array.isArray(item.shopByPrice)
      ? item.shopByPrice.map((sp) => ({
          ...sp,
          imageUrl: sp?.imageUrl ? resolveMediaUrl(sp.imageUrl) : '',
        }))
      : [],
    testimonials: Array.isArray(item.testimonials) ? item.testimonials : [],
    isActive: Boolean(item.isActive),
  };
}

export function toProductSlug(titleOrName) {
  return String(titleOrName || '')
    .trim()
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function getProductRoute(productOrItem) {
  if (!productOrItem) return '/';
  const slug =
    productOrItem.slug ||
    toProductSlug(productOrItem.title || productOrItem.product_name) ||
    productOrItem.id ||
    productOrItem.product_id;
  return `/product/${encodeURIComponent(String(slug || ''))}`;
}

function normalizeProduct(bp) {
  if (!bp) return null;
  const priceNum = toPriceNumber(bp.discount_price ?? bp.price ?? bp.base_price);
  const mrpNum = toPriceNumber(bp.price ?? bp.base_price ?? priceNum);
  const hasDiscount = mrpNum > priceNum && priceNum > 0;
  const discountPercent = hasDiscount ? Math.round(((mrpNum - priceNum) / mrpNum) * 100) : 0;
  const sortedImages = Array.isArray(bp.images)
    ? [...bp.images].sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
    : [];
  const primaryImgObj = sortedImages.find((img) => img.is_primary) || sortedImages[0];
  const primaryImg = resolveMediaUrl(primaryImgObj?.image_url) ||
    '/uploads/products/product-silk-saree.webp';
  const gallery = sortedImages.length
    ? sortedImages.map((i) => resolveMediaUrl(i.image_url)).filter(Boolean)
    : [primaryImg];

  const categoryName = bp.category?.category_name || 'Sarees';
  const defaultProductType = categoryName.toLowerCase().includes('suit') ? 'suit' : 'saree';

  return {
    id: String(bp.product_id),
    slug: toProductSlug(bp.product_name) || String(bp.product_id),
    title: bp.product_name,
    subtitle: bp.subtitle || (bp.description ? bp.description.slice(0, 60) : 'Handcrafted heritage weave'),
    description: bp.description || '',
    price: priceNum,
    formattedPrice: formatInr(priceNum),
    mrpPrice: mrpNum,
    formattedMrpPrice: hasDiscount ? formatInr(mrpNum) : '',
    discountPercent,
    stockQuantity: Number(bp.stock_quantity ?? 99),
    rating: Number(bp.rating) || 4.8,
    reviewCount: Number(bp.review_count) || 24,
    badge: bp.badge || (bp.stock_quantity > 0 ? 'In Stock' : 'Sold Out'),
    productType: bp.product_type || defaultProductType,
    sku: bp.sku || '',
    category: categoryName,
    collectionGroup: bp.collection_group || categoryName,
    fabric: bp.fabric || 'Silk',
    color: bp.color || 'Maroon',
    occasions: Array.isArray(bp.occasions) ? bp.occasions : [],
    isFeatured: Boolean(bp.is_featured),
    featuredOrder: Number(bp.featured_order) || Number(bp.product_id) || 0,
    weave: bp.weave || '',
    length: bp.length || '',
    care: bp.care || '',
    optionsLabel: bp.options_label || '',
    options: Array.isArray(bp.options) ? bp.options : [],
    image: primaryImg,
    alt: primaryImgObj?.alt_text || bp.product_name || 'WeaveNest handcrafted piece',
    gallery,
    raw: bp,
  };
}

const STORAGE_KEYS = {
  WISHLIST: 'weavenest_wishlist_v1',
  ADDRESSES: 'weavenest_addresses_v1',
  ORDERS: 'weavenest_orders_v1',
  NEWSLETTER: 'weavenest_newsletter_v1',
  USER: 'weavenest_user_v1',
  SAVED_UPIS: 'weavenest_saved_upi_v1',
  SAVED_CARDS: 'weavenest_saved_cards_v1',
};

export const EMPTY_CART_SUMMARY = {
  totalMrp: 0,
  totalDiscount: 0,
  subtotal: 0,
  shipping: 0,
  total: 0,
  totalCount: 0,
  freeShippingRemaining: 1999,
};

function normalizeCartSnapshot(res) {
  if (!res || !res.success) {
    return { cartId: null, items: [], summary: EMPTY_CART_SUMMARY };
  }
  const items = Array.isArray(res.data)
    ? res.data.map((item) => {
        const mrp = toPriceNumber(item.mrp);
        const unitPrice = toPriceNumber(item.unit_price ?? item.mrp);
        const qty = toQuantityNumber(item.quantity, 1);
        const productId = String(item.product_id);

        return {
          cartItemId: item.cart_item_id,
          id: productId,
          cartKey: productId,
          title: item.product_name || 'Handcrafted Weave',
          subtitle: item.subtitle || '',
          mrp,
          price: unitPrice,
          discountPercent: Number(item.discount_percent) || 0,
          formattedPrice: formatInr(unitPrice),
          qty,
          lineTotal: toPriceNumber(item.item_total ?? unitPrice * qty),
          availableStock: Number(item.stock_quantity ?? 99),
          inStock: item.in_stock !== false,
          image:
            resolveMediaUrl(item.image_url) ||
            '/uploads/products/product-silk-saree.webp',
        };
      })
    : [];

  const s = res.summary || {};
  const fallback = calculateCartTotals(items);

  return {
    cartId: res.cart_id || null,
    items,
    summary: {
      totalMrp: s.total_mrp !== undefined ? toPriceNumber(s.total_mrp) : fallback.subtotal,
      totalDiscount: s.total_discount !== undefined ? toPriceNumber(s.total_discount) : 0,
      subtotal: s.subtotal !== undefined ? toPriceNumber(s.subtotal) : fallback.subtotal,
      shipping: 0,
      total: s.subtotal !== undefined ? toPriceNumber(s.subtotal) : fallback.subtotal,
      totalCount:
        s.total_quantity !== undefined ? toQuantityNumber(s.total_quantity, 0) : fallback.totalCount,
      freeShippingRemaining: 0,
      freeShippingThreshold: 0,
      standardShippingFee: 0,
    },
  };
}

function mapAddressRecord(a) {
  if (!a) return null;
  return {
    id: String(a.address_id || a.id),
    address_id: a.address_id || a.id,
    name: a.full_name || a.recipient_name || a.name || '',
    phone: a.phone || '',
    line1: a.address_line1 || a.line1 || a.street || '',
    line2: a.address_line2 || a.line2 || '',
    cityId: a.city_id || a.city?.city_id || null,
    stateId: a.state_id || a.state?.state_id || null,
    countryId: a.country_id || a.country?.country_id || null,
    city: a.city_name || a.city?.city_name || (typeof a.city === 'string' ? a.city : ''),
    state: a.state_name || a.state?.state_name || (typeof a.state === 'string' ? a.state : ''),
    country:
      a.country_name ||
      a.country?.country_name ||
      (typeof a.country === 'string' ? a.country : ''),
    pincode: a.postal_code || a.pincode || '',
    addressType: a.address_label || a.address_type || '',
    latitude:
      a.latitude !== null && a.latitude !== undefined && a.latitude !== ''
        ? Number(a.latitude)
        : null,
    longitude:
      a.longitude !== null && a.longitude !== undefined && a.longitude !== ''
        ? Number(a.longitude)
        : null,
    formattedLocation: a.formatted_location || '',
    isDefault: Boolean(a.is_default),
  };
}

function formatAddressLine(addr) {
  if (!addr) return '';
  if (typeof addr === 'string') return addr.trim();
  const street = [addr.line1, addr.line2].filter(Boolean).join(', ');
  const cityPin = addr.city
    ? `${addr.city}${addr.pincode ? ` - ${addr.pincode}` : ''}`
    : addr.pincode || '';
  const region = [addr.state, addr.country].filter(Boolean).join(', ');
  const header = addr.name ? `${addr.name}${addr.phone ? ` (${addr.phone})` : ''}` : '';
  return [header, street, cityPin, region].filter(Boolean).join(', ');
}

function safeRead(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private browsing errors gracefully
  }
}

function persistAuthSession(res, fallback = {}) {
  if (res?.token) {
    window.localStorage.setItem('weavenest_token_v1', res.token);
    window.localStorage.setItem('token', res.token);
    document.cookie = `weavenest_token=${encodeURIComponent(res.token)}; Path=/; SameSite=Lax; Max-Age=604800`;
  }
  const user = normalizeUser(res.user || res.data || {}, fallback);
  if (user) {
    safeWrite(STORAGE_KEYS.USER, user);
  }
  return user;
}

export function isAdminUser(user) {
  return String(user?.role || '').trim().toLowerCase() === 'admin';
}

function normalizeUser(rawUser, existing = {}) {
  if (!rawUser) return null;
  const email = rawUser.email || existing.email || '';
  const role = String(rawUser.role || existing.role || 'customer').trim().toLowerCase();
  return {
    id: rawUser.user_id || rawUser.id || existing.id,
    user_id: rawUser.user_id || rawUser.id || existing.user_id,
    name: rawUser.full_name || rawUser.name || existing.name || (email ? email.split('@')[0] : 'Customer'),
    email,
    phone: rawUser.phone ?? existing.phone ?? '',
    role,
    isEmailVerified: Boolean(
      rawUser.is_email_verified ?? rawUser.isEmailVerified ?? existing.isEmailVerified ?? false
    ),
    signedInAt: rawUser.created_at || existing.signedInAt || new Date().toISOString(),
  };
}

export const storeService = {
  hasAuthToken() {
    try {
      return Boolean(
        window.localStorage.getItem('weavenest_token_v1') ||
          window.localStorage.getItem('token')
      );
    } catch {
      return false;
    }
  },

  getUser() {
    const rawUser = safeRead(STORAGE_KEYS.USER, null);
    if (!rawUser) return null;
    const user = {
      ...rawUser,
      role: String(rawUser.role || 'customer').trim().toLowerCase(),
    };
    try {
      const token =
        window.localStorage.getItem('weavenest_token_v1') ||
        window.localStorage.getItem('token');
      if (!token) return null;
      document.cookie = `weavenest_token=${encodeURIComponent(token)}; Path=/; SameSite=Lax; Max-Age=604800`;
      if (!user.id && !user.user_id) {
        const payload = JSON.parse(atob(token.split('.')[1]));
        if (payload?.user_id) {
          const hydrated = { ...user, id: payload.user_id, user_id: payload.user_id };
          safeWrite(STORAGE_KEYS.USER, hydrated);
          return hydrated;
        }
      }
    } catch {
      // Ignore malformed token
    }
    return user;
  },

  async fetchCurrentUser() {
    if (!this.hasAuthToken()) return null;
    try {
      const res = await apiRequest('/auth/me');
      if (res && res.success && res.data) {
        const user = normalizeUser(res.data, safeRead(STORAGE_KEYS.USER, {}));
        safeWrite(STORAGE_KEYS.USER, user);
        return { user, raw: res.data };
      }
    } catch (err) {
      if (err?.status === 401 || err?.status === 403) {
        this.logoutUser();
        return { expired: true, user: null };
      }
      console.warn('[Auth Sync Notice]:', err.message);
    }
    return null;
  },

  async loginUser({ email, password }) {
    const cleanEmail = String(email || '').trim().toLowerCase();

    const res = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: cleanEmail, password }),
    });

    if (res && res.success && res.token) {
      return persistAuthSession(res, { email: cleanEmail });
    }

    throw new Error(res?.message || 'Login failed. Please check credentials.');
  },

  async requestPasswordReset(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const res = await apiRequest('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email: cleanEmail }),
    });
    if (res && res.success) {
      return {
        message: res.message || 'Password reset OTP sent.',
        devVerificationCode: res.dev_verification_code || null,
      };
    }
    throw new Error(res?.message || 'Could not initiate password reset.');
  },

  async resetPasswordWithOtp({ email, code, password, confirmPassword }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanCode = String(code || '').trim();
    const res = await apiRequest('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({
        email: cleanEmail,
        code: cleanCode,
        new_password: password,
        confirm_password: confirmPassword !== undefined ? confirmPassword : password,
      }),
    });
    if (res && res.success && res.token) {
      return persistAuthSession(res, { email: cleanEmail });
    }
    throw new Error(res?.message || 'Could not reset password.');
  },

  async registerUser({ name, email, password, confirmPassword, phone }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanName = String(name || '').trim();
    const cleanPhone = String(phone || '').trim();

    const res = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        full_name: cleanName,
        email: cleanEmail,
        password,
        confirm_password: confirmPassword !== undefined ? confirmPassword : password,
        phone: cleanPhone || undefined,
      }),
    });

    if (res && res.success && res.token) {
      window.localStorage.setItem('weavenest_token_v1', res.token);
      window.localStorage.setItem('token', res.token);
      document.cookie = `weavenest_token=${encodeURIComponent(res.token)}; Path=/; SameSite=Lax; Max-Age=604800`;

      const user = normalizeUser(res.user || res.data || {}, {
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
      });
      safeWrite(STORAGE_KEYS.USER, user);
      return {
        ...user,
        devVerificationCode: res.dev_verification_code || null,
        emailDispatched: Boolean(res.email_verification_sent && !res.dev_verification_code),
      };
    }

    throw new Error(res?.message || 'Registration failed. Please try again.');
  },

  async sendVerificationCode(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const res = await apiRequest('/auth/send-verification', {
      method: 'POST',
      body: JSON.stringify(cleanEmail ? { email: cleanEmail } : {}),
    });
    if (res && res.success) {
      return {
        message: res.message || 'Verification code sent.',
        alreadyVerified: Boolean(res.already_verified),
        emailDispatched: Boolean(!res.dev_verification_code),
        devVerificationCode: res.dev_verification_code || null,
      };
    }
    throw new Error(res?.message || 'Could not send verification code.');
  },

  async verifyEmailCode({ email, code }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanCode = String(code || '').trim();
    const res = await apiRequest('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({
        ...(cleanEmail ? { email: cleanEmail } : {}),
        code: cleanCode,
      }),
    });
    if (res && res.success) {
      const existing = safeRead(STORAGE_KEYS.USER, null);
      const rawVerified = res.data || res.user;
      const updatedUser = rawVerified
        ? normalizeUser(rawVerified, existing || {})
        : existing
        ? { ...existing, isEmailVerified: true }
        : null;
      if (updatedUser) {
        safeWrite(STORAGE_KEYS.USER, updatedUser);
      }
      return {
        user: updatedUser,
        message: res.message || 'Email verified successfully.',
      };
    }
    throw new Error(res?.message || 'Verification failed.');
  },

  async updateProfile({ name, phone, password, confirmPassword }) {
    const body = {};
    if (name !== undefined) body.full_name = String(name || '').trim();
    if (phone !== undefined) body.phone = String(phone || '').trim() || null;
    if (password !== undefined && String(password).length > 0) {
      body.password = password;
      body.confirm_password = confirmPassword !== undefined ? confirmPassword : password;
    }

    const res = await apiRequest('/auth/me', {
      method: 'PUT',
      body: JSON.stringify(body),
    });
    if (res && res.success && res.data) {
      const user = normalizeUser(res.data, safeRead(STORAGE_KEYS.USER, {}));
      safeWrite(STORAGE_KEYS.USER, user);
      return user;
    }
    throw new Error(res?.message || 'Could not update profile.');
  },

  logoutUser() {
    try {
      window.localStorage.removeItem(STORAGE_KEYS.USER);
      window.localStorage.removeItem(STORAGE_KEYS.WISHLIST);
      window.localStorage.removeItem(STORAGE_KEYS.ADDRESSES);
      window.localStorage.removeItem(STORAGE_KEYS.ORDERS);
      window.localStorage.removeItem('weavenest_token_v1');
      window.localStorage.removeItem('token');
      document.cookie = 'weavenest_token=; Path=/; Max-Age=0';
    } catch {
      // Ignore storage errors
    }
    return null;
  },

  async fetchProducts({ limit = 50, isActive = true, isFeatured, occasion, sort = 'featured' } = {}) {
    try {
      const params = new URLSearchParams();
      params.set('limit', String(limit));
      if (isActive !== undefined) params.set('is_active', String(isActive));
      if (isFeatured !== undefined) params.set('is_featured', String(isFeatured));
      if (occasion) params.set('occasion', occasion);
      if (sort) params.set('sort', sort);

      const res = await apiRequest(`/products?${params.toString()}`);
      if (res && res.success && Array.isArray(res.data)) {
        console.log(`[Products API]: Successfully fetched ${res.data.length} products from PostgreSQL.`);
        return res.data.map(normalizeProduct).filter(Boolean);
      }
    } catch (err) {
      console.warn('[Products API Notice]: Could not fetch live products:', err.message);
    }
    return [];
  },

  async fetchAdminOccasions() {
    const res = await apiRequest('/occasions');
    return Array.isArray(res?.data) ? res.data.map(normalizeOccasion).filter(Boolean) : [];
  },

  async fetchOccasions({ activeOnly = true } = {}) {
    try {
      const query = activeOnly ? '?isActive=true' : '';
      const res = await apiRequest(`/occasions${query}`);
      if (res && res.success && Array.isArray(res.data)) {
        return res.data
          .map(normalizeOccasion)
          .filter(Boolean)
          .sort((a, b) => a.order - b.order);
      }
    } catch (err) {
      console.warn('[Occasions API Notice]:', err.message);
    }
    return [];
  },

  async fetchOccasionById(id) {
    const res = await apiRequest(`/occasions/${id}`);
    return res?.data ? normalizeOccasion(res.data) : null;
  },

  async createOccasion(payload) {
    const res = await apiRequest('/occasions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res?.data ? normalizeOccasion(res.data) : null;
  },

  async updateOccasion(id, payload) {
    const res = await apiRequest(`/occasions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res?.data ? normalizeOccasion(res.data) : null;
  },

  async deleteOccasion(id) {
    return apiRequest(`/occasions/${id}`, {
      method: 'DELETE',
    });
  },

  async fetchCategories() {
    try {
      const res = await apiRequest('/categories?is_active=true');
      if (res && res.success && Array.isArray(res.data)) {
        return res.data;
      }
    } catch (err) {
      console.warn('[Categories API Notice]:', err.message);
    }
    return [];
  },

  async fetchAdminCategories() {
    const res = await apiRequest('/categories');
    return Array.isArray(res?.data) ? res.data : [];
  },

  async createCategory(payload) {
    const res = await apiRequest('/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res?.data || null;
  },

  async updateCategory(id, payload) {
    const res = await apiRequest(`/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res?.data || null;
  },

  async toggleCategoryStatus(id) {
    const res = await apiRequest(`/categories/${id}/status`, {
      method: 'PATCH',
    });
    return res?.data || null;
  },

  async deleteCategory(id) {
    return apiRequest(`/categories/${id}`, { method: 'DELETE' });
  },

  async uploadImage(file) {
    return uploadImageFile(file);
  },

  async listUploadedMedia(folder = '') {
    const query = folder ? `?folder=${encodeURIComponent(folder)}` : '';
    const res = await apiRequest(`/upload/list${query}`);
    return {
      files: Array.isArray(res?.data) ? res.data : [],
      folders: Array.isArray(res?.folders) ? res.folders : [],
    };
  },

  async fetchAdminProducts({ limit = 100 } = {}) {
    const res = await apiRequest(`/products?limit=${limit}&sort=featured`);
    return Array.isArray(res?.data) ? res.data : [];
  },

  async createProduct(payload) {
    const res = await apiRequest('/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res?.data || null;
  },

  async updateProduct(id, payload) {
    const res = await apiRequest(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res?.data || null;
  },

  async toggleProductStatus(id) {
    const res = await apiRequest(`/products/${id}/status`, {
      method: 'PATCH',
    });
    return res?.data || null;
  },

  async deleteProduct(id) {
    return apiRequest(`/products/${id}`, { method: 'DELETE' });
  },

  async fetchAdminOrders({ limit = 100 } = {}) {
    const res = await apiRequest(`/orders?limit=${limit}`);
    return Array.isArray(res?.data) ? res.data : [];
  },

  async fetchAdminPayments({ limit = 200, status } = {}) {
    const params = new URLSearchParams({ limit: String(limit) });
    if (status) params.set('status', String(status));
    const res = await apiRequest(`/checkout/payments?${params.toString()}`);
    return Array.isArray(res?.data) ? res.data : [];
  },

  async updateOrderStatus(id, order_status) {
    const res = await apiRequest(`/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ order_status }),
    });
    return res?.data || null;
  },

  async updateOrderTracking(id, payload) {
    const res = await apiRequest(`/orders/${id}/tracking`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res?.data || null;
  },

  async trackOrder(orderNumber) {
    const clean = String(orderNumber || '').trim();
    if (!clean) {
      throw new Error('Order number is required.');
    }
    const res = await apiRequest(`/orders/track/${encodeURIComponent(clean)}`);
    if (res && res.success && res.data) {
      const o = res.data;
      return {
        orderId: o.order_id,
        orderNumber: o.order_number,
        status: o.order_status || 'pending',
        paymentStatus: o.payment_status || 'pending',
        paymentMethod: o.payment_method || 'COD',
        total: Number(o.total_amount || 0),
        shippingAddress: o.shipping_address || '',
        courierPartner: o.courier_partner || 'WeaveNest Express',
        trackingNumber: o.tracking_number || '',
        currentLocation: o.current_location || '',
        estimatedDelivery: o.estimated_delivery || '',
        trackingHistory: Array.isArray(o.tracking_history) ? o.tracking_history : [],
        createdAt: o.created_at || o.createdAt,
        updatedAt: o.updated_at || o.updatedAt || o.created_at,
        items: (o.items || []).map((i) => ({
          id: String(i.product_id),
          title: i.product?.product_name || `Product #${i.product_id}`,
          qty: i.quantity,
          price: Number(i.unit_price || 0),
          image: resolveMediaUrl(i.product?.images?.[0]?.image_url || ''),
        })),
      };
    }
    throw new Error(res?.message || 'Order not found.');
  },

  async fetchOrderInvoice(orderNumber) {
    const clean = String(orderNumber || '').trim();
    if (!clean) {
      throw new Error('Order number is required.');
    }
    const res = await apiRequest(`/orders/${encodeURIComponent(clean)}/invoice?format=json`);
    if (res && res.success && res.data) {
      return res.data;
    }
    throw new Error(res?.message || 'Could not fetch order invoice.');
  },

  async updateOrderPaymentStatus(id, payment_status) {
    const res = await apiRequest(`/orders/${id}/payment-status`, {
      method: 'PATCH',
      body: JSON.stringify({ payment_status }),
    });
    return res?.data || null;
  },

  async deleteOrder(id) {
    return apiRequest(`/orders/${id}`, { method: 'DELETE' });
  },

  async fetchAdminUsers() {
    const res = await apiRequest('/users');
    return Array.isArray(res?.data) ? res.data : [];
  },

  async createAdminUser(payload) {
    const res = await apiRequest('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res?.data || null;
  },

  async updateAdminUser(id, payload) {
    const res = await apiRequest(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res?.data || null;
  },

  async deleteAdminUser(id) {
    return apiRequest(`/users/${id}`, { method: 'DELETE' });
  },

  async fetchBanners() {
    try {
      const res = await apiRequest('/banners');
      if (res && res.success && Array.isArray(res.data)) {
        console.log(`[Banners API]: Fetched ${res.data.length} banners.`);
        return res.data;
      }
    } catch (err) {
      console.warn('[Banners API Notice]:', err.message);
    }
    return [];
  },

  async fetchAdminSliders() {
    const res = await apiRequest('/home-sliders');
    return Array.isArray(res?.data) ? res.data.map(normalizeHomeSlider).filter(Boolean) : [];
  },

  async fetchHomeSliders({ activeOnly = true } = {}) {
    try {
      const query = activeOnly ? '?isActive=true' : '';
      const res = await apiRequest(`/home-sliders${query}`);
      if (res && res.success && Array.isArray(res.data)) {
        return res.data
          .map(normalizeHomeSlider)
          .filter(Boolean)
          .sort((a, b) => a.order - b.order);
      }
    } catch (err) {
      console.warn('[Home Sliders API Notice]:', err.message);
    }
    return [];
  },

  async fetchHomeSliderById(id) {
    const res = await apiRequest(`/home-sliders/${id}`);
    return res?.data ? normalizeHomeSlider(res.data) : null;
  },

  async createHomeSlider(payload) {
    const res = await apiRequest('/home-sliders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res?.data ? normalizeHomeSlider(res.data) : null;
  },

  async updateHomeSlider(id, payload) {
    const res = await apiRequest(`/home-sliders/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res?.data ? normalizeHomeSlider(res.data) : null;
  },

  async deleteHomeSlider(id) {
    return apiRequest(`/home-sliders/${id}`, {
      method: 'DELETE',
    });
  },

  async fetchBlogs() {
    try {
      const res = await apiRequest('/blogs');
      if (res && res.success && Array.isArray(res.data)) {
        console.log(`[Blogs API]: Fetched ${res.data.length} blogs.`);
        return res.data;
      }
    } catch (err) {
      console.warn('[Blogs API Notice]:', err.message);
    }
    return [];
  },

  async fetchCart() {
    try {
      const res = await apiRequest('/cart/current');
      return normalizeCartSnapshot(res);
    } catch (err) {
      console.warn('[Cart API Notice]:', err.message);
      return { cartId: null, items: [], summary: EMPTY_CART_SUMMARY };
    }
  },

  async addToCartBackend({ productId, quantity = 1, mode = 'add' }) {
    const parsedProductId = parseInt(productId, 10);
    if (Number.isNaN(parsedProductId)) {
      throw new Error('Invalid product ID for cart');
    }
    const res = await apiRequest('/cart', {
      method: 'POST',
      body: JSON.stringify({
        product_id: parsedProductId,
        quantity: toQuantityNumber(quantity, 1),
        mode,
      }),
    });
    return normalizeCartSnapshot(res);
  },

  async updateCartQtyBackend(cartItemId, quantity) {
    if (!cartItemId) {
      throw new Error('Missing cartItemId');
    }
    const safeQty = toQuantityNumber(quantity, 0);
    if (safeQty <= 0) {
      return this.removeCartItemBackend(cartItemId);
    }
    const res = await apiRequest(`/cart/${cartItemId}`, {
      method: 'PUT',
      body: JSON.stringify({ quantity: safeQty }),
    });
    return normalizeCartSnapshot(res);
  },

  async removeCartItemBackend(cartItemId) {
    if (!cartItemId) {
      throw new Error('Missing cartItemId');
    }
    const res = await apiRequest(`/cart/${cartItemId}`, { method: 'DELETE' });
    return normalizeCartSnapshot(res);
  },

  async clearCartBackend() {
    const res = await apiRequest('/cart/current', { method: 'DELETE' });
    return normalizeCartSnapshot(res);
  },

  getWishlist() {
    return safeRead(STORAGE_KEYS.WISHLIST, []);
  },

  async fetchWishlist(userId) {
    if (!userId) return this.getWishlist();
    try {
      const res = await apiRequest(`/wishlist/${userId}`);
      if (res && res.success && Array.isArray(res.data)) {
        const ids = res.data.map((item) => String(item.product_id || item.product?.product_id));
        safeWrite(STORAGE_KEYS.WISHLIST, ids);
        console.log(`[Wishlist API]: Synced ${ids.length} items from PostgreSQL.`);
        return ids;
      }
    } catch (err) {
      console.warn('[Wishlist API Notice]:', err.message);
    }
    return this.getWishlist();
  },

  async toggleWishlistBackend(userId, productId) {
    if (!userId || !productId) return null;
    try {
      const res = await apiRequest('/wishlist', {
        method: 'POST',
        body: JSON.stringify({
          user_id: userId,
          product_id: parseInt(productId, 10),
        }),
      });
      console.log('[Wishlist API]: Toggled wishlist item:', res);
      return res;
    } catch (err) {
      console.warn('[Wishlist API Error]:', err.message);
      return null;
    }
  },

  saveWishlist(ids) {
    safeWrite(STORAGE_KEYS.WISHLIST, ids);
    return ids;
  },

  getAddresses() {
    const list = safeRead(STORAGE_KEYS.ADDRESSES, []);
    if (!Array.isArray(list)) return [];
    const cleaned = list.filter(
      (a) => a && a.id !== 'addr-default-1' && a.name !== 'Arpit Rai'
    );
    if (cleaned.length !== list.length) {
      safeWrite(STORAGE_KEYS.ADDRESSES, cleaned);
    }
    return cleaned;
  },

  async fetchAddresses(userId) {
    if (!userId) return this.getAddresses();
    try {
      const res = await apiRequest(`/addresses/user/${userId}`);
      if (res && res.success && Array.isArray(res.data)) {
        const mapped = res.data.map(mapAddressRecord).filter(Boolean);
        safeWrite(STORAGE_KEYS.ADDRESSES, mapped);
        console.log(`[Addresses API]: Synced ${mapped.length} addresses from PostgreSQL.`);
        return mapped;
      }
    } catch (err) {
      console.warn('[Addresses API Notice]:', err.message);
    }
    return this.getAddresses();
  },

  async createAddressBackend(userId, addr) {
    if (!userId) {
      throw new Error('Please sign in to save your shipping address.');
    }

    const payload = {
      user_id: parseInt(userId, 10),
      full_name: String(addr.name || '').trim(),
      phone: String(addr.phone || '').trim(),
      address_line1: String(addr.line1 || '').trim(),
      address_line2: String(addr.line2 || '').trim() || null,
      country_id: addr.countryId ? parseInt(addr.countryId, 10) : null,
      state_id: addr.stateId ? parseInt(addr.stateId, 10) : null,
      city_id: addr.cityId ? parseInt(addr.cityId, 10) : null,
      city_name: String(addr.city || '').trim() || null,
      state_name: String(addr.state || '').trim() || null,
      country_name: String(addr.country || '').trim() || null,
      postal_code: String(addr.pincode || '').trim(),
      address_label: String(addr.addressType || '').trim().toUpperCase() || null,
      latitude:
        addr.latitude !== undefined && addr.latitude !== null && addr.latitude !== ''
          ? Number(addr.latitude)
          : null,
      longitude:
        addr.longitude !== undefined && addr.longitude !== null && addr.longitude !== ''
          ? Number(addr.longitude)
          : null,
      formatted_location: addr.formattedLocation ? String(addr.formattedLocation).trim() : null,
      is_default: Boolean(addr.isDefault),
    };

    const res = await apiRequest('/addresses', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    if (res && res.success && res.data) {
      const created = mapAddressRecord(res.data);
      const synced = await this.fetchAddresses(userId);
      return { created, addresses: synced };
    }

    throw new Error(res?.message || 'Could not save address.');
  },

  async updateAddressBackend(addressId, userId, addr) {
    if (!userId) {
      throw new Error('Please sign in to update your shipping address.');
    }
    if (!addressId) {
      throw new Error('Address ID is required.');
    }

    const payload = {
      user_id: parseInt(userId, 10),
      full_name: String(addr.name || '').trim(),
      phone: String(addr.phone || '').trim(),
      address_line1: String(addr.line1 || '').trim(),
      address_line2: String(addr.line2 || '').trim() || null,
      country_id: addr.countryId ? parseInt(addr.countryId, 10) : null,
      state_id: addr.stateId ? parseInt(addr.stateId, 10) : null,
      city_id: addr.cityId ? parseInt(addr.cityId, 10) : null,
      city_name: String(addr.city || '').trim() || null,
      state_name: String(addr.state || '').trim() || null,
      country_name: String(addr.country || '').trim() || null,
      postal_code: String(addr.pincode || '').trim(),
      address_label: String(addr.addressType || '').trim().toUpperCase() || null,
      latitude:
        addr.latitude !== undefined && addr.latitude !== null && addr.latitude !== ''
          ? Number(addr.latitude)
          : null,
      longitude:
        addr.longitude !== undefined && addr.longitude !== null && addr.longitude !== ''
          ? Number(addr.longitude)
          : null,
      formatted_location: addr.formattedLocation ? String(addr.formattedLocation).trim() : null,
      is_default: Boolean(addr.isDefault),
    };

    const res = await apiRequest(`/addresses/${addressId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });

    if (res && res.success && res.data) {
      const updated = mapAddressRecord(res.data);
      const synced = await this.fetchAddresses(userId);
      return { updated, addresses: synced };
    }

    throw new Error(res?.message || 'Could not update address.');
  },

  async deleteAddressBackend(addressId, userId) {
    if (!addressId) {
      throw new Error('Address ID is required.');
    }
    const res = await apiRequest(`/addresses/${addressId}`, {
      method: 'DELETE',
    });
    if (!res?.success) {
      throw new Error(res?.message || 'Could not delete address.');
    }
    if (userId) {
      return this.fetchAddresses(userId);
    }
    const updated = this.getAddresses().filter((a) => String(a.id) !== String(addressId));
    this.saveAddresses(updated);
    return updated;
  },

  saveAddresses(addresses) {
    safeWrite(STORAGE_KEYS.ADDRESSES, addresses);
    return addresses;
  },

  getOrders() {
    return safeRead(STORAGE_KEYS.ORDERS, []);
  },

  async fetchOrders(userId) {
    if (!userId) return this.getOrders();
    try {
      const res = await apiRequest(`/orders/user/${userId}`);
      if (res && res.success && Array.isArray(res.data)) {
        const mapped = res.data.map((o) => ({
          id: o.order_number || `WN-${o.order_id}`,
          orderId: o.order_id,
          createdAt: o.created_at || o.createdAt,
          updatedAt: o.updated_at || o.updatedAt || o.created_at || o.createdAt,
          status: o.order_status || 'Confirmed',
          paymentStatus: o.payment_status || 'pending',
          subtotal: Number(o.subtotal || o.total_amount || 0),
          discount: Number(o.discount_amount || 0),
          total: Number(o.total_amount || 0),
          paymentMethod: o.payment_method || 'cod',
          shipping: Number(o.shipping_charge || 0),
          shippingAddress: o.shipping_address || '',
          billingAddress: o.billing_address || '',
          courierPartner: o.courier_partner || 'WeaveNest Express',
          trackingNumber: o.tracking_number || '',
          currentLocation: o.current_location || '',
          estimatedDelivery: o.estimated_delivery || '',
          razorpayOrderId: o.razorpay_order_id || '',
          razorpayPaymentId: o.razorpay_payment_id || '',
          razorpaySignature: o.razorpay_signature || '',
          paidAt: o.paid_at || o.payments?.[0]?.paid_at || '',
          paymentDetails: o.payment_details || o.payments?.[0] || null,
          payments: Array.isArray(o.payments) ? o.payments : [],
          trackingHistory: Array.isArray(o.tracking_history) ? o.tracking_history : [],
          items: (o.items || []).map((i) => ({
            id: String(i.product_id),
            title: i.product?.product_name || `Product #${i.product_id}`,
            qty: i.quantity,
            price: Number(i.unit_price || 0),
            image: resolveMediaUrl(i.product?.images?.[0]?.image_url || ''),
          })),
        }));
        safeWrite(STORAGE_KEYS.ORDERS, mapped);
        console.log(`[Orders API]: Synced ${mapped.length} orders from PostgreSQL.`);
        return mapped;
      }
    } catch (err) {
      console.warn('[Orders API Notice]:', err.message);
    }
    return this.getOrders();
  },

  _buildOrderRequestPayload({
    userId,
    items,
    address,
    billingAddress,
    paymentMethod,
    couponCode = '',
    discountAmount = 0,
  }) {
    if (!userId) {
      throw new Error('Please sign in to place your order.');
    }

    const safeItems = Array.isArray(items) ? items : [];
    const resolvedBilling = billingAddress || address;

    const backendItems = safeItems
      .map((i) => ({
        product_id: parseInt(i.id || i.product_id, 10),
        quantity: toQuantityNumber(i.qty ?? i.quantity, 1),
      }))
      .filter((i) => !Number.isNaN(i.product_id));

    if (backendItems.length === 0) {
      throw new Error('Your cart is empty.');
    }

    const shippingStr = formatAddressLine(address);
    const billingStr = formatAddressLine(resolvedBilling) || shippingStr;

    if (!shippingStr) {
      throw new Error('Shipping address is required.');
    }

    const resolvedAddressId =
      address?.address_id ||
      (/^[1-9]\d*$/.test(String(address?.id || '')) ? Number(address.id) : null);

    return {
      safeItems,
      resolvedBilling,
      body: {
        user_id: parseInt(userId, 10),
        items: backendItems,
        shipping_address: shippingStr,
        shipping_address_id: resolvedAddressId,
        shipping_latitude:
          address?.latitude !== undefined && address?.latitude !== null
            ? Number(address.latitude)
            : null,
        shipping_longitude:
          address?.longitude !== undefined && address?.longitude !== null
            ? Number(address.longitude)
            : null,
        billing_address: billingStr,
        payment_method: paymentMethod || undefined,
        coupon_code: couponCode ? String(couponCode).trim().toUpperCase() : undefined,
        discount_amount: Number(discountAmount || 0),
      },
    };
  },

  _mapPlacedOrder(backendOrder, { safeItems, address, resolvedBilling }) {
    return {
      id: backendOrder.order_number,
      orderId: backendOrder.order_id,
      createdAt: backendOrder.created_at || new Date().toISOString(),
      status: backendOrder.order_status,
      paymentStatus: backendOrder.payment_status || 'pending',
      razorpayOrderId: backendOrder.razorpay_order_id || '',
      razorpayPaymentId: backendOrder.razorpay_payment_id || '',
      razorpaySignature: backendOrder.razorpay_signature || '',
      paidAt: backendOrder.paid_at || backendOrder.payments?.[0]?.paid_at || '',
      paymentDetails: backendOrder.payment_details || backendOrder.payments?.[0] || null,
      payments: Array.isArray(backendOrder.payments) ? backendOrder.payments : [],
      items: safeItems,
      address,
      shippingAddressId: backendOrder.shipping_address_id || address?.address_id || null,
      shippingLatitude:
        backendOrder.shipping_latitude !== null && backendOrder.shipping_latitude !== undefined
          ? Number(backendOrder.shipping_latitude)
          : address?.latitude ?? null,
      shippingLongitude:
        backendOrder.shipping_longitude !== null && backendOrder.shipping_longitude !== undefined
          ? Number(backendOrder.shipping_longitude)
          : address?.longitude ?? null,
      billingAddress: resolvedBilling,
      shippingAddressText: backendOrder.shipping_address,
      billingAddressText: backendOrder.billing_address || backendOrder.shipping_address,
      paymentMethod: backendOrder.payment_method,
      subtotal: toPriceNumber(backendOrder.subtotal),
      shipping: toPriceNumber(backendOrder.shipping_charge),
      total: toPriceNumber(backendOrder.total_amount),
    };
  },

  async placeOrder({
    userId,
    items,
    address,
    billingAddress,
    paymentMethod,
    couponCode = '',
    discountAmount = 0,
  }) {
    const { safeItems, resolvedBilling, body } = this._buildOrderRequestPayload({
      userId,
      items,
      address,
      billingAddress,
      paymentMethod,
      couponCode,
      discountAmount,
    });

    const res = await apiRequest('/orders', {
      method: 'POST',
      body: JSON.stringify(body),
    });

    if (!res || !res.success || !res.data) {
      throw new Error(res?.message || 'Could not place your order.');
    }

    const order = this._mapPlacedOrder(res.data, { safeItems, address, resolvedBilling });
    await this.fetchOrders(userId);
    return order;
  },

  loadRazorpayScript() {
    if (typeof window === 'undefined') {
      return Promise.reject(new Error('Razorpay Checkout requires a browser window.'));
    }
    if (window.Razorpay) {
      return Promise.resolve(window.Razorpay);
    }
    return new Promise((resolve, reject) => {
      const existing = document.querySelector('script[src*="checkout.razorpay.com/v1/checkout.js"]');
      if (existing) {
        existing.addEventListener('load', () =>
          window.Razorpay ? resolve(window.Razorpay) : reject(new Error('Razorpay failed to load.'))
        );
        existing.addEventListener('error', () => reject(new Error('Could not load Razorpay SDK.')));
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () =>
        window.Razorpay ? resolve(window.Razorpay) : reject(new Error('Razorpay failed to load.'));
      script.onerror = () => reject(new Error('Could not load Razorpay SDK.'));
      document.body.appendChild(script);
    });
  },

  async createRazorpayOrder({ items, paymentMethod, couponCode = '', discountAmount = 0 }) {
    const safeItems = Array.isArray(items) ? items : [];
    const backendItems = safeItems
      .map((i) => ({
        product_id: parseInt(i.id || i.product_id, 10),
        quantity: toQuantityNumber(i.qty ?? i.quantity, 1),
      }))
      .filter((i) => !Number.isNaN(i.product_id));

    if (backendItems.length === 0) {
      throw new Error('Your cart is empty.');
    }

    const res = await apiRequest('/checkout/razorpay/create-order', {
      method: 'POST',
      body: JSON.stringify({
        items: backendItems,
        payment_method: paymentMethod || 'Razorpay',
        coupon_code: couponCode ? String(couponCode).trim().toUpperCase() : undefined,
        discount_amount: Number(discountAmount || 0),
      }),
    });

    if (!res || !res.success || !res.data) {
      throw new Error(res?.message || 'Could not initialize Razorpay order.');
    }
    return res.data;
  },

  async recordRazorpayFailure(payload) {
    try {
      await apiRequest('/checkout/razorpay/record-failure', {
        method: 'POST',
        body: JSON.stringify(payload || {}),
      });
    } catch {
      // Non-blocking audit log for failed payment attempt
    }
  },

  openRazorpayCheckout(options, auditMeta = null) {
    return this.loadRazorpayScript().then(
      (RazorpayConstructor) =>
        new Promise((resolve, reject) => {
          let settled = false;
          const rzp = new RazorpayConstructor({
            ...options,
            handler: (response) => {
              if (settled) return;
              settled = true;
              resolve(response);
            },
            modal: {
              ...(options.modal || {}),
              ondismiss: () => {
                if (settled) return;
                settled = true;
                reject(new Error('Payment was cancelled before completion. No order was placed.'));
              },
            },
          });

          rzp.on('payment.failed', (failureRes) => {
            if (settled) return;
            settled = true;
            const errObj = failureRes?.error || {};
            this.recordRazorpayFailure({
              razorpay_order_id: errObj?.metadata?.order_id || options?.order_id || null,
              razorpay_payment_id: errObj?.metadata?.payment_id || null,
              user_id: auditMeta?.userId || null,
              payment_method: auditMeta?.paymentMethod || null,
              amount: auditMeta?.amountInr ?? (options?.amount ? Number(options.amount) / 100 : 0),
              currency: options?.currency || 'INR',
              error_code: errObj?.code || null,
              error_description: errObj?.description || errObj?.reason || null,
              gateway_response: failureRes || null,
            });
            const errDesc =
              errObj?.description ||
              errObj?.reason ||
              'Payment failed. Please try again.';
            reject(new Error(errDesc));
          });

          rzp.open();
        })
    );
  },

  async verifyRazorpayPayment({
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    userId,
    items,
    address,
    billingAddress,
    paymentMethod,
    couponCode = '',
    discountAmount = 0,
  }) {
    const { safeItems, resolvedBilling, body } = this._buildOrderRequestPayload({
      userId,
      items,
      address,
      billingAddress,
      paymentMethod,
      couponCode,
      discountAmount,
    });

    const res = await apiRequest('/checkout/razorpay/verify-and-place-order', {
      method: 'POST',
      body: JSON.stringify({
        ...body,
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
      }),
    });

    if (!res || !res.success || !res.data) {
      throw new Error(res?.message || 'Payment verification failed.');
    }

    const order = this._mapPlacedOrder(res.data, { safeItems, address, resolvedBilling });
    await this.fetchOrders(userId);
    return order;
  },

  async fetchCheckoutBootstrap(userId) {
    const query = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
    const res = await apiRequest(`/checkout/bootstrap${query}`);
    if (!res || !res.success || !res.data) {
      throw new Error(res?.message || 'Could not load dynamic checkout data.');
    }
    const raw = res.data;
    const cartMapped = raw.cart
      ? normalizeCartSnapshot({
          success: true,
          cart_id: raw.cart.cart_id,
          summary: raw.cart.summary,
          data: raw.cart.items,
        })
      : { cartId: null, items: [], summary: null };

    const cfg = raw.config
      ? {
          checkoutTitle: raw.config.checkout_title,
          currencyCode: raw.config.currency_code,
          currencySymbol: raw.config.currency_symbol,
          freeShippingThreshold: 0,
          standardShippingFee: 0,
          securePaymentNote: raw.config.secure_payment_note,
          paymentMethods: Array.isArray(raw.config.payment_methods) ? raw.config.payment_methods : [],
          addressTypes: Array.isArray(raw.config.address_types) ? raw.config.address_types : [],
        }
      : null;

    const mappedAddresses = Array.isArray(raw.addresses)
      ? raw.addresses.map(mapAddressRecord).filter(Boolean)
      : [];
    safeWrite(STORAGE_KEYS.ADDRESSES, mappedAddresses);

    return {
      config: cfg,
      countries: Array.isArray(raw.countries) ? raw.countries : [],
      cart: cartMapped,
      addresses: mappedAddresses,
      user: raw.user ? normalizeUser(raw.user) : null,
    };
  },

  async fetchCountries() {
    const res = await apiRequest('/countries?is_active=true');
    return Array.isArray(res?.data) ? res.data : [];
  },

  async fetchStates(countryId) {
    if (!countryId) return [];
    const res = await apiRequest(`/states?country_id=${encodeURIComponent(countryId)}&is_active=true`);
    return Array.isArray(res?.data) ? res.data : [];
  },

  async fetchCities(stateId) {
    if (!stateId) return [];
    const res = await apiRequest(`/cities?state_id=${encodeURIComponent(stateId)}&is_active=true`);
    return Array.isArray(res?.data) ? res.data : [];
  },

  async reverseGeocode(lat, lng) {
    const res = await apiRequest(
      `/checkout/reverse-geocode?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`
    );
    return res?.data || null;
  },

  async searchLocation(query) {
    if (!query || String(query).trim().length < 2) return [];
    const res = await apiRequest(`/checkout/search-location?q=${encodeURIComponent(query.trim())}`);
    return Array.isArray(res?.data) ? res.data : [];
  },

  async fetchFooterConfig() {
    try {
      const res = await apiRequest('/footer/active');
      if (res && res.success && res.data) {
        return normalizeFooterConfig(res.data);
      }
    } catch (err) {
      console.warn('[Footer API Notice]:', err.message);
    }
    return null;
  },

  async fetchFooterById(id) {
    const res = await apiRequest(`/footer/${id}`);
    return res?.data ? normalizeFooterConfig(res.data) : null;
  },

  async createFooterConfig(payload) {
    const res = await apiRequest('/footer', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res?.data ? normalizeFooterConfig(res.data) : null;
  },

  async updateFooterConfig(id, payload) {
    const res = await apiRequest(`/footer/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res?.data ? normalizeFooterConfig(res.data) : null;
  },

  async deleteFooterConfig(id) {
    return apiRequest(`/footer/${id}`, { method: 'DELETE' });
  },

  async fetchSiteConfig() {
    try {
      const res = await apiRequest('/site-config/active');
      if (res && res.success && res.data) {
        return normalizeSiteConfig(res.data);
      }
    } catch (err) {
      console.warn('[SiteConfig API Notice]:', err.message);
    }
    return null;
  },

  async fetchSiteConfigById(id) {
    const res = await apiRequest(`/site-config/${id}`);
    return res?.data ? normalizeSiteConfig(res.data) : null;
  },

  async createSiteConfig(payload) {
    const res = await apiRequest('/site-config', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res?.data ? normalizeSiteConfig(res.data) : null;
  },

  async updateSiteConfig(id, payload) {
    const res = await apiRequest(`/site-config/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res?.data ? normalizeSiteConfig(res.data) : null;
  },

  async deleteSiteConfig(id) {
    return apiRequest(`/site-config/${id}`, { method: 'DELETE' });
  },

  async fetchAdminNewsletters() {
    const res = await apiRequest('/newsletter');
    return Array.isArray(res?.data) ? res.data : [];
  },

  async deleteNewsletterSubscriber(id) {
    return apiRequest(`/newsletter/${id}`, { method: 'DELETE' });
  },

  async subscribeNewsletter(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    try {
      await apiRequest('/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: cleanEmail }),
      });
    } catch (err) {
      console.warn('[Newsletter API Notice]:', err.message);
    }

    const existing = safeRead(STORAGE_KEYS.NEWSLETTER, []);
    if (!existing.includes(cleanEmail)) {
      safeWrite(STORAGE_KEYS.NEWSLETTER, [...existing, cleanEmail]);
    }
    return { ok: true, email: cleanEmail };
  },

  async submitContactMessage(payload) {
    const res = await apiRequest('/contact', {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    });
    if (!res || !res.success) {
      throw new Error(res?.message || 'Could not send message.');
    }
    return { ok: true };
  },

  async validateCoupon(code, items = [], subtotal = 0) {
    const cleanCode = String(code || '').trim().toUpperCase();
    if (!cleanCode) {
      return { valid: false, message: 'Please enter a coupon code.' };
    }
    const backendItems = (Array.isArray(items) ? items : [])
      .map((i) => ({
        product_id: parseInt(i.id || i.product_id, 10),
        quantity: toQuantityNumber(i.qty ?? i.quantity, 1),
      }))
      .filter((i) => !Number.isNaN(i.product_id));

    try {
      const res = await apiRequest('/checkout/validate-coupon', {
        method: 'POST',
        body: JSON.stringify({
          code: cleanCode,
          items: backendItems,
          subtotal: Number(subtotal || 0),
        }),
      });
      if (res?.data) {
        return res.data;
      }
      return {
        valid: Boolean(res?.success),
        message: res?.message || 'Coupon applied.',
      };
    } catch (err) {
      return {
        valid: false,
        message: err?.message || 'Invalid or expired coupon code.',
      };
    }
  },

  checkPincodeDelivery(pincode) {
    const clean = String(pincode || '').trim();
    if (
      !/^[1-8]\d{5}$/.test(clean) ||
      /^(\d)\1{5}$/.test(clean) ||
      clean.endsWith('000')
    ) {
      return {
        valid: false,
        message: 'Please enter a valid 6-digit Indian PIN code (e.g., 226001).',
      };
    }
    return {
      valid: true,
      message: `Estimated delivery to ${clean} in 3–5 business days. Free shipping over ₹1,999.`,
    };
  },

  getSavedUpis(userId) {
    const key = userId ? `${STORAGE_KEYS.SAVED_UPIS}_${userId}` : STORAGE_KEYS.SAVED_UPIS;
    const list = safeRead(key, []);
    return Array.isArray(list) ? list : [];
  },

  async fetchAccountOverview() {
    if (!this.hasAuthToken()) return null;
    try {
      const res = await apiRequest('/account/overview');
      if (res && res.success && res.data) {
        return res.data;
      }
    } catch (err) {
      console.warn('[Account Overview API Notice]:', err.message);
    }
    return null;
  },

  async fetchAccountOrders({ status, time, q } = {}) {
    if (!this.hasAuthToken()) return this.getOrders();
    try {
      const params = new URLSearchParams();
      if (status) params.set('status', status);
      if (time) params.set('time', time);
      if (q) params.set('q', q);
      const query = params.toString();
      const res = await apiRequest(`/account/orders${query ? `?${query}` : ''}`);
      if (res && res.success && Array.isArray(res.data)) {
        const mapped = res.data.map((o) => ({
          id: o.order_number || `WN-${o.order_id}`,
          orderId: o.order_id,
          createdAt: o.created_at || o.createdAt,
          updatedAt: o.updated_at || o.updatedAt || o.created_at || o.createdAt,
          status: o.order_status || 'Confirmed',
          paymentStatus: o.payment_status || 'pending',
          subtotal: Number(o.subtotal || o.total_amount || 0),
          discount: Number(o.discount_amount || 0),
          total: Number(o.total_amount || 0),
          paymentMethod: o.payment_method || 'cod',
          shipping: Number(o.shipping_charge || 0),
          shippingAddress: o.shipping_address || '',
          billingAddress: o.billing_address || '',
          courierPartner: o.courier_partner || 'WeaveNest Express',
          trackingNumber: o.tracking_number || '',
          currentLocation: o.current_location || '',
          estimatedDelivery: o.estimated_delivery || '',
          razorpayOrderId: o.razorpay_order_id || '',
          razorpayPaymentId: o.razorpay_payment_id || '',
          razorpaySignature: o.razorpay_signature || '',
          paidAt: o.paid_at || o.payments?.[0]?.paid_at || '',
          paymentDetails: o.payment_details || o.payments?.[0] || null,
          payments: Array.isArray(o.payments) ? o.payments : [],
          trackingHistory: Array.isArray(o.tracking_history) ? o.tracking_history : [],
          items: (o.items || []).map((i) => ({
            id: String(i.product_id),
            title: i.product?.product_name || `Product #${i.product_id}`,
            qty: i.quantity,
            price: Number(i.unit_price || 0),
            image: resolveMediaUrl(i.product?.images?.[0]?.image_url || ''),
          })),
        }));
        safeWrite(STORAGE_KEYS.ORDERS, mapped);
        return mapped;
      }
    } catch (err) {
      console.warn('[Account Orders API Notice]:', err.message);
    }
    return this.getOrders();
  },

  async fetchSavedUpis(userId) {
    if (!this.hasAuthToken()) return this.getSavedUpis(userId);
    try {
      const res = await apiRequest('/account/upi');
      if (res && res.success && Array.isArray(res.data)) {
        const key = userId ? `${STORAGE_KEYS.SAVED_UPIS}_${userId}` : STORAGE_KEYS.SAVED_UPIS;
        safeWrite(key, res.data);
        console.log(`[Saved UPI API]: Synced ${res.data.length} UPI ID(s) from PostgreSQL.`);
        return res.data;
      }
    } catch (err) {
      console.warn('[Saved UPI API Notice]:', err.message);
    }
    return this.getSavedUpis(userId);
  },

  async addSavedUpiBackend(userId, { upiId, provider }) {
    const cleanUpi = String(upiId || '').trim().toLowerCase();
    if (!/^[a-z0-9._-]{2,}@[a-z0-9]{2,}$/i.test(cleanUpi)) {
      throw new Error('Please enter a valid UPI ID (for example, name@oksbi or 9876543210@ybl).');
    }
    if (!this.hasAuthToken()) {
      return this.addSavedUpi(userId, { upiId: cleanUpi, provider });
    }
    const res = await apiRequest('/account/upi', {
      method: 'POST',
      body: JSON.stringify({
        upi_id: cleanUpi,
        provider: provider ? String(provider).trim() : undefined,
      }),
    });
    if (res && res.success) {
      return this.fetchSavedUpis(userId);
    }
    throw new Error(res?.message || 'Could not save UPI ID.');
  },

  async deleteSavedUpiBackend(userId, id) {
    if (!this.hasAuthToken()) {
      return this.deleteSavedUpi(userId, id);
    }
    const res = await apiRequest(`/account/upi/${id}`, {
      method: 'DELETE',
    });
    if (res && res.success) {
      return this.fetchSavedUpis(userId);
    }
    throw new Error(res?.message || 'Could not remove saved UPI ID.');
  },

  addSavedUpi(userId, { upiId, provider }) {
    const cleanUpi = String(upiId || '').trim().toLowerCase();
    if (!/^[a-z0-9._-]{2,}@[a-z0-9]{2,}$/i.test(cleanUpi)) {
      throw new Error('Please enter a valid UPI ID (for example, name@oksbi or 9876543210@ybl).');
    }
    const existing = this.getSavedUpis(userId);
    if (existing.some((item) => item.upiId.toLowerCase() === cleanUpi)) {
      throw new Error('This UPI ID is already saved.');
    }
    const handle = cleanUpi.split('@')[1] || '';
    const detectedProvider =
      provider ||
      (handle.startsWith('ok')
        ? 'Google Pay UPI'
        : ['ybl', 'ibl', 'axl'].includes(handle)
        ? 'PhonePe UPI'
        : handle.startsWith('pt') || handle === 'paytm'
        ? 'Paytm UPI'
        : 'BHIM / Bank UPI');

    const next = [
      {
        id: `upi-${Date.now()}`,
        upiId: cleanUpi,
        provider: detectedProvider,
        createdAt: new Date().toISOString(),
      },
      ...existing,
    ];
    const key = userId ? `${STORAGE_KEYS.SAVED_UPIS}_${userId}` : STORAGE_KEYS.SAVED_UPIS;
    safeWrite(key, next);
    return next;
  },

  deleteSavedUpi(userId, id) {
    const next = this.getSavedUpis(userId).filter((item) => String(item.id) !== String(id));
    const key = userId ? `${STORAGE_KEYS.SAVED_UPIS}_${userId}` : STORAGE_KEYS.SAVED_UPIS;
    safeWrite(key, next);
    return next;
  },

  getSavedCards(userId) {
    const key = userId ? `${STORAGE_KEYS.SAVED_CARDS}_${userId}` : STORAGE_KEYS.SAVED_CARDS;
    const list = safeRead(key, []);
    return Array.isArray(list) ? list : [];
  },

  async fetchSavedCards(userId) {
    if (!this.hasAuthToken()) return this.getSavedCards(userId);
    try {
      const res = await apiRequest('/account/cards');
      if (res && res.success && Array.isArray(res.data)) {
        const key = userId ? `${STORAGE_KEYS.SAVED_CARDS}_${userId}` : STORAGE_KEYS.SAVED_CARDS;
        safeWrite(key, res.data);
        console.log(`[Saved Cards API]: Synced ${res.data.length} card(s) from PostgreSQL.`);
        return res.data;
      }
    } catch (err) {
      console.warn('[Saved Cards API Notice]:', err.message);
    }
    return this.getSavedCards(userId);
  },

  async addSavedCardBackend(userId, { cardNumber, holderName, expiry, bankName }) {
    const digits = String(cardNumber || '').replace(/\D/g, '');
    if (digits.length < 12 || digits.length > 19) {
      throw new Error('Please enter a valid 12 to 19 digit card number.');
    }
    const cleanHolder = String(holderName || '').trim();
    if (!cleanHolder) {
      throw new Error('Cardholder name is required.');
    }
    const cleanExpiry = String(expiry || '').trim();
    if (!/^(0[1-9]|1[0-2])\/(\d{2})$/.test(cleanExpiry)) {
      throw new Error('Please enter expiry in MM/YY format.');
    }
    if (!this.hasAuthToken()) {
      return this.addSavedCard(userId, { cardNumber: digits, holderName: cleanHolder, expiry: cleanExpiry, bankName });
    }
    const res = await apiRequest('/account/cards', {
      method: 'POST',
      body: JSON.stringify({
        card_number: digits,
        holder_name: cleanHolder,
        expiry: cleanExpiry,
        bank_name: String(bankName || '').trim() || undefined,
      }),
    });
    if (res && res.success) {
      return this.fetchSavedCards(userId);
    }
    throw new Error(res?.message || 'Could not save card.');
  },

  async deleteSavedCardBackend(userId, id) {
    if (!this.hasAuthToken()) {
      return this.deleteSavedCard(userId, id);
    }
    const res = await apiRequest(`/account/cards/${id}`, {
      method: 'DELETE',
    });
    if (res && res.success) {
      return this.fetchSavedCards(userId);
    }
    throw new Error(res?.message || 'Could not remove saved card.');
  },

  addSavedCard(userId, { cardNumber, holderName, expiry, bankName }) {
    const digits = String(cardNumber || '').replace(/\D/g, '');
    if (digits.length < 12 || digits.length > 19) {
      throw new Error('Please enter a valid 12 to 19 digit card number.');
    }
    const cleanHolder = String(holderName || '').trim();
    if (!cleanHolder) {
      throw new Error('Cardholder name is required.');
    }
    const cleanExpiry = String(expiry || '').trim();
    if (!/^(0[1-9]|1[0-2])\/(\d{2})$/.test(cleanExpiry)) {
      throw new Error('Please enter expiry in MM/YY format.');
    }

    const last4 = digits.slice(-4);
    const network = digits.startsWith('4')
      ? 'Visa'
      : /^(5[1-5]|2[2-7])/.test(digits)
      ? 'Mastercard'
      : /^(60|65|81|82|508)/.test(digits)
      ? 'RuPay'
      : 'Card';

    const existing = this.getSavedCards(userId);
    const next = [
      {
        id: `card-${Date.now()}`,
        last4,
        maskedNumber: `•••• •••• •••• ${last4}`,
        network,
        bankName: String(bankName || '').trim() || `${network} Card`,
        holderName: cleanHolder,
        expiry: cleanExpiry,
        createdAt: new Date().toISOString(),
      },
      ...existing,
    ];
    const key = userId ? `${STORAGE_KEYS.SAVED_CARDS}_${userId}` : STORAGE_KEYS.SAVED_CARDS;
    safeWrite(key, next);
    return next;
  },

  deleteSavedCard(userId, id) {
    const next = this.getSavedCards(userId).filter((item) => String(item.id) !== String(id));
    const key = userId ? `${STORAGE_KEYS.SAVED_CARDS}_${userId}` : STORAGE_KEYS.SAVED_CARDS;
    safeWrite(key, next);
    return next;
  },

  async fetchProductReviewSummary(productId) {
    if (!productId) {
      return { reviews: [], averageRating: 0, totalReviews: 0, ratingBreakdown: {} };
    }
    try {
      const res = await apiRequest(`/reviews/product/${encodeURIComponent(productId)}`);
      if (res && res.success && Array.isArray(res.data)) {
        return {
          reviews: res.data.map((r) => ({
            id: String(r.review_id),
            userId: r.user_id ? String(r.user_id) : '',
            productId: r.product_id ? String(r.product_id) : String(productId),
            rating: Number(r.rating || 5),
            title: r.review_title || '',
            comment: r.comment || r.review_comment || '',
            status: r.status || 'approved',
            author: r.user?.full_name || 'Verified Buyer',
            createdAt: r.created_at || r.createdAt,
            updatedAt: r.updated_at || r.updatedAt,
          })),
          averageRating: Number(res.average_rating || 0),
          totalReviews: Number(res.total_reviews ?? res.count ?? res.data.length),
          ratingBreakdown: res.rating_breakdown || {},
        };
      }
    } catch (err) {
      console.warn('[Reviews API Notice]:', err.message);
    }
    return { reviews: [], averageRating: 0, totalReviews: 0, ratingBreakdown: {} };
  },

  async fetchProductReviews(productId) {
    const summary = await this.fetchProductReviewSummary(productId);
    return summary.reviews;
  },

  async fetchMyReviews() {
    const res = await apiRequest('/reviews/my');
    if (res && res.success && Array.isArray(res.data)) {
      return res.data;
    }
    return [];
  },

  async fetchAdminReviews(status = '') {
    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    const res = await apiRequest(`/reviews/admin${query}`);
    if (res && res.success && Array.isArray(res.data)) {
      return res.data;
    }
    return [];
  },

  async updateReviewStatus(reviewId, status) {
    const res = await apiRequest(`/reviews/${encodeURIComponent(reviewId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res && res.success) return res.data;
    throw new Error(res?.message || 'Could not update review status.');
  },

  async deleteReview(reviewId) {
    const res = await apiRequest(`/reviews/${encodeURIComponent(reviewId)}`, {
      method: 'DELETE',
    });
    if (res && res.success) return res.data;
    throw new Error(res?.message || 'Could not delete review.');
  },

  async cancelAccountOrder(orderNumber) {
    if (!orderNumber) throw new Error('Order number is required.');
    const res = await apiRequest(`/account/orders/${encodeURIComponent(orderNumber)}/cancel`, {
      method: 'PATCH',
    });
    if (res && res.success) {
      return res.data;
    }
    throw new Error(res?.message || 'Could not cancel order.');
  },

  async submitProductReview({ userId, productId, rating, title, comment }) {
    if (!userId || !productId) {
      throw new Error('Sign in and a valid product are required to submit a review.');
    }
    const res = await apiRequest('/reviews', {
      method: 'POST',
      body: JSON.stringify({
        product_id: parseInt(productId, 10),
        rating: Number(rating),
        review_title: String(title || '').trim() || null,
        comment: String(comment || '').trim() || null,
        review_comment: String(comment || '').trim() || null,
      }),
    });
    if (res && res.success) {
      return res.data;
    }
    throw new Error(res?.message || 'Could not submit review.');
  },

  // =========================================================================
  // EVENTS, VENUES & GALLERY
  // =========================================================================

  async fetchPublishedEvents(venueId = '') {
    const qs = venueId ? `?venue_id=${encodeURIComponent(venueId)}` : '';
    const res = await apiRequest(`/events${qs}`);
    return {
      venues: Array.isArray(res?.venues) ? res.venues : [],
      events: Array.isArray(res?.data) ? res.data : [],
    };
  },

  async fetchPublishedGallery({ venueId = '', eventId = '', mediaType = '' } = {}) {
    const params = new URLSearchParams();
    if (venueId) params.set('venue_id', venueId);
    if (eventId) params.set('event_id', eventId);
    if (mediaType) params.set('media_type', mediaType);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await apiRequest(`/events/gallery${qs}`);
    return {
      venues: Array.isArray(res?.venues) ? res.venues : [],
      events: Array.isArray(res?.events) ? res.events : [],
      media: Array.isArray(res?.data) ? res.data : [],
    };
  },

  async fetchEventDetail(idOrSlug) {
    if (!idOrSlug) throw new Error('Event identifier is required.');
    const res = await apiRequest(`/events/${encodeURIComponent(idOrSlug)}`);
    if (res && res.success && res.data) {
      return res.data;
    }
    throw new Error(res?.message || 'Event not found.');
  },

  async fetchAdminVenues() {
    const res = await apiRequest('/events/admin/venues');
    return Array.isArray(res?.data) ? res.data : [];
  },

  async createAdminVenue(payload) {
    const res = await apiRequest('/events/admin/venues', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res && res.success) return res.data;
    throw new Error(res?.message || 'Could not create venue.');
  },

  async updateAdminVenue(venueId, payload) {
    const res = await apiRequest(`/events/admin/venues/${encodeURIComponent(venueId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (res && res.success) return res.data;
    throw new Error(res?.message || 'Could not update venue.');
  },

  async deleteAdminVenue(venueId, reassignTo = '') {
    const qs = reassignTo ? `?reassign_to=${encodeURIComponent(reassignTo)}` : '';
    const res = await apiRequest(`/events/admin/venues/${encodeURIComponent(venueId)}${qs}`, {
      method: 'DELETE',
    });
    if (res && res.success) return res;
    throw new Error(res?.message || 'Could not delete venue.');
  },

  async fetchAdminEvents() {
    const res = await apiRequest('/events/admin/all');
    return Array.isArray(res?.data) ? res.data : [];
  },

  async createAdminEvent(payload) {
    const res = await apiRequest('/events/admin/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res && res.success) return res.data;
    throw new Error(res?.message || 'Could not create event.');
  },

  async updateAdminEvent(eventId, payload) {
    const res = await apiRequest(`/events/admin/events/${encodeURIComponent(eventId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (res && res.success) return res.data;
    throw new Error(res?.message || 'Could not update event.');
  },

  async toggleEventPublish(eventId, isPublished) {
    const res = await apiRequest(`/events/admin/events/${encodeURIComponent(eventId)}/publish`, {
      method: 'PATCH',
      body: JSON.stringify({ is_published: Boolean(isPublished) }),
    });
    if (res && res.success) return res.data;
    throw new Error(res?.message || 'Could not update publish status.');
  },

  async deleteAdminEvent(eventId) {
    const res = await apiRequest(`/events/admin/events/${encodeURIComponent(eventId)}`, {
      method: 'DELETE',
    });
    if (res && res.success) return res;
    throw new Error(res?.message || 'Could not delete event.');
  },

  async addEventMedia(eventId, items) {
    const res = await apiRequest(`/events/admin/events/${encodeURIComponent(eventId)}/media`, {
      method: 'POST',
      body: JSON.stringify({ items }),
    });
    if (res && res.success) return res.data;
    throw new Error(res?.message || 'Could not add gallery media.');
  },

  async reorderEventMedia(eventId, mediaIds) {
    const res = await apiRequest(`/events/admin/events/${encodeURIComponent(eventId)}/media/reorder`, {
      method: 'PATCH',
      body: JSON.stringify({ media_ids: mediaIds }),
    });
    if (res && res.success) return res.data;
    throw new Error(res?.message || 'Could not reorder gallery media.');
  },

  async deleteEventMedia(mediaId) {
    const res = await apiRequest(`/events/admin/media/${encodeURIComponent(mediaId)}`, {
      method: 'DELETE',
    });
    if (res && res.success) return res;
    throw new Error(res?.message || 'Could not delete media item.');
  },

  // =========================================================================
  // CLIENTS & PARTNERS
  // =========================================================================

  async fetchPublishedPartners() {
    const res = await apiRequest('/partners');
    return Array.isArray(res?.data) ? res.data : [];
  },

  async fetchAdminPartners() {
    const res = await apiRequest('/partners/admin/all');
    return Array.isArray(res?.data) ? res.data : [];
  },

  async createAdminPartner(payload) {
    const res = await apiRequest('/partners/admin', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res && res.success) return res.data;
    throw new Error(res?.message || 'Could not create client/partner.');
  },

  async updateAdminPartner(partnerId, payload) {
    const res = await apiRequest(`/partners/admin/${encodeURIComponent(partnerId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (res && res.success) return res.data;
    throw new Error(res?.message || 'Could not update client/partner.');
  },

  async togglePartnerPublish(partnerId, isPublished) {
    const res = await apiRequest(`/partners/admin/${encodeURIComponent(partnerId)}/publish`, {
      method: 'PATCH',
      body: JSON.stringify({ is_published: Boolean(isPublished) }),
    });
    if (res && res.success) return res.data;
    throw new Error(res?.message || 'Could not update publish status.');
  },

  async reorderAdminPartners(partnerIds) {
    const res = await apiRequest('/partners/admin/reorder', {
      method: 'PATCH',
      body: JSON.stringify({ partner_ids: partnerIds }),
    });
    if (res && res.success) return res.data;
    throw new Error(res?.message || 'Could not reorder clients/partners.');
  },

  async deleteAdminPartner(partnerId) {
    const res = await apiRequest(`/partners/admin/${encodeURIComponent(partnerId)}`, {
      method: 'DELETE',
    });
    if (res && res.success) return res;
    throw new Error(res?.message || 'Could not delete client/partner.');
  },

  // =========================================================================
  // SANDOOK SLIDER
  // =========================================================================

  async fetchPublishedSandookSlides() {
    const res = await apiRequest('/sandook-slides');
    return Array.isArray(res?.data) ? res.data : [];
  },

  async fetchAdminSandookSlides() {
    const res = await apiRequest('/sandook-slides/admin/all');
    return Array.isArray(res?.data) ? res.data : [];
  },

  async createAdminSandookSlide(payload) {
    const res = await apiRequest('/sandook-slides/admin', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res && res.success) return res.data;
    throw new Error(res?.message || 'Could not create Sandook slide.');
  },

  async updateAdminSandookSlide(slideId, payload) {
    const res = await apiRequest(`/sandook-slides/admin/${encodeURIComponent(slideId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (res && res.success) return res.data;
    throw new Error(res?.message || 'Could not update Sandook slide.');
  },

  async toggleSandookSlidePublish(slideId, isPublished) {
    const res = await apiRequest(`/sandook-slides/admin/${encodeURIComponent(slideId)}/publish`, {
      method: 'PATCH',
      body: JSON.stringify({ is_published: Boolean(isPublished) }),
    });
    if (res && res.success) return res.data;
    throw new Error(res?.message || 'Could not update publish status.');
  },

  async reorderAdminSandookSlides(slideIds) {
    const res = await apiRequest('/sandook-slides/admin/reorder', {
      method: 'PATCH',
      body: JSON.stringify({ slide_ids: slideIds }),
    });
    if (res && res.success) return res.data;
    throw new Error(res?.message || 'Could not reorder Sandook slides.');
  },

  async deleteAdminSandookSlide(slideId) {
    const res = await apiRequest(`/sandook-slides/admin/${encodeURIComponent(slideId)}`, {
      method: 'DELETE',
    });
    if (res && res.success) return res;
    throw new Error(res?.message || 'Could not delete Sandook slide.');
  },
};
