import React, { useEffect, useMemo, useState } from 'react';
import { getProductRoute, isAdminUser, storeService } from '../services/storeService';
import InvoiceModal from './InvoiceModal';
import { buildInvoiceDataFromOrder } from '../utils/invoiceGenerator';
import {
  UserIcon,
  PackageIcon,
  LocationPinIcon,
  HeartIcon,
  BagIcon,
  LockIcon,
  ShieldCheckIcon,
  LogoutIcon,
  ChevronRightIcon,
  EditIcon,
  TrashIcon,
  WalletIcon,
  CreditCardIcon,
  SearchIcon,
  StarIcon,
  TruckIcon,
} from './Icons';

const EMPTY_ADDRESS_FORM = {
  name: '',
  phone: '',
  pincode: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  country: 'India',
  addressType: 'HOME',
  customAddressLabel: '',
  isDefault: false,
};

const ADDRESS_TYPE_OPTIONS = [
  { code: 'HOME', label: 'Home' },
  { code: 'WORK', label: 'Work' },
  { code: 'OTHER', label: 'Other' },
];

const ORDER_STATUS_FILTERS = [
  { key: 'on_the_way', label: 'On the way' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'returned', label: 'Returned' },
];

function classifyOrderStatus(rawStatus) {
  const s = String(rawStatus || '').trim().toLowerCase();
  if (s.includes('deliver')) return 'delivered';
  if (s.includes('cancel')) return 'cancelled';
  if (s.includes('return') || s.includes('refund')) return 'returned';
  return 'on_the_way';
}

function formatOrderShortDate(dateValue) {
  if (!dateValue) return '';
  const dt = new Date(dateValue);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: '2-digit',
  });
}

