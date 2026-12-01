export const STORE_INFO = {
  nameEn: 'Mullai & Co',
  nameTa: 'முல்லை & கோ',
  tagline: 'WHOLESALE PRICE IN RETAIL PRODUCTS',
  timings: '9:00 AM – 9:30 PM',
  address: 'Kollupettai Street, Keelavasal, Thanjavur - 613001',
  phone: '+91 98424 61301',
  whatsappNumber: '919842461301',
  email: 'support@mullaiandco.in',
  freeDeliveryThreshold: 500,
  standardDeliveryFee: 40,
};

export const THANJAVUR_PINCODES = [
  { pincode: '613001', area: 'Keelavasal / Big Temple / East Gate', serviceable: true, sameDay: true },
  { pincode: '613002', area: 'Medical College Road / Sundaram Nagar', serviceable: true, sameDay: true },
  { pincode: '613004', area: 'Srinivasapuram / Vallam Road', serviceable: true, sameDay: true },
  { pincode: '613005', area: 'New Bus Stand / Nanjikottai Road', serviceable: true, sameDay: true },
  { pincode: '613006', area: 'Palliagraharam / Karanthai', serviceable: true, sameDay: true },
  { pincode: '613007', area: 'Membalam / Anna Nagar / Rahuman Nagar', serviceable: true, sameDay: true },
  { pincode: '613009', area: 'Vilar / Trichy Main Road', serviceable: true, sameDay: false },
];

export const COUPON_CODES = [
  { code: 'MULLAI50', discountType: 'flat', value: 50, minOrder: 600, label: 'Flat ₹50 off on orders above ₹600' },
  { code: 'THANJAVUR10', discountType: 'percent', value: 10, maxDiscount: 150, minOrder: 1000, label: '10% off (up to ₹150) above ₹1,000' },
  { code: 'PONNI25', discountType: 'flat', value: 25, minOrder: 300, label: '₹25 off on orders above ₹300' },
];

export const HERO_SLIDES = [
  {
    id: 'slide-1',
    badge: 'THANJAVUR WHOLESALE DIRECT',
    titleEn: 'Wholesale Prices on Daily Maligai',
    titleTa: 'தினசரி மளிகை பொருட்கள் மொத்த விலையில்!',
    subtitle: 'Save 15%–32% vs MRP on Ponni Rice, Toor Dal & Cold-Pressed Chekku Oils. Delivered across Thanjavur.',
    ctaText: 'Shop Wholesale Deals',
    ctaLink: '/products?filter=deals',
    secondaryText: 'Upload Maligai List',
    secondaryLink: '/upload-list',
    accentTag: 'Save up to ₹450 / 25kg Bag',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'slide-2',
    badge: 'MONTHLY BUDGET COMBOS',
    titleEn: 'Complete Family Monthly Maligai Kit',
    titleTa: 'குடும்ப மாதாந்திர மளிகை காம்போ தொகுப்பு',
    subtitle: 'Curated monthly packs with Rice, Dal, Oil, Masalas & Home Essentials at unbeatable wholesale rates.',
    ctaText: 'Explore Monthly Combos',
    ctaLink: '/products?category=monthly-combos',
    secondaryText: 'Order on WhatsApp',
    secondaryLink: '/upload-list',
    accentTag: 'Wholesale Family Packs',
    image: 'https://images.unsplash.com/photo-1604719312566-8912e9227c6a?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'slide-3',
    badge: 'TRADITIONAL HERITAGE RICE',
    titleEn: 'Authentic Karuppu Kavuni & Seeraga Samba',
    titleTa: 'பாரம்பரிய கருப்பு கவுனி & சீரக சம்பா அரிசி',
    subtitle: 'Sourced directly from Cauvery Delta farmers. Rich in antioxidants, unpolished, and packed fresh in Kollupettai Street.',
    ctaText: 'Shop Heritage Rice',
    ctaLink: '/products?category=rice-grains',
    secondaryText: 'View All Grains',
    secondaryLink: '/products',
    accentTag: '100% Delta Farm Fresh',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=900&q=80',
  },
];

