export const ADMIN_MENU_ITEMS = [
  { id: 'home', group: 'Overview', label: 'Home', title: 'Admin Profile', endpoint: 'GET /api/auth/me', stepLabel: 'Ready' },

  { id: 'categories', group: 'Catalog', label: 'Category', title: 'Categories', endpoint: '/api/categories', stepLabel: 'Ready' },
  { id: 'occasions', group: 'Catalog', label: 'Subcategory', title: 'Occasions / Subcategories', endpoint: '/api/occasions', stepLabel: 'Ready' },
  { id: 'products', group: 'Catalog', label: 'Product', title: 'Products & Sarees', endpoint: '/api/products & /api/upload', stepLabel: 'Ready' },

  { id: 'orders', group: 'Sales & Users', label: 'Orders', title: 'Checkout & Orders', endpoint: '/api/orders', stepLabel: 'Ready' },
  { id: 'payments', group: 'Sales & Users', label: 'Payments', title: 'Payment History & Transactions', endpoint: '/api/checkout/payments', stepLabel: 'Ready' },
  { id: 'users', group: 'Sales & Users', label: 'Users', title: 'Registered Users', endpoint: '/api/users', stepLabel: 'Ready' },
  { id: 'newsletters', group: 'Sales & Users', label: 'Newsletters', title: 'Newsletter Subscribers', endpoint: '/api/newsletter', stepLabel: 'Ready' },
  { id: 'reviews', group: 'Sales & Users', label: 'Reviews', title: 'Product Ratings & Reviews', endpoint: '/api/reviews/admin', stepLabel: 'Ready' },

  { id: 'sliders', group: 'Content', label: 'Home Sliders', title: 'Home Sliders', endpoint: '/api/home-sliders', stepLabel: 'Ready' },
  { id: 'sandook', group: 'Content', label: 'Sandook Slider', title: 'Sandook by WeaveNest Slider', endpoint: '/api/sandook-slides', stepLabel: 'Ready' },
  { id: 'events', group: 'Content', label: 'Events', title: 'Events & Venues', endpoint: '/api/events', stepLabel: 'Ready' },
  { id: 'gallery', group: 'Content', label: 'Gallery', title: 'Event Gallery (Photos & Videos)', endpoint: '/api/events', stepLabel: 'Ready' },
  { id: 'partners', group: 'Content', label: 'Clients & Partners', title: 'Clients & Partners', endpoint: '/api/partners', stepLabel: 'Ready' },
  { id: 'featured-creations', group: 'Content', label: 'Featured Creations', title: 'Featured Creations', endpoint: '/api/site-config', stepLabel: 'Ready' },
  { id: 'shop-by-price', group: 'Content', label: 'Shop by Price', title: 'Shop by Price', endpoint: '/api/site-config', stepLabel: 'Ready' },
  { id: 'testimonials', group: 'Content', label: 'Testimonials', title: 'Customer Testimonials', endpoint: '/api/site-config', stepLabel: 'Ready' },
  { id: 'faq', group: 'Content', label: 'FAQ', title: 'FAQs Content', endpoint: '/api/site-config', stepLabel: 'Ready' },
  { id: 'contact', group: 'Content', label: 'Contact Us', title: 'Contact Information', endpoint: '/api/site-config', stepLabel: 'Ready' },
  { id: 'privacy', group: 'Content', label: 'Privacy Policy', title: 'Privacy Policy', endpoint: '/api/site-config', stepLabel: 'Ready' },
  { id: 'terms', group: 'Content', label: 'Terms & Conditions', title: 'Terms & Conditions', endpoint: '/api/site-config', stepLabel: 'Ready' },

  { id: 'settings', group: 'Configuration', label: 'Settings', title: 'Site & Footer Settings', endpoint: '/api/site-config & /api/footer', stepLabel: 'Ready' },
];