function formatOrderTimelineDate(dateValue) {
  if (!dateValue) return '';
  const dt = new Date(dateValue);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function formatPaymentMethodLabel(method) {
  const m = String(method || 'cod').trim().toLowerCase();
  if (m === 'cod' || m === 'cash_on_delivery') return 'Cash On Delivery';
  if (m === 'upi') return 'UPI';
  if (m === 'card' || m === 'cards') return 'Credit / Debit Card';
  if (m === 'netbanking') return 'Net Banking';
  return String(method || 'Cash On Delivery').toUpperCase();
}

export default function AccountPage({
  activeSection = 'profile',
  currentUser = null,
  orders = [],
  addresses = [],
  catalogProducts = [],
  wishlistCount = 0,
  bagCount = 0,
  onUpdateProfile,
  onSendVerification,
  onVerifyEmail,
  onCreateAddress,
  onUpdateAddress,
  onDeleteAddress,
  onOrdersUpdated,
  onLogout,
  onNavigate,
  onNotify,
}) {
  const [editingPersonal, setEditingPersonal] = useState(false);
  const [editingPhone, setEditingPhone] = useState(false);
  const [nameInput, setNameInput] = useState(currentUser?.name || '');
  const [phoneInput, setPhoneInput] = useState(currentUser?.phone || '');
  const [savingPersonal, setSavingPersonal] = useState(false);
  const [savingPhone, setSavingPhone] = useState(false);

  const [verifyingEmail, setVerifyingEmail] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [verifyDevCode, setVerifyDevCode] = useState('');
  const [verifyBusy, setVerifyBusy] = useState(false);

  const [passwordForm, setPasswordForm] = useState({ password: '', confirmPassword: '' });
  const [savingPassword, setSavingPassword] = useState(false);

  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS_FORM);
  const [addressError, setAddressError] = useState('');
  const [savingAddress, setSavingAddress] = useState(false);

  const userId = currentUser?.user_id || currentUser?.id || null;
  const [savedUpis, setSavedUpis] = useState(() => storeService.getSavedUpis(userId));
  const [upiFormOpen, setUpiFormOpen] = useState(false);
  const [upiForm, setUpiForm] = useState({ upiId: '', provider: '' });
  const [upiError, setUpiError] = useState('');
  const [savingUpi, setSavingUpi] = useState(false);

  const [savedCards, setSavedCards] = useState(() => storeService.getSavedCards(userId));
  const [cardFormOpen, setCardFormOpen] = useState(false);
  const [cardForm, setCardForm] = useState({
    cardNumber: '',
    holderName: '',
    expiry: '',
    bankName: '',
  });
  const [cardError, setCardError] = useState('');
  const [savingCard, setSavingCard] = useState(false);

  const [orderSearchInput, setOrderSearchInput] = useState('');
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [selectedOrderStatuses, setSelectedOrderStatuses] = useState([]);
  const [selectedOrderTimes, setSelectedOrderTimes] = useState([]);
  const [reviewingKey, setReviewingKey] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [expandedOrderKey, setExpandedOrderKey] = useState(null);
  const [selectedOrderRowKey, setSelectedOrderRowKey] = useState(null);
  const [deliveryDetailsOpen, setDeliveryDetailsOpen] = useState(false);
  const [priceDetailsOpen, setPriceDetailsOpen] = useState(true);
  const [feesExpanded, setFeesExpanded] = useState(false);
  const [discountExpanded, setDiscountExpanded] = useState(false);
  const [offersOpen, setOffersOpen] = useState(false);
  const [showAllUpdates, setShowAllUpdates] = useState(false);
  const [liveTrackingMap, setLiveTrackingMap] = useState({});
  const [activeInvoice, setActiveInvoice] = useState(null);
  const [loadingInvoiceId, setLoadingInvoiceId] = useState(null);
  const [cancellingOrderId, setCancellingOrderId] = useState(null);

  const currentYear = new Date().getFullYear();
  const orderTimeFilters = useMemo(
    () => [
      { key: 'last_30_days', label: 'Last 30 days' },
      { key: String(currentYear), label: String(currentYear) },
      { key: String(currentYear - 1), label: String(currentYear - 1) },
      { key: 'older', label: 'Older' },
    ],
    [currentYear]
  );

  const productLookup = useMemo(() => {
    const map = new Map();
    (catalogProducts || []).forEach((p) => {
      if (p?.id) map.set(String(p.id), p);
    });
    return map;
  }, [catalogProducts]);

  const orderRows = useMemo(() => {
    const rows = [];
    (orders || []).forEach((ord) => {
      const items = Array.isArray(ord.items) && ord.items.length > 0 ? ord.items : [null];
      const enrichedOrderItems = (Array.isArray(ord.items) ? ord.items : []).map((it) => {
        const prod = it?.id ? productLookup.get(String(it.id)) : null;
        const unit = Number(it?.price || 0);
        const mrp = Number(prod?.mrpPrice || unit);
        return {
          id: it?.id ? String(it.id) : null,
          title: it?.title || prod?.title || `Order ${ord.id}`,
          qty: Number(it?.qty || 1),
          price: unit,
          mrpPrice: mrp > unit ? mrp : unit,
          image: it?.image || prod?.image || prod?.gallery?.[0] || '',
        };
      });

      items.forEach((item, idx) => {
        const matchedProduct = item?.id ? productLookup.get(String(item.id)) : null;
        const unitPrice = item ? Number(item.price || 0) : Number(ord.total || 0);
        const mrpUnitPrice = Number(matchedProduct?.mrpPrice || unitPrice);
        const qty = item ? Number(item.qty || 1) : 1;
        const fallbackImg = item?.image || matchedProduct?.image || matchedProduct?.gallery?.[0] || '';
        const gallery = Array.isArray(matchedProduct?.gallery) && matchedProduct.gallery.length > 0
          ? matchedProduct.gallery
          : fallbackImg
          ? [fallbackImg]
          : [];

        rows.push({
          rowKey: `${ord.id}-${item?.id || 'order'}-${idx}`,
          orderId: ord.id,
          createdAt: ord.createdAt,
          updatedAt: ord.updatedAt || ord.createdAt,
          rawStatus: ord.status || 'Confirmed',
          statusBucket: classifyOrderStatus(ord.status),
          paymentMethod: ord.paymentMethod || 'cod',
          paymentStatus: ord.paymentStatus || 'pending',
          razorpayOrderId: ord.razorpayOrderId || '',
          razorpayPaymentId: ord.razorpayPaymentId || '',
          paidAt: ord.paidAt || '',
          paymentDetails: ord.paymentDetails || null,
          subtotal: Number(ord.subtotal || ord.total || 0),
          shipping: Number(ord.shipping || 0),
          discount: Number(ord.discount || 0),
          orderTotal: Number(ord.total || 0),
          shippingAddress: ord.shippingAddress || '',
          courierPartner: ord.courierPartner || 'WeaveNest Express',
          trackingNumber: ord.trackingNumber || '',
          estimatedDelivery: ord.estimatedDelivery || '',
          trackingHistory: Array.isArray(ord.trackingHistory) ? ord.trackingHistory : [],
          allItems: enrichedOrderItems,
          productId: item?.id || null,
          title: item?.title || `Order ${ord.id}`,
          brandName: matchedProduct?.brandName || 'The WeaveNest Atelier',
          qty,
          unitPrice,
          mrpUnitPrice: mrpUnitPrice > unitPrice ? mrpUnitPrice : unitPrice,
          displayPrice: item ? unitPrice * qty : Number(ord.total || 0),
          image: fallbackImg,
          gallery,
          color: matchedProduct?.color || '',
          fabric: matchedProduct?.fabric || '',
        });
      });
    });
    return rows;
  }, [orders, productLookup]);

  const filteredOrderRows = useMemo(() => {
    const q = orderSearchQuery.trim().toLowerCase();
    const nowMs = Date.now();
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;

    return orderRows.filter((row) => {
      if (
        selectedOrderStatuses.length > 0 &&
        !selectedOrderStatuses.includes(row.statusBucket)
      ) {
        return false;
      }

      if (selectedOrderTimes.length > 0) {
        const dt = row.createdAt ? new Date(row.createdAt) : null;
        const validDt = dt && !Number.isNaN(dt.getTime());
        const matchesTime = selectedOrderTimes.some((timeKey) => {
          if (!validDt) return timeKey === 'older';
          if (timeKey === 'last_30_days') return nowMs - dt.getTime() <= thirtyDaysMs;
          if (timeKey === 'older') return dt.getFullYear() < currentYear - 1;
          return String(dt.getFullYear()) === timeKey;
        });
        if (!matchesTime) return false;
      }

      if (q) {
        const haystack = [
          row.title,
          row.orderId,
          row.color,
          row.fabric,
          row.rawStatus,
          row.paymentMethod,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [orderRows, selectedOrderStatuses, selectedOrderTimes, orderSearchQuery, currentYear]);

  useEffect(() => {
    setNameInput(currentUser?.name || '');
    setPhoneInput(currentUser?.phone || '');
    const nextUserId = currentUser?.user_id || currentUser?.id || null;
    if (!nextUserId) {
      setSavedUpis([]);
      setSavedCards([]);
      return undefined;
    }
    let mounted = true;
    setSavedUpis(storeService.getSavedUpis(nextUserId));
    setSavedCards(storeService.getSavedCards(nextUserId));
    Promise.all([
      storeService.fetchSavedUpis(nextUserId),
      storeService.fetchSavedCards(nextUserId),
    ]).then(([upis, cards]) => {
      if (!mounted) return;
      if (Array.isArray(upis)) setSavedUpis(upis);
      if (Array.isArray(cards)) setSavedCards(cards);
    });
    return () => {
      mounted = false;
    };
  }, [currentUser]);

  useEffect(() => {
    if (activeSection !== 'orders') {
      setSelectedOrderRowKey(null);
    }
  }, [activeSection]);

  if (!currentUser) {
    return (
      <div className="page-view static-page-shell">
        <div className="container static-page-narrow">
          <div className="auth-card">
            <span className="hero-eyebrow">YOUR ACCOUNT</span>
            <h1 className="page-heading-serif">My Account</h1>
            <p className="auth-subtitle">
              Sign in to view your profile details, saved addresses, wishlist, and order history.
            </p>
            <button
              type="button"
              className="btn-primary-espresso"
              onClick={() => onNavigate('/login')}
            >
              Sign In
            </button>
          </div>
        </div>
      </div>
    );
  }

  const userInitial = String(currentUser.name || currentUser.email || 'W')
    .trim()
    .charAt(0)
    .toUpperCase();

  const handleSavePersonal = async (e) => {
    e.preventDefault();
    const cleanName = nameInput.trim();
    if (!cleanName) {
      onNotify?.('Full name is required.');
      return;
    }
    setSavingPersonal(true);
    try {
      await onUpdateProfile?.({ name: cleanName, phone: currentUser.phone || '' });
      setEditingPersonal(false);
    } catch (err) {
      onNotify?.(err?.message || 'Could not update name.');
    } finally {
      setSavingPersonal(false);
    }
  };

  const handleSavePhone = async (e) => {
    e.preventDefault();
    const cleanPhone = phoneInput.trim();
    const digits = cleanPhone.replace(/\D/g, '');
    if (cleanPhone && digits.length < 10) {
      onNotify?.('Please enter a valid 10-digit mobile number.');
      return;
    }
    setSavingPhone(true);
    try {
      await onUpdateProfile?.({ name: currentUser.name, phone: cleanPhone });
      setEditingPhone(false);
    } catch (err) {
      onNotify?.(err?.message || 'Could not update mobile number.');
    } finally {
      setSavingPhone(false);
    }
  };

  const handleStartVerifyEmail = async () => {
    if (!currentUser?.email || !onSendVerification) return;
    setVerifyBusy(true);
    try {
      const res = await onSendVerification(currentUser.email);
      setVerifyingEmail(true);
      setVerifyDevCode(res?.devVerificationCode || '');
      if (res?.devVerificationCode) {
        setOtpInput(res.devVerificationCode);
      }
      onNotify?.(res?.message || 'Verification code sent to your email.');
    } catch (err) {
      onNotify?.(err?.message || 'Could not send verification code.');
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleConfirmVerifyEmail = async (e) => {
    e.preventDefault();
    const cleanOtp = otpInput.replace(/\D/g, '');
    if (cleanOtp.length !== 6) {
      onNotify?.('Please enter the 6-digit verification code.');
      return;
    }
    setVerifyBusy(true);
    try {
      await onVerifyEmail?.({ email: currentUser.email, code: cleanOtp });
      setVerifyingEmail(false);
      setOtpInput('');
      setVerifyDevCode('');
    } catch (err) {
      onNotify?.(err?.message || 'Invalid verification code.');
    } finally {
      setVerifyBusy(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwordForm.password.length < 6) {
      onNotify?.('Password must be at least 6 characters.');
      return;
    }
    if (passwordForm.password !== passwordForm.confirmPassword) {
      onNotify?.('Passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await onUpdateProfile?.({
        password: passwordForm.password,
        confirmPassword: passwordForm.confirmPassword,
      });
      setPasswordForm({ password: '', confirmPassword: '' });
    } catch (err) {
      onNotify?.(err?.message || 'Could not update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleOpenNewAddress = () => {
    setEditingAddressId(null);
    setAddressForm({
      ...EMPTY_ADDRESS_FORM,
      name: currentUser.name || '',
      phone: currentUser.phone || '',
      isDefault: addresses.length === 0,
    });
    setAddressError('');
    setAddressFormOpen(true);
  };

  const handleEditAddress = (addr) => {
    const rawType = String(addr.addressType || 'HOME').trim();
    const upperType = rawType.toUpperCase();
    const isPresetHomeOrWork = upperType === 'HOME' || upperType === 'WORK';
    setEditingAddressId(addr.id);
    setAddressForm({
      name: addr.name || '',
      phone: addr.phone || '',
      pincode: addr.pincode || '',
      line1: addr.line1 || '',
      line2: addr.line2 || '',
      city: addr.city || '',
      state: addr.state || '',
      country: addr.country || 'India',
      addressType: isPresetHomeOrWork ? upperType : 'OTHER',
      customAddressLabel: isPresetHomeOrWork || upperType === 'OTHER' ? '' : rawType,
      isDefault: Boolean(addr.isDefault),
    });
    setAddressError('');
    setAddressFormOpen(true);
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    const digitsPhone = String(addressForm.phone || '').replace(/\D/g, '');
    if (!addressForm.name.trim()) {
      setAddressError('Please enter recipient full name.');
      return;
    }
    if (digitsPhone.length < 10) {
      setAddressError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!/^\d{6}$/.test(addressForm.pincode.trim())) {
      setAddressError('Please enter a valid 6-digit pincode.');
      return;
    }
    if (!addressForm.line1.trim()) {
      setAddressError('Please enter house no., building, and street address.');
      return;
    }
    if (!addressForm.city.trim() || !addressForm.state.trim()) {
      setAddressError('Please enter city and state.');
      return;
    }
    if (addressForm.addressType === 'OTHER' && !addressForm.customAddressLabel.trim()) {
      setAddressError('Please enter a custom label for Other address.');
      return;
    }

    const resolvedAddressType =
      addressForm.addressType === 'OTHER'
        ? addressForm.customAddressLabel.trim().slice(0, 30)
        : addressForm.addressType || 'HOME';

    setAddressError('');
    setSavingAddress(true);
    try {
      const payload = {
        name: addressForm.name.trim(),
        phone: addressForm.phone.trim(),
        pincode: addressForm.pincode.trim(),
        line1: addressForm.line1.trim(),
        line2: addressForm.line2.trim(),
        city: addressForm.city.trim(),
        state: addressForm.state.trim(),
        country: addressForm.country.trim() || 'India',
        addressType: resolvedAddressType,
        isDefault: Boolean(addressForm.isDefault || addresses.length === 0),
      };

      if (editingAddressId) {
        await onUpdateAddress?.(editingAddressId, payload);
      } else {
        await onCreateAddress?.(payload);
      }
      setAddressFormOpen(false);
      setEditingAddressId(null);
      setAddressForm(EMPTY_ADDRESS_FORM);
    } catch (err) {
      setAddressError(err?.message || 'Could not save address.');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleRemoveAddress = async (addressId) => {
    if (!window.confirm('Remove this saved address?')) return;
    if (String(editingAddressId) === String(addressId)) {
      setAddressFormOpen(false);
      setEditingAddressId(null);
    }
    await onDeleteAddress?.(addressId);
  };

  const handleAddUpi = async (e) => {
    e.preventDefault();
    setUpiError('');
    setSavingUpi(true);
    try {
      const next = await storeService.addSavedUpiBackend(userId, upiForm);
      setSavedUpis(next);
      setUpiForm({ upiId: '', provider: '' });
      setUpiFormOpen(false);
      onNotify?.('UPI ID saved to your account.');
    } catch (err) {
      setUpiError(err?.message || 'Could not save UPI ID.');
    } finally {
      setSavingUpi(false);
    }
  };

  const handleDeleteUpi = async (id) => {
    if (!window.confirm('Remove this saved UPI ID?')) return;
    try {
      const next = await storeService.deleteSavedUpiBackend(userId, id);
      setSavedUpis(next);
      onNotify?.('Saved UPI ID removed.');
    } catch (err) {
      onNotify?.(err?.message || 'Could not remove UPI ID.');
    }
  };

  const handleAddCard = async (e) => {
    e.preventDefault();
    setCardError('');
    setSavingCard(true);
    try {
      const next = await storeService.addSavedCardBackend(userId, cardForm);
      setSavedCards(next);
      setCardForm({ cardNumber: '', holderName: '', expiry: '', bankName: '' });
      setCardFormOpen(false);
      onNotify?.('Card saved securely (last 4 digits stored).');
    } catch (err) {
      setCardError(err?.message || 'Could not save card.');
    } finally {
      setSavingCard(false);
    }
  };

  const handleDeleteCard = async (id) => {
    if (!window.confirm('Remove this saved card?')) return;
    try {
      const next = await storeService.deleteSavedCardBackend(userId, id);
      setSavedCards(next);
      onNotify?.('Saved card removed.');
    } catch (err) {
      onNotify?.(err?.message || 'Could not remove saved card.');
    }
  };

  const getUpiBadgeLetter = (provider = '') => {
    const p = provider.toLowerCase();
    if (p.includes('google')) return 'G';
    if (p.includes('phonepe')) return 'Pe';
    if (p.includes('paytm')) return 'Pt';
    return 'UPI';
  };

  const toggleOrderStatusFilter = (key) => {
    setSelectedOrderStatuses((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const toggleOrderTimeFilter = (key) => {
    setSelectedOrderTimes((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const clearOrderFilters = () => {
    setSelectedOrderStatuses([]);
    setSelectedOrderTimes([]);
    setOrderSearchInput('');
    setOrderSearchQuery('');
  };

  const handleOrderSearchSubmit = (e) => {
    e.preventDefault();
    setOrderSearchQuery(orderSearchInput);
  };

  const handleOpenOrderDetails = async (row) => {
    setSelectedOrderRowKey(row.rowKey);
    setDeliveryDetailsOpen(false);
    setPriceDetailsOpen(true);
    setFeesExpanded(false);
    setDiscountExpanded(false);
    setOffersOpen(false);
    setShowAllUpdates(false);
    setReviewingKey(null);
    if (row.orderId && !liveTrackingMap[row.orderId]) {
      try {
        const live = await storeService.trackOrder(row.orderId);
        if (live) {
          setLiveTrackingMap((prev) => ({ ...prev, [row.orderId]: live }));
        }
      } catch {
        // Fallback to order's embedded tracking fields
      }
    }
  };

  const handleOpenInvoice = async (row) => {
    if (!row || row.statusBucket !== 'delivered') return;
    setLoadingInvoiceId(row.orderId);
    let backendInvoice = null;
    try {
      backendInvoice = await storeService.fetchOrderInvoice(row.orderId);
    } catch {
      // Fallback to client-side invoice generation when offline / backend unavailable
    } finally {
      setLoadingInvoiceId(null);
    }
    const mergedItems = Array.isArray(backendInvoice?.items)
      ? backendInvoice.items.map((bItem, idx) => {
          const localMatch =
            (row.allItems || []).find((li) => String(li.id) === String(bItem.product_id)) ||
            (row.allItems || [])[idx] ||
            {};
          return {
            ...localMatch,
            ...bItem,
            image: localMatch.image || bItem.image_url || row.image || '',
          };
        })
      : row.allItems;

    const invoiceData = backendInvoice
      ? buildInvoiceDataFromOrder(
          {
            ...row,
            ...backendInvoice,
            allItems: mergedItems,
            items: mergedItems,
          },
          currentUser
        )
      : buildInvoiceDataFromOrder(row, currentUser);
    setActiveInvoice(invoiceData);
  };

  const handleOpenReview = (row) => {
    if (reviewingKey === row.rowKey) {
      setReviewingKey(null);
      return;
    }
    setReviewingKey(row.rowKey);
    setReviewForm({ rating: 5, title: '', comment: '' });
  };

  const handleSubmitReview = async (e, row) => {
    e.preventDefault();
    if (!row.productId) return;
    setSubmittingReview(true);
    try {
      await storeService.submitProductReview({
        userId,
        productId: row.productId,
        rating: reviewForm.rating,
        title: reviewForm.title,
        comment: reviewForm.comment,
      });
      setReviewingKey(null);
      setReviewForm({ rating: 5, title: '', comment: '' });
      onNotify?.('Thank you! Your product review has been submitted.');
    } catch (err) {
      onNotify?.(err?.message || 'Could not submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleCancelOrder = async (orderId) => {
    if (!orderId || !window.confirm(`Cancel order ${orderId}?`)) return;
    setCancellingOrderId(orderId);
    try {
      await storeService.cancelAccountOrder(orderId);
      await onOrdersUpdated?.();
      onNotify?.(`Order ${orderId} has been cancelled.`);
    } catch (err) {
      onNotify?.(err?.message || 'Could not cancel order.');
    } finally {
      setCancellingOrderId(null);
    }
  };

  const getTrackingSteps = (rawStatus) => {
    const s = String(rawStatus || '').trim().toLowerCase();
    if (s.includes('cancel')) {
      return [
        { label: 'Ordered', done: true },
        { label: 'Cancelled', done: true, cancelled: true },
      ];
    }
    const stage = s.includes('deliver') ? 3 : s.includes('ship') ? 2 : s.includes('process') ? 1 : 0;
    return [
      { label: 'Ordered', done: stage >= 0 },
      { label: 'Processing', done: stage >= 1 },
      { label: 'Shipped', done: stage >= 2 },
      { label: 'Delivered', done: stage >= 3 },
    ];
  };

  const getOrderStatusCopy = (row) => {
    const dateLabel = formatOrderShortDate(row.updatedAt || row.createdAt);
    if (row.statusBucket === 'delivered') {
      return {
        dotClass: 'is-delivered',
        headline: dateLabel ? `Delivered on ${dateLabel}` : 'Delivered',
        subtitle: 'Your item has been delivered',
      };
    }
    if (row.statusBucket === 'cancelled') {
      return {
        dotClass: 'is-cancelled',
        headline: dateLabel ? `Cancelled on ${dateLabel}` : 'Cancelled',
        subtitle: 'Your order was cancelled as per your request.',
      };
    }
    if (row.statusBucket === 'returned') {
      return {
        dotClass: 'is-returned',
        headline: dateLabel ? `Returned on ${dateLabel}` : 'Returned',
        subtitle: 'Your return has been processed.',
      };
    }
    const statusWord =
      row.rawStatus.charAt(0).toUpperCase() + row.rawStatus.slice(1).toLowerCase();
    return {
      dotClass: 'is-transit',
      headline: dateLabel ? `${statusWord} • Ordered ${dateLabel}` : statusWord,
      subtitle: 'Your weave is being prepared for doorstep delivery.',
    };
  };

  if (activeSection === 'orders') {
    const selectedOrderRow = selectedOrderRowKey
      ? orderRows.find((r) => r.rowKey === selectedOrderRowKey) || null
      : null;

    if (selectedOrderRow) {
      const liveTrack = liveTrackingMap[selectedOrderRow.orderId] || null;
      const trackingHistory =
        (Array.isArray(liveTrack?.trackingHistory) && liveTrack.trackingHistory.length > 0
          ? liveTrack.trackingHistory
          : selectedOrderRow.trackingHistory) || [];

      const rawStatusLower = String(selectedOrderRow.rawStatus || '').trim().toLowerCase();
      const isCancelled = selectedOrderRow.statusBucket === 'cancelled';
      const isDelivered = selectedOrderRow.statusBucket === 'delivered';
      const confirmedDate = formatOrderTimelineDate(selectedOrderRow.createdAt);
      const updatedDate = formatOrderTimelineDate(selectedOrderRow.updatedAt || selectedOrderRow.createdAt);

      const timelineItems = isCancelled
        ? [
            {
              label: confirmedDate ? `Order Confirmed, ${confirmedDate}` : 'Order Confirmed',
              state: 'done',
            },
            {
              label: updatedDate ? `Cancelled, ${updatedDate}` : 'Cancelled',
              state: 'cancelled',
            },
          ]
        : [
            {
              label: confirmedDate ? `Order Confirmed, ${confirmedDate}` : 'Order Confirmed',
              state: 'done',
            },
            {
              label: 'Packed & Quality Checked',
              state: ['processing', 'shipped', 'delivered'].includes(rawStatusLower) ? 'done' : 'pending',
            },
            {
              label: 'Shipped',
              state: ['shipped', 'delivered'].includes(rawStatusLower) ? 'done' : 'pending',
            },
            {
              label: isDelivered && updatedDate ? `Delivered, ${updatedDate}` : 'Delivered',
              state: isDelivered ? 'done' : 'pending',
            },
          ];

      const sellingPrice = Number(selectedOrderRow.subtotal || selectedOrderRow.orderTotal || 0);
      const mrpFromItems = (selectedOrderRow.allItems || []).reduce(
        (sum, it) => sum + Number(it.mrpPrice || it.price || 0) * Number(it.qty || 1),
        0
      );
      const listingPrice = mrpFromItems > sellingPrice ? mrpFromItems : sellingPrice;
      const totalFees = Number(selectedOrderRow.shipping || 0);
      const otherDiscount = Number(selectedOrderRow.discount || 0);
      const mrpSavings = Math.max(0, listingPrice - sellingPrice);
      const totalAmount = Number(selectedOrderRow.orderTotal || Math.max(0, sellingPrice + totalFees - otherDiscount));
      const totalSavings = mrpSavings + otherDiscount;
      const thumbList = (selectedOrderRow.gallery && selectedOrderRow.gallery.length > 0
        ? selectedOrderRow.gallery
        : selectedOrderRow.image
        ? [selectedOrderRow.image]
        : []
      ).slice(0, 2);
      const isReviewOpen = reviewingKey === selectedOrderRow.rowKey;

      const statusNote = isCancelled
        ? 'Your order was cancelled as per your request.'
        : isDelivered
        ? 'Your handcrafted weave has been delivered.'
        : 'Your weave is being prepared for doorstep delivery.';

      return (
        <div className="page-view account-page-shell">
          <div className="container">
            <nav className="orders-breadcrumb" aria-label="Breadcrumb">
              <button type="button" onClick={() => onNavigate('/')}>
                Home
              </button>
              <ChevronRightIcon size={13} />
              <button type="button" onClick={() => onNavigate('/account')}>
                My Account
              </button>
              <ChevronRightIcon size={13} />
              <button type="button" onClick={() => setSelectedOrderRowKey(null)}>
                My Orders
              </button>
              <ChevronRightIcon size={13} />
              <span>{selectedOrderRow.orderId}</span>
            </nav>

            <div className="order-detail-grid">
              <div className="order-detail-main-col">
                <div className="order-detail-card">
                  <div className="order-detail-product-head">
                    <div className="order-detail-product-info">
                      <button
                        type="button"
                        className="order-detail-title-btn"
                        onClick={() =>
                          selectedOrderRow.productId &&
                          onNavigate(
                            getProductRoute({
                              id: selectedOrderRow.productId,
                              title: selectedOrderRow.title,
                            })
                          )
                        }
                      >
                        {selectedOrderRow.title}
                      </button>
                      <p className="order-detail-variant">
                        {[selectedOrderRow.color, selectedOrderRow.fabric, `Qty: ${selectedOrderRow.qty}`]
                          .filter(Boolean)
                          .join(', ')}
                      </p>
                      <p className="order-detail-seller">Seller: {selectedOrderRow.brandName}</p>
                      <div className="order-detail-price-line">
                        <strong>
                          &#8377;{Number(selectedOrderRow.displayPrice || totalAmount).toLocaleString('en-IN')}
                        </strong>
                        {(mrpSavings > 0 || otherDiscount > 0) && (
                          <span className="order-detail-offer-pill">
                            {otherDiscount > 0 ? 'Offer applied' : `${Math.round((mrpSavings / listingPrice) * 100)}% off`}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="order-detail-thumbs">
                      {thumbList.length > 0 ? (
                        thumbList.map((imgSrc, i) => (
                          <img
                            key={`${selectedOrderRow.rowKey}-thumb-${i}`}
                            src={imgSrc}
                            alt={selectedOrderRow.title}
                            className="order-detail-thumb-img"
                            onClick={() =>
                              selectedOrderRow.productId &&
                              onNavigate(
                                getProductRoute({
                                  id: selectedOrderRow.productId,
                                  title: selectedOrderRow.title,
                                })
                              )
                            }
                          />
                        ))
                      ) : (
                        <div className="orders-item-thumb-fallback" aria-hidden="true">
                          <PackageIcon size={26} />
                        </div>
                      )}
                    </div>
                  </div>

                  {selectedOrderRow.allItems.length > 1 && (
                    <div className="order-detail-extra-items">
                      <span>+{selectedOrderRow.allItems.length - 1} other item(s) in this order</span>
                    </div>
                  )}

                  <div className="order-detail-timeline-block">
                    <div className="order-detail-vtimeline">
                      {timelineItems.map((step, idx) => (
                        <div
                          key={`${step.label}-${idx}`}
                          className={`order-detail-vstep is-${step.state} ${
                            idx === timelineItems.length - 1 ? 'is-last' : ''
                          }`}
                        >
                          <span className="order-detail-vdot" aria-hidden="true">
                            {step.state === 'done' ? '✓' : step.state === 'cancelled' ? '✓' : ''}
                          </span>
                          <span className="order-detail-vlabel">{step.label}</span>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      className="order-detail-updates-btn"
                      onClick={() => setShowAllUpdates((prev) => !prev)}
                    >
                      <span>{showAllUpdates ? 'Hide Updates' : 'See All Updates'}</span>
                      <ChevronRightIcon size={14} />
                    </button>

                    {showAllUpdates && (
                      <div className="order-detail-updates-list">
                        {trackingHistory.length > 0 ? (
                          trackingHistory.map((cp, idx) => (
                            <div key={idx} className="order-detail-update-item">
                              <strong>{cp.title || cp.status}</strong>
                              <span>
                                {[cp.location, formatOrderTimelineDate(cp.timestamp)]
                                  .filter(Boolean)
                                  .join(' • ')}
                              </span>
                              {cp.note && <p>{cp.note}</p>}
                            </div>
                          ))
                        ) : (
                          <p className="order-detail-update-empty">
                            Order #{selectedOrderRow.orderId} • Status: {selectedOrderRow.rawStatus}
                          </p>
                        )}
                      </div>
                    )}

                    <p className="order-detail-status-note">{statusNote}</p>

                    {['pending', 'processing'].includes(rawStatusLower) && (
                      <div className="order-detail-cancel-row">
                        <button
                          type="button"
                          className="orders-cancel-btn"
                          disabled={cancellingOrderId === selectedOrderRow.orderId}
                          onClick={() => handleCancelOrder(selectedOrderRow.orderId)}
                        >
                          {cancellingOrderId === selectedOrderRow.orderId
                            ? 'Cancelling...'
                            : 'Cancel Order'}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="order-detail-chat-bar">
                    <button
                      type="button"
                      className="order-detail-chat-btn"
                      onClick={() => onNavigate('/contact')}
                    >
                      <svg
                        width="17"
                        height="17"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                      </svg>
                      <span>Chat with us</span>
                    </button>
                    {isDelivered && (
                      <button
                        type="button"
                        className="order-detail-invoice-btn"
                        disabled={loadingInvoiceId === selectedOrderRow.orderId}
                        onClick={() => handleOpenInvoice(selectedOrderRow)}
                      >
                        <svg
                          width="15"
                          height="15"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <path d="M14 2v6h6" />
                          <path d="M12 18v-6" />
                          <path d="m9 15 3 3 3-3" />
                        </svg>
                        <span>
                          {loadingInvoiceId === selectedOrderRow.orderId
                            ? 'Generating Invoice...'
                            : 'Download Invoice'}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="orders-track-link-btn"
                      onClick={() =>
                        onNavigate(`/track-order/${encodeURIComponent(selectedOrderRow.orderId)}`)
                      }
                    >
                      <TruckIcon size={15} />
                      <span>Track Order</span>
                    </button>
                  </div>
                </div>

                <div className="order-detail-rate-card">
                  <h3>Rate your experience</h3>
                  <button
                    type="button"
                    className="order-detail-rate-row"
                    onClick={() => handleOpenReview(selectedOrderRow)}
                  >
                    <span className="order-detail-rate-left">
                      <StarIcon size={16} filled={isReviewOpen} />
                      <span>
                        {isCancelled
                          ? 'How was your cancellation experience?'
                          : 'How was your experience with this weave?'}
                      </span>
                    </span>
                    <ChevronRightIcon size={15} />
                  </button>

                  {isReviewOpen && (
                    <form
                      className="orders-review-box"
                      onSubmit={(e) => handleSubmitReview(e, selectedOrderRow)}
                    >
                      <div className="orders-review-stars">
                        <span>Your Rating:</span>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            className={`orders-star-btn ${
                              star <= reviewForm.rating ? 'is-active' : ''
                            }`}
                            aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                            onClick={() =>
                              setReviewForm((p) => ({ ...p, rating: star }))
                            }
                          >
                            <StarIcon size={17} filled={star <= reviewForm.rating} />
                          </button>
                        ))}
                      </div>
                      <div className="orders-review-inputs">
                        <input
                          type="text"
                          placeholder="Review title (optional)"
                          value={reviewForm.title}
                          onChange={(e) =>
                            setReviewForm((p) => ({ ...p, title: e.target.value }))
                          }
                        />
                        <textarea
                          rows={2}
                          placeholder="Share your experience..."
                          value={reviewForm.comment}
                          onChange={(e) =>
                            setReviewForm((p) => ({ ...p, comment: e.target.value }))
                          }
                        />
                      </div>
                      <div className="orders-review-actions">
                        <button
                          type="submit"
                          className="btn-primary-espresso"
                          disabled={submittingReview}
                        >
                          {submittingReview ? 'Submitting...' : 'Submit Review'}
                        </button>
                        <button
                          type="button"
                          className="btn-link-underline"
                          onClick={() => setReviewingKey(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>

              <aside className="order-detail-side-col" aria-label="Order delivery and price details">
                <div className="order-side-card">
                  <button
                    type="button"
                    className="order-side-accordion-head"
                    aria-expanded={deliveryDetailsOpen}
                    onClick={() => setDeliveryDetailsOpen((v) => !v)}
                  >
                    <span>Delivery details</span>
                    <span className={`order-chevron-box ${deliveryDetailsOpen ? 'is-open' : ''}`}>
                      <ChevronRightIcon size={14} />
                    </span>
                  </button>
                  {deliveryDetailsOpen && (
                    <div className="order-side-accordion-body">
                      <p className="order-delivery-name">
                        {currentUser?.name || 'Customer'}
                        {currentUser?.phone ? ` • ${currentUser.phone}` : ''}
                      </p>
                      <p className="order-delivery-address">
                        {liveTrack?.shippingAddress ||
                          selectedOrderRow.shippingAddress ||
                          'Saved shipping address'}
                      </p>
                      <div className="order-delivery-meta">
                        <span>
                          Courier: {liveTrack?.courierPartner || selectedOrderRow.courierPartner}
                        </span>
                        {(liveTrack?.trackingNumber || selectedOrderRow.trackingNumber) && (
                          <span>
                            Tracking #: {liveTrack?.trackingNumber || selectedOrderRow.trackingNumber}
                          </span>
                        )}
                        {(liveTrack?.estimatedDelivery || selectedOrderRow.estimatedDelivery) && (
                          <span>
                            Est. Delivery:{' '}
                            {formatOrderTimelineDate(
                              liveTrack?.estimatedDelivery || selectedOrderRow.estimatedDelivery
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="order-side-card">
                  <button
                    type="button"
                    className="order-side-accordion-head"
                    aria-expanded={priceDetailsOpen}
                    onClick={() => setPriceDetailsOpen((v) => !v)}
                  >
                    <span>Price details</span>
                    <span className={`order-chevron-box ${priceDetailsOpen ? 'is-open' : ''}`}>
                      <ChevronRightIcon size={14} />
                    </span>
                  </button>

                  {priceDetailsOpen && (
                    <div className="order-price-box">
                      <div className="order-price-row">
                        <span>Listing price</span>
                        <span className={listingPrice > sellingPrice ? 'is-strike' : ''}>
                          &#8377;{listingPrice.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className="order-price-row">
                        <span className="order-price-label-with-info">
                          <span>Selling price</span>
                          <span
                            className="order-info-dot"
                            title="Item price before shipping and extra order discounts"
                          >
                            i
                          </span>
                        </span>
                        <span>&#8377;{sellingPrice.toLocaleString('en-IN')}</span>
                      </div>

                      <div className="order-price-row-group">
                        <button
                          type="button"
                          className="order-price-row order-price-toggle-row"
                          onClick={() => setFeesExpanded((v) => !v)}
                        >
                          <span className="order-price-label-with-info">
                            <span>Total fees</span>
                            <span className={`order-inline-caret ${feesExpanded ? 'is-open' : ''}`}>
                              &#9662;
                            </span>
                          </span>
                          <span>&#8377;{totalFees.toLocaleString('en-IN')}</span>
                        </button>
                        {feesExpanded && (
                          <div className="order-price-subrow">
                            <span>Shipping &amp; Handling</span>
                            <span>
                              {totalFees === 0 ? 'FREE' : `₹${totalFees.toLocaleString('en-IN')}`}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="order-price-row-group">
                        <button
                          type="button"
                          className="order-price-row order-price-toggle-row"
                          onClick={() => setDiscountExpanded((v) => !v)}
                        >
                          <span className="order-price-label-with-info">
                            <span>Other discount</span>
                            <span
                              className={`order-inline-caret ${discountExpanded ? 'is-open' : ''}`}
                            >
                              &#9662;
                            </span>
                          </span>
                          <span className={otherDiscount > 0 ? 'is-discount-green' : ''}>
                            {otherDiscount > 0
                              ? `-₹${otherDiscount.toLocaleString('en-IN')}`
                              : '₹0'}
                          </span>
                        </button>
                        {discountExpanded && (
                          <div className="order-price-subrow">
                            <span>Order / Coupon Discount</span>
                            <span className={otherDiscount > 0 ? 'is-discount-green' : ''}>
                              {otherDiscount > 0
                                ? `-₹${otherDiscount.toLocaleString('en-IN')}`
                                : '₹0'}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="order-price-total-row">
                        <span>Total amount</span>
                        <strong>&#8377;{totalAmount.toLocaleString('en-IN')}</strong>
                      </div>

                      <div className="order-paid-by-box">
                        <span>Paid By</span>
                        <span className="order-paid-by-method">
                          <WalletIcon size={15} />
                          <span>
                            {formatPaymentMethodLabel(selectedOrderRow.paymentMethod)}
                            {selectedOrderRow.razorpayPaymentId
                              ? ` • ID: ${selectedOrderRow.razorpayPaymentId}`
                              : ''}
                          </span>
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="order-offers-earned-wrap">
                    <button
                      type="button"
                      className="order-offers-earned-btn"
                      aria-expanded={offersOpen}
                      onClick={() => setOffersOpen((v) => !v)}
                    >
                      <span className="order-offers-earned-left">
                        <svg
                          width="15"
                          height="15"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                          <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                          <path d="M4 22h16" />
                          <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
                          <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
                          <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
                        </svg>
                        <span>Offers earned</span>
                      </span>
                      <span className={`order-inline-caret ${offersOpen ? 'is-open' : ''}`}>
                        &#9662;
                      </span>
                    </button>
                    {offersOpen && (
                      <div className="order-offers-earned-body">
                        {totalSavings > 0 ? (
                          <p>
                            You saved <strong>&#8377;{totalSavings.toLocaleString('en-IN')}</strong> on
                            this order{totalFees === 0 ? ' + Free Shipping!' : '.'}
                          </p>
                        ) : totalFees === 0 ? (
                          <p>Free Shipping unlocked on this order.</p>
                        ) : (
                          <p>No extra promotional offers applied on this order.</p>
                        )}
                      </div>
                    )}
                  </div>

                  {isDelivered && (
                    <button
                      type="button"
                      className="btn-primary-espresso order-side-invoice-btn"
                      disabled={loadingInvoiceId === selectedOrderRow.orderId}
                      onClick={() => handleOpenInvoice(selectedOrderRow)}
                    >
                      {loadingInvoiceId === selectedOrderRow.orderId
                        ? 'Generating Invoice...'
                        : 'Download Invoice'}
                    </button>
                  )}
                </div>
              </aside>
            </div>
          </div>
          <InvoiceModal invoice={activeInvoice} onClose={() => setActiveInvoice(null)} />
        </div>
      );
    }

    const hasActiveOrderFilters =
      selectedOrderStatuses.length > 0 ||
      selectedOrderTimes.length > 0 ||
      Boolean(orderSearchQuery.trim());

    return (
      <div className="page-view account-page-shell">
        <div className="container">
          <nav className="orders-breadcrumb" aria-label="Breadcrumb">
            <button type="button" onClick={() => onNavigate('/')}>
              Home
            </button>
            <ChevronRightIcon size={13} />
            <button type="button" onClick={() => onNavigate('/account')}>
              My Account
            </button>
            <ChevronRightIcon size={13} />
            <span>My Orders</span>
          </nav>

          <div className="orders-page-grid">
            <aside className="orders-filters-card" aria-label="Order filters">
              <div className="orders-filters-head">
                <h2>Filters</h2>
                {hasActiveOrderFilters && (
                  <button
                    type="button"
                    className="orders-clear-filters-btn"
                    onClick={clearOrderFilters}
                  >
                    Clear all
                  </button>
                )}
              </div>

              <div className="orders-filter-group">
                <h3>ORDER STATUS</h3>
                <div className="orders-checkbox-list">
                  {ORDER_STATUS_FILTERS.map((opt) => (
                    <label key={opt.key} className="orders-checkbox-item">
                      <input
                        type="checkbox"
                        checked={selectedOrderStatuses.includes(opt.key)}
                        onChange={() => toggleOrderStatusFilter(opt.key)}
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="orders-filter-group">
                <h3>ORDER TIME</h3>
                <div className="orders-checkbox-list">
                  {orderTimeFilters.map((opt) => (
                    <label key={opt.key} className="orders-checkbox-item">
                      <input
                        type="checkbox"
                        checked={selectedOrderTimes.includes(opt.key)}
                        onChange={() => toggleOrderTimeFilter(opt.key)}
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </aside>

            <section className="orders-main-col">
              <form className="orders-search-bar" onSubmit={handleOrderSearchSubmit}>
                <input
                  type="search"
                  className="orders-search-input"
                  placeholder="Search your orders here"
                  value={orderSearchInput}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setOrderSearchInput(nextVal);
                    setOrderSearchQuery(nextVal);
                  }}
                />
                <button type="submit" className="orders-search-btn">
                  <SearchIcon size={16} />
                  <span>Search Orders</span>
                </button>
              </form>

              {filteredOrderRows.length === 0 ? (
                <div className="orders-empty-card">
                  <p>
                    {orders.length === 0
                      ? 'No orders placed yet. Your checkout orders will appear here automatically.'
                      : 'No orders match the selected filters or search.'}
                  </p>
                  {hasActiveOrderFilters ? (
                    <button
                      type="button"
                      className="btn-outline-espresso"
                      onClick={clearOrderFilters}
                    >
                      Clear Filters
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-primary-espresso"
                      onClick={() => onNavigate('/collections')}
                    >
                      Explore Weaves
                    </button>
                  )}
                </div>
              ) : (
                <div className="orders-list-stack">
                  {filteredOrderRows.map((row) => {
                    const statusCopy = getOrderStatusCopy(row);
                    const isReviewOpen = reviewingKey === row.rowKey;
                    return (
                      <article
                        key={row.rowKey}
                        className="orders-item-card is-clickable"
                        onClick={() => handleOpenOrderDetails(row)}
                      >
                        <div className="orders-item-row">
                          <div className="orders-item-media">
                            {row.image ? (
                              <img
                                src={row.image}
                                alt={row.title}
                                className="orders-item-thumb"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (row.productId) {
                                    onNavigate(
                                      getProductRoute({ id: row.productId, title: row.title })
                                    );
                                  }
                                }}
                              />
                            ) : (
                              <div className="orders-item-thumb-fallback" aria-hidden="true">
                                <PackageIcon size={24} />
                              </div>
                            )}
                          </div>

                          <div className="orders-item-details">
                            <button
                              type="button"
                              className="orders-item-title-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenOrderDetails(row);
                              }}
                            >
                              {row.title}
                            </button>
                            <p className="orders-item-meta">
                              {row.color && <span>Color: {row.color}</span>}
                              {row.fabric && <span>Fabric: {row.fabric}</span>}
                              <span>Qty: {row.qty}</span>
                              <span>Order #{row.orderId}</span>
                            </p>
                          </div>

                          <div className="orders-item-price">
                            &#8377;{Number(row.displayPrice || 0).toLocaleString('en-IN')}
                          </div>

                          <div className="orders-item-status-col">
                            <div className="orders-status-headline">
                              <span
                                className={`orders-status-dot ${statusCopy.dotClass}`}
                                aria-hidden="true"
                              />
                              <strong>{statusCopy.headline}</strong>
                            </div>
                            <p className="orders-status-sub">{statusCopy.subtitle}</p>
                            <div
                              className="orders-card-links-row"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                className="orders-track-link-btn"
                                onClick={() =>
                                  onNavigate(`/track-order/${encodeURIComponent(row.orderId)}`)
                                }
                              >
                                <TruckIcon size={14} />
                                <span>Track Order</span>
                              </button>
                              {row.statusBucket === 'delivered' && (
                                <button
                                  type="button"
                                  className="order-detail-invoice-btn"
                                  disabled={loadingInvoiceId === row.orderId}
                                  onClick={() => handleOpenInvoice(row)}
                                >
                                  {loadingInvoiceId === row.orderId
                                    ? 'Generating...'
                                    : 'Download Invoice'}
                                </button>
                              )}
                              {row.statusBucket === 'delivered' && row.productId && (
                                <button
                                  type="button"
                                  className="orders-rate-btn"
                                  onClick={() => handleOpenReview(row)}
                                >
                                  <StarIcon size={14} filled />
                                  <span>Rate &amp; Review Product</span>
                                </button>
                              )}
                              <button
                                type="button"
                                className="orders-detail-toggle-btn"
                                onClick={() => handleOpenOrderDetails(row)}
                              >
                                Price &amp; Order Details
                              </button>
                            </div>
                          </div>
                        </div>

                        {expandedOrderKey === row.rowKey && (
                          <div className="orders-detail-drawer">
                            <div className="orders-timeline">
                              {getTrackingSteps(row.rawStatus).map((step) => (
                                <div
                                  key={step.label}
                                  className={`orders-timeline-step ${step.done ? 'is-done' : ''} ${
                                    step.cancelled ? 'is-cancelled' : ''
                                  }`}
                                >
                                  <span className="orders-timeline-dot" aria-hidden="true" />
                                  <span>{step.label}</span>
                                </div>
                              ))}
                            </div>

                            <div className="orders-detail-grid">
                              <div>
                                <strong>Delivery Address</strong>
                                <p>{row.shippingAddress || 'Saved shipping address'}</p>
                              </div>
                              <div>
                                <strong>Payment &amp; Price Breakdown</strong>
                                <p>
                                  Method: {String(row.paymentMethod || 'COD').toUpperCase()} ({row.paymentStatus})
                                  <br />
                                  Subtotal: &#8377;{row.subtotal.toLocaleString('en-IN')} &bull; Shipping: &#8377;{row.shipping.toLocaleString('en-IN')} &bull; Total: <strong>&#8377;{row.orderTotal.toLocaleString('en-IN')}</strong>
                                </p>
                              </div>
                            </div>

                            {['pending', 'processing'].includes(
                              String(row.rawStatus || '').trim().toLowerCase()
                            ) && (
                              <div className="orders-detail-actions">
                                <button
                                  type="button"
                                  className="orders-cancel-btn"
                                  disabled={cancellingOrderId === row.orderId}
                                  onClick={() => handleCancelOrder(row.orderId)}
                                >
                                  {cancellingOrderId === row.orderId
                                    ? 'Cancelling...'
                                    : 'Cancel Order'}
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        {isReviewOpen && (
                          <form
                            className="orders-review-box"
                            onSubmit={(e) => handleSubmitReview(e, row)}
                          >
                            <div className="orders-review-stars">
                              <span>Your Rating:</span>
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  key={star}
                                  type="button"
                                  className={`orders-star-btn ${
                                    star <= reviewForm.rating ? 'is-active' : ''
                                  }`}
                                  aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                                  onClick={() =>
                                    setReviewForm((p) => ({ ...p, rating: star }))
                                  }
                                >
                                  <StarIcon size={17} filled={star <= reviewForm.rating} />
                                </button>
                              ))}
                            </div>
                            <div className="orders-review-inputs">
                              <input
                                type="text"
                                placeholder="Review title (optional)"
                                value={reviewForm.title}
                                onChange={(e) =>
                                  setReviewForm((p) => ({ ...p, title: e.target.value }))
                                }
                              />
                              <textarea
                                rows={2}
                                placeholder="Share your experience with this weave..."
                                value={reviewForm.comment}
                                onChange={(e) =>
                                  setReviewForm((p) => ({ ...p, comment: e.target.value }))
                                }
                              />
                            </div>
                            <div className="orders-review-actions">
                              <button
                                type="submit"
                                className="btn-primary-espresso"
                                disabled={submittingReview}
                              >
                                {submittingReview ? 'Submitting...' : 'Submit Review'}
                              </button>
                              <button
                                type="button"
                                className="btn-link-underline"
                                onClick={() => setReviewingKey(null)}
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
        <InvoiceModal invoice={activeInvoice} onClose={() => setActiveInvoice(null)} />
      </div>
    );
  }

  return (
    <div className="page-view account-page-shell">
      <div className="container account-layout-grid">
        <aside className="account-sidebar" aria-label="Account navigation">
          <div className="account-hello-card">
            <div className="account-avatar" aria-hidden="true">
              {userInitial}
            </div>
            <div className="account-hello-copy">
              {/* <span>Hello,</span> */}
              <strong>Hello {currentUser.name}</strong>
            </div>
          </div>

          <nav className="account-nav-card">
            <button
              type="button"
              className={`account-nav-group-link ${activeSection === 'orders' ? 'is-active' : ''}`}
              onClick={() => onNavigate('/account/orders')}
            >
              <span className="account-nav-group-title">
                <PackageIcon size={17} />
                <span>MY ORDERS</span>
              </span>
              <ChevronRightIcon size={15} />
            </button>

            <div className="account-nav-section">
              <div className="account-nav-section-head">
                <UserIcon size={17} />
                <span>ACCOUNT SETTINGS</span>
              </div>
              <button
                type="button"
                className={`account-nav-sublink ${activeSection === 'profile' ? 'is-active' : ''}`}
                onClick={() => onNavigate('/account')}
              >
                Profile Information
              </button>
              <button
                type="button"
                className={`account-nav-sublink ${activeSection === 'addresses' ? 'is-active' : ''}`}
                onClick={() => onNavigate('/account/addresses')}
              >
                Manage Addresses
              </button>
              <button
                type="button"
                className={`account-nav-sublink ${activeSection === 'security' ? 'is-active' : ''}`}
                onClick={() => onNavigate('/account/security')}
              >
                Security &amp; Password
              </button>
            </div>

            <div className="account-nav-section">
              <div className="account-nav-section-head">
                <WalletIcon size={17} />
                <span>PAYMENTS</span>
              </div>
              <button
                type="button"
                className={`account-nav-sublink ${activeSection === 'upi' ? 'is-active' : ''}`}
                onClick={() => onNavigate('/account/upi')}
              >
                <span>Saved UPI</span>
                {savedUpis.length > 0 && (
                  <span className="account-nav-count">{savedUpis.length}</span>
                )}
              </button>
              <button
                type="button"
                className={`account-nav-sublink ${activeSection === 'cards' ? 'is-active' : ''}`}
                onClick={() => onNavigate('/account/cards')}
              >
                <span>Saved Cards</span>
                {savedCards.length > 0 && (
                  <span className="account-nav-count">{savedCards.length}</span>
                )}
              </button>
            </div>

            <div className="account-nav-section">
              <div className="account-nav-section-head">
                <HeartIcon size={17} />
                <span>MY STUFF</span>
              </div>
              <button
                type="button"
                className="account-nav-sublink"
                onClick={() => onNavigate('/wishlist')}
              >
                <span>My Wishlist</span>
                {wishlistCount > 0 && <span className="account-nav-count">{wishlistCount}</span>}
              </button>
              <button
                type="button"
                className="account-nav-sublink"
                onClick={() => onNavigate('/cart')}
              >
                <span>Shopping Bag</span>
                {bagCount > 0 && <span className="account-nav-count">{bagCount}</span>}
              </button>
              {isAdminUser(currentUser) && (
                <button
                  type="button"
                  className="account-nav-sublink account-nav-admin-link"
                  onClick={() => onNavigate('/admin')}
                >
                  <ShieldCheckIcon size={15} />
                  <span>Admin Panel</span>
                </button>
              )}
            </div>

            <button type="button" className="account-nav-logout" onClick={onLogout}>
              <LogoutIcon size={17} />
              <span>Logout</span>
            </button>
          </nav>
        </aside>

        <section className="account-main-card">
          {activeSection === 'profile' && (
            <div className="account-profile-sections">
              <div className="account-field-block">
                <div className="account-section-head-row">
                  <h2>Personal Information</h2>
                  <button
                    type="button"
                    className="account-inline-edit-btn"
                    onClick={() => {
                      setNameInput(currentUser.name || '');
                      setEditingPersonal((prev) => !prev);
                    }}
                  >
                    {editingPersonal ? 'Cancel' : 'Edit'}
                  </button>
                </div>

                <form className="account-inline-form" onSubmit={handleSavePersonal}>
                  <div className="account-readonly-row">
                    <div className="account-input-wrap">
                      <label htmlFor="acc-full-name" className="sr-only">
                        Full Name
                      </label>
                      <input
                        id="acc-full-name"
                        type="text"
                        className="account-box-input"
                        value={nameInput}
                        disabled={!editingPersonal}
                        onChange={(e) => setNameInput(e.target.value)}
                        placeholder="Full Name"
                      />
                    </div>
                    <div className="account-input-wrap">
                      <label htmlFor="acc-role" className="sr-only">
                        Account Role
                      </label>
                      <input
                        id="acc-role"
                        type="text"
                        className="account-box-input"
                        value={`Account Type: ${isAdminUser(currentUser) ? 'Admin' : 'Customer'}`}
                        disabled
                      />
                    </div>
                  </div>
                  {editingPersonal && (
                    <div className="account-save-row">
                      <button
                        type="submit"
                        className="btn-primary-espresso"
                        disabled={savingPersonal}
                      >
                        {savingPersonal ? 'Saving...' : 'Save'}
                      </button>
                    </div>
                  )}
                </form>
              </div>

              <div className="account-field-block">
                <div className="account-section-head-row">
                  <h2>Email Address</h2>
                </div>

                <div className="account-readonly-row">
                  <div className="account-input-wrap">
                    <label htmlFor="acc-email" className="sr-only">
                      Email Address
                    </label>
                    <input
                      id="acc-email"
                      type="email"
                      className="account-box-input"
                      value={currentUser.email || ''}
                      disabled
                    />
                  </div>
                </div>
              </div>

              <div className="account-field-block">
                <div className="account-section-head-row">
                  <h2>Mobile Number</h2>
                  <button
                    type="button"
                    className="account-inline-edit-btn"
                    onClick={() => {
                      setPhoneInput(currentUser.phone || '');
                      setEditingPhone((prev) => !prev);
                    }}
                  >
                    {editingPhone ? 'Cancel' : 'Edit'}
                  </button>
                </div>

                <form className="account-inline-form" onSubmit={handleSavePhone}>
                  <div className="account-readonly-row">
                    <div className="account-input-wrap">
                      <label htmlFor="acc-phone" className="sr-only">
                        Mobile Number
                      </label>
                      <input
                        id="acc-phone"
                        type="tel"
                        className="account-box-input"
                        value={phoneInput}
                        disabled={!editingPhone}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        placeholder="+91 98765 43210"
                      />
                    </div>
                  </div>
                  {editingPhone && (
                    <div className="account-save-row">
                      <button type="submit" className="btn-primary-espresso" disabled={savingPhone}>
                        {savingPhone ? 'Saving...' : 'Save'}
                      </button>
                    </div>
                  )}
                </form>
              </div>

              <div className="account-profile-summary-strip">
                <button
                  type="button"
                  className="account-summary-tile"
                  onClick={() => onNavigate('/account/orders')}
                >
                  <strong>{orders.length}</strong>
                  <span>Orders Placed</span>
                </button>
                <button
                  type="button"
                  className="account-summary-tile"
                  onClick={() => onNavigate('/account/addresses')}
                >
                  <strong>{addresses.length}</strong>
                  <span>Saved Addresses</span>
                </button>
                <button
                  type="button"
                  className="account-summary-tile"
                  onClick={() => onNavigate('/wishlist')}
                >
                  <strong>{wishlistCount}</strong>
                  <span>Wishlist Pieces</span>
                </button>
              </div>
            </div>
          )}

          {activeSection === 'addresses' && (
            <div className="account-section-panel">
              <div className="account-panel-header">
                <div>
                  <h2>Manage Addresses</h2>
                  <p>Add or update delivery addresses synced with your WeaveNest checkout.</p>
                </div>
                <button
                  type="button"
                  className="btn-outline-espresso"
                  onClick={handleOpenNewAddress}
                >
                  + Add New Address
                </button>
              </div>

              {addressFormOpen && (
                <form className="account-address-form" onSubmit={handleSaveAddress}>
                  <div className="account-section-head-row">
                    <h3>{editingAddressId ? 'Edit Address' : 'Add a New Address'}</h3>
                    <button
                      type="button"
                      className="btn-link-underline"
                      onClick={() => {
                        setAddressFormOpen(false);
                        setEditingAddressId(null);
                      }}
                    >
                      Cancel
                    </button>
                  </div>

                  {addressError && (
                    <p className="auth-error-msg" role="alert">
                      {addressError}
                    </p>
                  )}

                  <div className="account-address-grid">
                    <div className="auth-field">
                      <label htmlFor="addr-name">Recipient Name *</label>
                      <input
                        id="addr-name"
                        type="text"
                        value={addressForm.name}
                        onChange={(e) => setAddressForm((p) => ({ ...p, name: e.target.value }))}
                      />
                    </div>
                    <div className="auth-field">
                      <label htmlFor="addr-phone">Mobile Number *</label>
                      <input
                        id="addr-phone"
                        type="tel"
                        value={addressForm.phone}
                        onChange={(e) => setAddressForm((p) => ({ ...p, phone: e.target.value }))}
                      />
                    </div>
                    <div className="auth-field">
                      <label htmlFor="addr-pin">Pincode (6 digits) *</label>
                      <input
                        id="addr-pin"
                        type="text"
                        maxLength={6}
                        inputMode="numeric"
                        value={addressForm.pincode}
                        onChange={(e) =>
                          setAddressForm((p) => ({
                            ...p,
                            pincode: e.target.value.replace(/\D/g, ''),
                          }))
                        }
                      />
                    </div>
                    <div className="auth-field account-field-full">
                      <span className="account-field-label">Address Type *</span>
                      <div className="account-address-type-pills" role="radiogroup" aria-label="Address Type">
                        {ADDRESS_TYPE_OPTIONS.map((opt) => {
                          const isSelected = addressForm.addressType === opt.code;
                          return (
                            <label
                              key={opt.code}
                              className={`account-address-type-pill ${isSelected ? 'is-selected' : ''}`}
                            >
                              <input
                                type="radio"
                                name="account-address-type"
                                value={opt.code}
                                checked={isSelected}
                                onChange={() =>
                                  setAddressForm((p) => ({
                                    ...p,
                                    addressType: opt.code,
                                    customAddressLabel: opt.code === 'OTHER' ? p.customAddressLabel : '',
                                  }))
                                }
                              />
                              <span>{opt.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                    {addressForm.addressType === 'OTHER' && (
                      <div className="auth-field account-field-full">
                        <label htmlFor="addr-custom-label">Custom Address Label *</label>
                        <input
                          id="addr-custom-label"
                          type="text"
                          maxLength={30}
                          placeholder="e.g. Parents Home, Friend's Place, Studio, Hostel"
                          value={addressForm.customAddressLabel}
                          onChange={(e) =>
                            setAddressForm((p) => ({ ...p, customAddressLabel: e.target.value }))
                          }
                        />
                      </div>
                    )}
                    <div className="auth-field account-field-full">
                      <label htmlFor="addr-line1">Flat, House no., Building, Street *</label>
                      <input
                        id="addr-line1"
                        type="text"
                        value={addressForm.line1}
                        onChange={(e) => setAddressForm((p) => ({ ...p, line1: e.target.value }))}
                      />
                    </div>
                    <div className="auth-field account-field-full">
                      <label htmlFor="addr-line2">Area, Colony, Landmark (Optional)</label>
                      <input
                        id="addr-line2"
                        type="text"
                        value={addressForm.line2}
                        onChange={(e) => setAddressForm((p) => ({ ...p, line2: e.target.value }))}
                      />
                    </div>
                    <div className="auth-field">
                      <label htmlFor="addr-city">City / Town *</label>
                      <input
                        id="addr-city"
                        type="text"
                        value={addressForm.city}
                        onChange={(e) => setAddressForm((p) => ({ ...p, city: e.target.value }))}
                      />
                    </div>
                    <div className="auth-field">
                      <label htmlFor="addr-state">State *</label>
                      <input
                        id="addr-state"
                        type="text"
                        value={addressForm.state}
                        onChange={(e) => setAddressForm((p) => ({ ...p, state: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div className="account-address-form-foot">
                    <label className="admin-checkbox-label">
                      <input
                        type="checkbox"
                        checked={addressForm.isDefault}
                        onChange={(e) =>
                          setAddressForm((p) => ({ ...p, isDefault: e.target.checked }))
                        }
                      />
                      <span>Set as default delivery address</span>
                    </label>
                    <button
                      type="submit"
                      className="btn-primary-espresso"
                      disabled={savingAddress}
                    >
                      {savingAddress ? 'Saving...' : editingAddressId ? 'Update Address' : 'Save Address'}
                    </button>
                  </div>
                </form>
              )}

              {addresses.length === 0 ? (
                <div className="account-empty-box">
                  <p>No saved delivery addresses yet.</p>
                </div>
              ) : (
                <div className="account-addresses-list">
                  {addresses.map((addr) => (
                    <article key={addr.id} className="account-address-card">
                      <div className="account-address-card-top">
                        <div className="account-address-badges">
                          <span className="address-type-badge">{addr.addressType || 'HOME'}</span>
                          {addr.isDefault && <span className="account-default-badge">Default</span>}
                        </div>
                        <div className="account-address-actions">
                          <button
                            type="button"
                            className="admin-row-action-btn"
                            aria-label="Edit address"
                            onClick={() => handleEditAddress(addr)}
                          >
                            <EditIcon size={15} />
                          </button>
                          <button
                            type="button"
                            className="admin-row-delete-btn"
                            aria-label="Delete address"
                            onClick={() => handleRemoveAddress(addr.id)}
                          >
                            <TrashIcon size={15} />
                          </button>
                        </div>
                      </div>
                      <p className="account-address-recipient">
                        <strong>{addr.name || currentUser.name}</strong>
                        {addr.phone ? ` • ${addr.phone}` : ''}
                      </p>
                      <p className="account-address-lines">
                        {[addr.line1, addr.line2, addr.city, addr.state].filter(Boolean).join(', ')}
                        {addr.pincode ? ` – ${addr.pincode}` : ''}
                        {addr.country ? `, ${addr.country}` : ''}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeSection === 'security' && (
            <div className="account-section-panel">
              <div className="account-panel-header">
                <div>
                  <h2>Security &amp; Password</h2>
                  <p>Manage your password and email verification status.</p>
                </div>
              </div>

              <div className="account-field-block">
                <div className="account-section-head-row">
                  <h3>Email Verification</h3>
                  {currentUser.isEmailVerified ? (
                    <span className="account-verify-badge is-verified">Verified</span>
                  ) : (
                    <button
                      type="button"
                      className="btn-outline-espresso"
                      disabled={verifyBusy}
                      onClick={handleStartVerifyEmail}
                    >
                      {verifyBusy ? 'Sending...' : 'Verify Email Now'}
                    </button>
                  )}
                </div>
                <p className="account-muted-note">
                  Account email: <strong>{currentUser.email}</strong>
                </p>

                {!currentUser.isEmailVerified && verifyingEmail && (
                  <form className="account-verify-box" onSubmit={handleConfirmVerifyEmail}>
                    <div>
                      <strong>Enter 6-digit OTP sent to {currentUser.email}</strong>
                      {verifyDevCode && (
                        <p className="account-verify-dev-hint">
                          Dev preview code: <strong>{verifyDevCode}</strong>
                        </p>
                      )}
                    </div>
                    <div className="account-verify-controls">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="6-digit OTP"
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                      />
                      <button type="submit" className="btn-primary-espresso" disabled={verifyBusy}>
                        {verifyBusy ? 'Checking...' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        className="btn-link-underline"
                        disabled={verifyBusy}
                        onClick={handleStartVerifyEmail}
                      >
                        Resend
                      </button>
                    </div>
                  </form>
                )}
              </div>

              <form className="account-password-form" onSubmit={handlePasswordSubmit}>
                <h3>Update Password</h3>
                <div className="account-address-grid">
                  <div className="auth-field">
                    <label htmlFor="acc-new-pwd">New Password *</label>
                    <input
                      id="acc-new-pwd"
                      type="password"
                      placeholder="At least 6 characters"
                      value={passwordForm.password}
                      onChange={(e) =>
                        setPasswordForm((p) => ({ ...p, password: e.target.value }))
                      }
                    />
                  </div>
                  <div className="auth-field">
                    <label htmlFor="acc-confirm-pwd">Confirm New Password *</label>
                    <input
                      id="acc-confirm-pwd"
                      type="password"
                      placeholder="Re-enter new password"
                      value={passwordForm.confirmPassword}
                      onChange={(e) =>
                        setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))
                      }
                    />
                  </div>
                </div>
                <button type="submit" className="btn-primary-espresso" disabled={savingPassword}>
                  {savingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            </div>
          )}

          {activeSection === 'upi' && (
            <div className="account-section-panel">
              <div className="account-panel-header">
                <div>
                  <h2>Manage Saved UPI</h2>
                  <p>Save your UPI IDs for faster, one-tap checkout on The Weavenest.</p>
                </div>
                <button
                  type="button"
                  className="btn-outline-espresso"
                  onClick={() => {
                    setUpiError('');
                    setUpiFormOpen((prev) => !prev);
                  }}
                >
                  {upiFormOpen ? 'Cancel' : '+ Add New UPI'}
                </button>
              </div>

              {upiFormOpen && (
                <form className="account-address-form" onSubmit={handleAddUpi}>
                  <h3>Add a New UPI ID</h3>
                  {upiError && (
                    <p className="auth-error-msg" role="alert">
                      {upiError}
                    </p>
                  )}
                  <div className="account-address-grid">
                    <div className="auth-field">
                      <label htmlFor="upi-id-input">UPI ID *</label>
                      <input
                        id="upi-id-input"
                        type="text"
                        placeholder="yourname@oksbi or 9876543210@ybl"
                        value={upiForm.upiId}
                        onChange={(e) => setUpiForm((p) => ({ ...p, upiId: e.target.value }))}
                      />
                    </div>
                    <div className="auth-field">
                      <label htmlFor="upi-provider-select">UPI App (Optional)</label>
                      <select
                        id="upi-provider-select"
                        className="admin-select-input"
                        value={upiForm.provider}
                        onChange={(e) => setUpiForm((p) => ({ ...p, provider: e.target.value }))}
                      >
                        <option value="">Auto-detect from UPI handle</option>
                        <option value="Google Pay UPI">Google Pay UPI</option>
                        <option value="PhonePe UPI">PhonePe UPI</option>
                        <option value="Paytm UPI">Paytm UPI</option>
                        <option value="BHIM / Bank UPI">BHIM / Bank UPI</option>
                      </select>
                    </div>
                  </div>
                  <div className="account-save-row">
                    <button type="submit" className="btn-primary-espresso" disabled={savingUpi}>
                      {savingUpi ? 'Saving...' : 'Save UPI ID'}
                    </button>
                  </div>
                </form>
              )}

              {savedUpis.length === 0 ? (
                <div className="account-empty-box">
                  <p>No saved UPI IDs yet. Add a UPI ID for quicker checkout.</p>
                </div>
              ) : (
                <div className="account-payment-list">
                  {savedUpis.map((item) => (
                    <div key={item.id} className="account-payment-row">
                      <div className="account-payment-row-main">
                        <span className="account-payment-provider-name">{item.provider}</span>
                        <div className="account-payment-identity">
                          <span className="account-upi-badge" aria-hidden="true">
                            {getUpiBadgeLetter(item.provider)}
                          </span>
                          <span className="account-payment-value">{item.upiId}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="admin-row-delete-btn"
                        aria-label={`Delete ${item.upiId}`}
                        onClick={() => handleDeleteUpi(item.id)}
                      >
                        <TrashIcon size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="account-payment-faqs">
                <h3>FAQs</h3>
                <div className="account-faq-item">
                  <h4>Why is my UPI being saved on The Weavenest?</h4>
                  <p>
                    It&apos;s quicker. You can save the hassle of typing in your complete UPI ID
                    every time you shop at The Weavenest by selecting your saved UPI ID at checkout.
                  </p>
                </div>
                <div className="account-faq-item">
                  <h4>Is it safe to save my UPI on The Weavenest?</h4>
                  <p>
                    Yes. Your UPI handle is only used to initiate payment requests in your UPI app
                    and never stores your UPI PIN or bank credentials.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'cards' && (
            <div className="account-section-panel">
              <div className="account-panel-header">
                <div>
                  <h2>Manage Saved Cards</h2>
                  <p>Save masked card references (last 4 digits only) for quick reference.</p>
                </div>
                <button
                  type="button"
                  className="btn-outline-espresso"
                  onClick={() => {
                    setCardError('');
                    setCardFormOpen((prev) => !prev);
                  }}
                >
                  {cardFormOpen ? 'Cancel' : '+ Add New Card'}
                </button>
              </div>

              {cardFormOpen && (
                <form className="account-address-form" onSubmit={handleAddCard}>
                  <h3>Add a New Card</h3>
                  {cardError && (
                    <p className="auth-error-msg" role="alert">
                      {cardError}
                    </p>
                  )}
                  <div className="account-address-grid">
                    <div className="auth-field">
                      <label htmlFor="card-num-input">Card Number *</label>
                      <input
                        id="card-num-input"
                        type="text"
                        inputMode="numeric"
                        maxLength={19}
                        placeholder="16-digit card number"
                        value={cardForm.cardNumber}
                        onChange={(e) =>
                          setCardForm((p) => ({
                            ...p,
                            cardNumber: e.target.value.replace(/[^\d\s]/g, ''),
                          }))
                        }
                      />
                    </div>
                    <div className="auth-field">
                      <label htmlFor="card-holder-input">Name on Card *</label>
                      <input
                        id="card-holder-input"
                        type="text"
                        placeholder={currentUser.name || 'Cardholder name'}
                        value={cardForm.holderName}
                        onChange={(e) =>
                          setCardForm((p) => ({ ...p, holderName: e.target.value }))
                        }
                      />
                    </div>
                    <div className="auth-field">
                      <label htmlFor="card-expiry-input">Expiry (MM/YY) *</label>
                      <input
                        id="card-expiry-input"
                        type="text"
                        maxLength={5}
                        placeholder="08/28"
                        value={cardForm.expiry}
                        onChange={(e) => setCardForm((p) => ({ ...p, expiry: e.target.value }))}
                      />
                    </div>
                    <div className="auth-field">
                      <label htmlFor="card-bank-input">Bank / Card Label (Optional)</label>
                      <input
                        id="card-bank-input"
                        type="text"
                        placeholder="e.g. HDFC Regalia, SBI Debit"
                        value={cardForm.bankName}
                        onChange={(e) =>
                          setCardForm((p) => ({ ...p, bankName: e.target.value }))
                        }
                      />
                    </div>
                  </div>
                  <div className="account-save-row">
                    <button type="submit" className="btn-primary-espresso" disabled={savingCard}>
                      {savingCard ? 'Saving...' : 'Save Card'}
                    </button>
                  </div>
                </form>
              )}

              {savedCards.length === 0 ? (
                <div className="account-empty-box">
                  <p>No saved cards yet. Add a card for faster reference during checkout.</p>
                </div>
              ) : (
                <div className="account-payment-list">
                  {savedCards.map((card) => (
                    <div key={card.id} className="account-payment-row">
                      <div className="account-payment-row-main">
                        <span className="account-payment-provider-name">
                          {card.bankName} ({card.network})
                        </span>
                        <div className="account-payment-identity">
                          <span className="account-card-icon-badge" aria-hidden="true">
                            <CreditCardIcon size={16} />
                          </span>
                          <span className="account-payment-value">{card.maskedNumber}</span>
                          <span className="account-card-meta">
                            {card.holderName} &bull; Exp {card.expiry}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="admin-row-delete-btn"
                        aria-label={`Delete card ending in ${card.last4}`}
                        onClick={() => handleDeleteCard(card.id)}
                      >
                        <TrashIcon size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="account-payment-faqs">
                <h3>FAQs</h3>
                <div className="account-faq-item">
                  <h4>How does The Weavenest keep my saved card details safe?</h4>
                  <p>
                    Only the masked last 4 digits, card network, cardholder name, and expiry are
                    kept for your convenience. Your full card number and CVV are never stored.
                  </p>
                </div>
                <div className="account-faq-item">
                  <h4>Can I delete a saved card anytime?</h4>
                  <p>
                    Yes. Click the delete icon next to any saved card to remove it immediately from
                    your account.
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
