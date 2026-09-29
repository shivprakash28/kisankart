import RazorpayCheckout from 'react-native-razorpay';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  StyleSheet, 
  Text, 
  View, 
  ScrollView, 
  TouchableOpacity, 
  TextInput, 
  SafeAreaView, 
  Image,
  ActivityIndicator,
  Alert,
  useWindowDimensions,
  Platform,
  BackHandler,
  PanResponder
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Feather } from '@expo/vector-icons';

interface Category {
  id: number;
  name: string;
  subcategories: { id: number; name: string }[];
}

interface Product {
  id: number;
  name: string;
  description: string;
  brand: string;
  price: number;
  discountPrice: number | null;
  unit: string;
  availability: boolean;
  status: string;
  specifications: string | null;
  images: { imageUrl: string }[];
  inventory?: { stock: number };
  seller?: { businessName: string; phoneNumber?: string; address?: string };
  subcategory?: { name: string; category?: { name: string } };
  createdAt?: string;
}

interface CartItem {
  id: number;
  productId: number;
  quantity: number;
  product: Product;
}

interface WishlistItem {
  id: number;
  productId: number;
  product: Product;
}

interface Address {
  id: number;
  fullName?: string;
  mobileNumber?: string;
  street: string;
  street2?: string;
  city: string;
  district?: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

interface Order {
  id: number;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  paymentMethod?: string;
  createdAt: string;
  address?: Address;
  items: {
    id: number;
    productId: number;
    quantity: number;
    priceAtPurchase: number;
    product: Product;
  }[];
  payments?: { status: string; method?: string }[];
}

const API_BASE_URL = 'https://kisankart-woyd.onrender.com/api';

// Web Test/Demo Mode flag:
// When true on Web, clicking Pay immediately completes the test payment and verifies it on the backend,
// skipping the interactive Razorpay mock bank popup in test environments.
// Controlled via EXPO_PUBLIC_AUTO_TEST_PAYMENT (defaults to true for web test/demo flow).
const IS_WEB_AUTO_PAYMENT_TEST_MODE =
  Platform.OS === 'web' &&
  (typeof process !== 'undefined' && (process.env as any)?.EXPO_PUBLIC_AUTO_TEST_PAYMENT !== undefined
    ? (process.env as any).EXPO_PUBLIC_AUTO_TEST_PAYMENT === 'true'
    : true);

// Categorized high-definition Unsplash images mapper to solve mismatched placeholders
// Categorized high-definition Unsplash images mapper to solve mismatched placeholders
const getProductImage = (product: Product): string => {
  // 1. Valid Database / Seller Uploaded Image Priority
  if (product.images && product.images.length > 0) {
    const primaryImg = product.images.find((img: any) => img.isPrimary) || product.images[0];
    const dbUrl = primaryImg?.imageUrl;
    if (dbUrl) {
      const lowerUrl = dbUrl.toLowerCase();
      if (
        dbUrl.trim() !== '' &&
        !lowerUrl.includes('chocolate') &&
        !lowerUrl.includes('placeholder') &&
        !lowerUrl.includes('generic')
      ) {
        return dbUrl.startsWith('http') || dbUrl.startsWith('/uploads')
          ? (dbUrl.startsWith('http') ? dbUrl : `${API_BASE_URL.replace('/api', '')}${dbUrl}`)
          : dbUrl;
      }
    }
  }

  const name = (product.name || '').toLowerCase();
  const desc = (product.description || '').toLowerCase();
  const cat = (product.subcategory?.category?.name || '').toLowerCase();
  const subcat = (product.subcategory?.name || '').toLowerCase();

  // 2. Keyword Matching Fallback (Name / Description / Subcategory / Category)
  
  // Tomato
  if (name.includes('tomato') || desc.includes('tomato')) {
    return 'https://images.unsplash.com/photo-1592841200221-a6898f307baa?w=600&auto=format&fit=crop&q=80';
  }
  // Wheat
  if (name.includes('wheat') || desc.includes('wheat')) {
    return 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=600&auto=format&fit=crop&q=80';
  }
  // Cotton
  if (name.includes('cotton') || desc.includes('cotton')) {
    return 'https://images.unsplash.com/photo-1594900010831-7782627e7f7f?w=600&auto=format&fit=crop&q=80';
  }
  // Rice / Paddy / Basmati
  if (
    name.includes('rice') || name.includes('paddy') || name.includes('basmati') ||
    desc.includes('rice') || desc.includes('paddy') || desc.includes('basmati')
  ) {
    return 'https://images.unsplash.com/photo-1536420124982-bd971b44f2e0?w=600&auto=format&fit=crop&q=80';
  }
  // Maize / Corn
  if (
    name.includes('maize') || name.includes('corn') ||
    desc.includes('maize') || desc.includes('corn')
  ) {
    return 'https://images.unsplash.com/photo-1551754626-7ed7eed26db3?w=600&auto=format&fit=crop&q=80';
  }

  // NPK
  if (name.includes('npk') || desc.includes('npk')) {
    return 'https://images.unsplash.com/photo-1628352081506-83c43123ed6d?w=600&auto=format&fit=crop&q=80';
  }
  // DAP / Urea / Fertilizer
  if (
    name.includes('dap') || name.includes('urea') || name.includes('fertilizer') ||
    desc.includes('dap') || desc.includes('urea') || desc.includes('fertilizer')
  ) {
    return 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?w=600&auto=format&fit=crop&q=80';
  }

  // Neem / Pesticide / Fungicide / Herbicide / Protection
  if (
    name.includes('neem') || name.includes('pesticide') || name.includes('fungicide') || name.includes('herbicide') || name.includes('protection') ||
    desc.includes('neem') || desc.includes('pesticide') || desc.includes('fungicide') || desc.includes('herbicide') || desc.includes('protection')
  ) {
    return 'https://images.unsplash.com/photo-1563514223727-6fc964d3aa6a?w=600&auto=format&fit=crop&q=80';
  }

  // Sprayer / Knapsack
  if (
    name.includes('sprayer') || name.includes('knapsack') ||
    desc.includes('sprayer') || desc.includes('knapsack')
  ) {
    return 'https://images.unsplash.com/photo-1599940824399-b87987ceb72a?w=600&auto=format&fit=crop&q=80';
  }

  // Water pump / Pump
  if (
    name.includes('water pump') || name.includes('pump') ||
    desc.includes('water pump') || desc.includes('pump')
  ) {
    return 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=600&auto=format&fit=crop&q=80';
  }

  // Tractor / Rotavator / Tiller / Machinery
  if (
    name.includes('tractor') || name.includes('rotavator') || name.includes('tiller') || name.includes('machinery') ||
    desc.includes('tractor') || desc.includes('rotavator') || desc.includes('tiller') || desc.includes('machinery')
  ) {
    return 'https://images.unsplash.com/photo-1595107380183-16279f1fb93e?w=600&auto=format&fit=crop&q=80';
  }

  // Drip / Irrigation / Pipe / Sprinkler
  if (
    name.includes('drip') || name.includes('irrigation') || name.includes('pipe') || name.includes('sprinkler') ||
    desc.includes('drip') || desc.includes('irrigation') || desc.includes('pipe') || desc.includes('sprinkler')
  ) {
    return 'https://images.unsplash.com/photo-1463123081488-729f6db8025a?w=600&auto=format&fit=crop&q=80';
  }

  // Mulch / Mulching / Shade net / Greenhouse / Sheet
  if (
    name.includes('mulch') || name.includes('mulching') || name.includes('shade net') || name.includes('greenhouse') || name.includes('sheet') ||
    desc.includes('mulch') || desc.includes('mulching') || desc.includes('shade net') || desc.includes('greenhouse') || desc.includes('sheet')
  ) {
    return 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=600&auto=format&fit=crop&q=80';
  }

  // 3. Category Fallbacks if no keywords matched
  if (cat.includes('seed') || subcat.includes('seed')) {
    return 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=600&auto=format&fit=crop&q=80';
  }
  if (cat.includes('fertilizer') || subcat.includes('fertilizer')) {
    return 'https://images.unsplash.com/photo-1628352081506-83c43123ed6d?w=600&auto=format&fit=crop&q=80';
  }
  if (cat.includes('protection') || cat.includes('pesticide') || subcat.includes('protection') || subcat.includes('pesticide')) {
    return 'https://images.unsplash.com/photo-1563514223727-6fc964d3aa6a?w=600&auto=format&fit=crop&q=80';
  }
  if (cat.includes('tool') || subcat.includes('tool')) {
    return 'https://images.unsplash.com/photo-1599940824399-b87987ceb72a?w=600&auto=format&fit=crop&q=80';
  }
  if (cat.includes('machinery') || subcat.includes('machinery')) {
    return 'https://images.unsplash.com/photo-1595107380183-16279f1fb93e?w=600&auto=format&fit=crop&q=80';
  }
  if (cat.includes('irrigation') || subcat.includes('irrigation')) {
    return 'https://images.unsplash.com/photo-1516253593875-bd7ba052fbc5?w=600&auto=format&fit=crop&q=80';
  }
  if (cat.includes('material') || subcat.includes('material')) {
    return 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=600&auto=format&fit=crop&q=80';
  }

  // 4. Final Fallback
  return 'https://images.unsplash.com/photo-1464226184884-fa280b87c3a9?w=600&auto=format&fit=crop&q=80';
};

const formatImageUrl = (dbUrl: string): string => {
  if (!dbUrl || typeof dbUrl !== 'string' || dbUrl.trim() === '') return '';
  const trimmed = dbUrl.trim();
  return trimmed.startsWith('http') || trimmed.startsWith('/uploads')
    ? (trimmed.startsWith('http') ? trimmed : `${API_BASE_URL.replace('/api', '')}${trimmed}`)
    : trimmed;
};

// Returns only existing, non-empty, valid product image URLs from product.images
const getValidProductImages = (product: Product | null | undefined): string[] => {
  if (!product) return [];
  const list: string[] = [];

  if (Array.isArray(product.images)) {
    for (const item of product.images) {
      const rawUrl = typeof item === 'string' ? item : item?.imageUrl;
      if (typeof rawUrl === 'string') {
        const trimmed = rawUrl.trim();
        const lower = trimmed.toLowerCase();
        if (
          trimmed !== '' &&
          lower !== 'null' &&
          lower !== 'undefined' &&
          !lower.includes('placeholder') &&
          !lower.includes('generic')
        ) {
          const formatted = formatImageUrl(trimmed);
          if (formatted && formatted !== '' && !list.includes(formatted)) {
            list.push(formatted);
          }
        }
      }
    }
  }

  return list;
};

// Emojis for each active MVP category
const getCategoryEmoji = (name: string): string => {
  const n = name.toLowerCase();
  if (n.includes('seed')) return '🌱';
  if (n.includes('fertilizer')) return '🤎';
  if (n.includes('pesticide') || n.includes('protection')) return '🛡️';
  if (n.includes('tool')) return '🛠️';
  if (n.includes('machinery')) return '🚜';
  if (n.includes('irrigation')) return '💧';
  if (n.includes('material')) return '🕸️';
  return '🌾';
};

interface HeroSlide {
  id: number;
  tag: string;
  title: string;
  subtitle: string;
  ctaText: string;
  categoryKeyword: string;
  imageUrl: string;
  accentColor: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 1,
    tag: '🌱 Certified Seeds',
    title: 'High-Yield Hybrid Seeds for Better Harvest',
    subtitle: 'Government certified wheat, paddy, cotton & vegetable seeds delivered directly to your farm gate.',
    ctaText: 'Explore Seeds',
    categoryKeyword: 'seed',
    imageUrl: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=1200&auto=format&fit=crop&q=80',
    accentColor: '#10b981',
  },
  {
    id: 2,
    tag: '🤎 Soil Health & Nutrition',
    title: '100% Organic Fertilizers & Bio-Boosters',
    subtitle: 'Enrich your soil with premium organic compost, bio-fertilizers, and NPK boosters for higher crop vigor.',
    ctaText: 'View Fertilizers',
    categoryKeyword: 'fertilizer',
    imageUrl: 'https://images.unsplash.com/photo-1628352081506-83c43123ed6d?w=1200&auto=format&fit=crop&q=80',
    accentColor: '#f59e0b',
  },
  {
    id: 3,
    tag: '🚜 Modern Machinery',
    title: 'Power Tillers, Sprayers & Farm Tools',
    subtitle: 'Engineered for durability and ease — battery sprayers, weeding tillers, and essential machinery.',
    ctaText: 'Browse Tools',
    categoryKeyword: 'tool',
    imageUrl: 'https://images.unsplash.com/photo-1595107380183-16279f1fb93e?w=1200&auto=format&fit=crop&q=80',
    accentColor: '#3b82f6',
  },
  {
    id: 4,
    tag: '💧 Smart Irrigation',
    title: 'Drip & Sprinkler Micro-Irrigation Systems',
    subtitle: 'Save up to 60% water with uniform drip lines, sprinkler kits, and solar pump accessories.',
    ctaText: 'Shop Irrigation',
    categoryKeyword: 'irrigation',
    imageUrl: 'https://images.unsplash.com/photo-1516253593875-bd7ba052fbc5?w=1200&auto=format&fit=crop&q=80',
    accentColor: '#06b6d4',
  },
  {
    id: 5,
    tag: '🛡️ Crop Protection',
    title: 'Bio-Pesticides & Safe Plant Defense',
    subtitle: 'Protect crops against pests, fungi, and weeds with organic and targeted protection solutions.',
    ctaText: 'Protect Crops',
    categoryKeyword: 'protection',
    imageUrl: 'https://images.unsplash.com/photo-1563514223727-6fc964d3aa6a?w=1200&auto=format&fit=crop&q=80',
    accentColor: '#ef4444',
  },
];

export default function App() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;
  const isTablet = width >= 768 && width < 1024;

  const [token, setToken] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  
  // Navigation State
  const [activeTab, setActiveTab] = useState<'home' | 'wishlist' | 'cart' | 'orders' | 'profile'>('home');
  const [activeScreen, setActiveScreen] = useState<'list' | 'details' | 'checkout' | 'confirmation'>('list');
  const [checkoutStep, setCheckoutStep] = useState<'address' | 'payment'>('address');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'RAZORPAY' | 'COD' | null>(null);
  const [isPlacingOrder, setIsPlacingOrder] = useState<boolean>(false);
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [selectedProductDetails, setSelectedProductDetails] = useState<Product | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [detailQty, setDetailQty] = useState(1);
  const [selectedDetailImage, setSelectedDetailImage] = useState<string | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState<number>(0);
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<Order | null>(null);
  const [loadingOrderDetails, setLoadingOrderDetails] = useState(false);

  // Catalog state
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCatId, setSelectedCatId] = useState<number | null>(null);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  
  // Dynamic filter states
  const [selectedAvailability, setSelectedAvailability] = useState('all');
  const [selectedSort, setSelectedSort] = useState('relevance');
  const [selectedDiscountFilter, setSelectedDiscountFilter] = useState('all');
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  // Address-related states
  const [addresses, setAddresses] = useState<any[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<number | null>(null);
  
  const [addrFullName, setAddrFullName] = useState('');
  const [addrMobileNumber, setAddrMobileNumber] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrStreet2, setAddrStreet2] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrDistrict, setAddrDistrict] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPostalCode, setAddrPostalCode] = useState('');
  const [addrIsDefault, setAddrIsDefault] = useState(false);
  const [addressFormError, setAddressFormError] = useState<string | null>(null);

  // Seller Onboarding states
  const [sellerApp, setSellerApp] = useState<any>(null);
  const [loadingSellerApp, setLoadingSellerApp] = useState(false);
  const [showSellerForm, setShowSellerForm] = useState(false);
  const [sellFullName, setSellFullName] = useState('');
  const [sellBusinessName, setSellBusinessName] = useState('');
  const [sellEmail, setSellEmail] = useState('');
  const [sellMobileNumber, setSellMobileNumber] = useState('');
  const [sellAddress, setSellAddress] = useState('');
  const [sellCity, setSellCity] = useState('');
  const [sellDistrict, setSellDistrict] = useState('');
  const [sellState, setSellState] = useState('');
  const [sellPostalCode, setSellPostalCode] = useState('');
  const [sellGstin, setSellGstin] = useState('');
  const [sellDescription, setSellDescription] = useState('');
  const [sellBusinessType, setSellBusinessType] = useState('Individual');
  const [sellFormError, setSellFormError] = useState<string | null>(null);
  const [sellFormSuccess, setSellFormSuccess] = useState<string | null>(null);

  // Weather state
  const [weather, setWeather] = useState<{ city: string; temp: number; icon: string } | null>(null);

  // Cart & Wishlist state
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartTotals, setCartTotals] = useState<any>({ subtotal: 0, discount: 0, total: 0 });
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [lastPlacedOrder, setLastPlacedOrder] = useState<any | null>(null);

  // Authentication State
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [isRestoringSession, setIsRestoringSession] = useState(true);
  
  // Registration OTP flow states
  const [otpCode, setOtpCode] = useState('');
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);

  // Slider State
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isSliderPaused, setIsSliderPaused] = useState(false);

  // Reliable horizontal swipe PanResponder for Android homepage hero banner
  const heroPanResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onStartShouldSetPanResponderCapture: () => false,
    onMoveShouldSetPanResponder: (_evt, gestureState) => {
      const isHorizontal = Math.abs(gestureState.dx) > Math.abs(gestureState.dy);
      const isSignificant = Math.abs(gestureState.dx) > 15;
      return isHorizontal && isSignificant;
    },
    onMoveShouldSetPanResponderCapture: (_evt, gestureState) => {
      const isHorizontal = Math.abs(gestureState.dx) > Math.abs(gestureState.dy);
      const isSignificant = Math.abs(gestureState.dx) > 15;
      return isHorizontal && isSignificant;
    },
    onPanResponderGrant: () => {
      setIsSliderPaused(true);
    },
    onPanResponderMove: () => {
      // Keep tracking movement during active swipe gesture
    },
    onPanResponderTerminationRequest: () => false,
    onPanResponderRelease: (_evt, gestureState) => {
      setIsSliderPaused(false);
      const SWIPE_THRESHOLD = 25; // Reliable 20-30px threshold for Android
      if (gestureState.dx < -SWIPE_THRESHOLD) {
        // Swiped LEFT -> next slide
        setActiveSlideIndex(prev => (prev + 1) % HERO_SLIDES.length);
      } else if (gestureState.dx > SWIPE_THRESHOLD) {
        // Swiped RIGHT -> previous slide
        setActiveSlideIndex(prev => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
      }
    },
    onPanResponderTerminate: () => {
      setIsSliderPaused(false);
    },
  }), []);

  // Forgot Password State
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [forgotStep, setForgotStep] = useState<'request' | 'reset' | 'success'>('request');
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [forgotVerificationId, setForgotVerificationId] = useState<string | null>(null);
  const [forgotCooldown, setForgotCooldown] = useState(0);

  // Restore the saved login session when the app starts.
  const restoreSession = async () => {
    try {
      const savedToken = await AsyncStorage.getItem('kisankart_token');
      const savedUser = await AsyncStorage.getItem('kisankart_user');

      if (!savedToken || !savedUser) {
        setIsRestoringSession(false);
        return;
      }

      // Restore the saved session into memory first.
      const parsedUser = JSON.parse(savedUser);
      setToken(savedToken);
      setUserProfile(parsedUser);

      // Validate the saved JWT against an authenticated endpoint.
      // A 401/403 means the token is no longer valid, so clear the session.
      try {
        const validationResponse = await fetch(`${API_BASE_URL}/addresses`, {
          headers: { 'Authorization': `Bearer ${savedToken}` },
        });

        if (validationResponse.status === 401 || validationResponse.status === 403) {
          await AsyncStorage.multiRemove(['kisankart_token', 'kisankart_user']);
          setToken(null);
          setUserProfile(null);
        }
      } catch (validationError) {
        // Keep the saved session when validation cannot reach the server.
        // Existing API calls will handle connectivity issues normally.
        console.warn('Saved session validation skipped:', validationError);
      }
    } catch (error) {
      console.error('Failed to restore saved session:', error);
      await AsyncStorage.multiRemove(['kisankart_token', 'kisankart_user']);
      setToken(null);
      setUserProfile(null);
    } finally {
      setIsRestoringSession(false);
    }
  };

  useEffect(() => {
    restoreSession();
  }, []);

  // Auto-play timer for hero slider
  useEffect(() => {
    if (isSliderPaused) return;
    const timer = setInterval(() => {
      setActiveSlideIndex(prev => (prev + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [isSliderPaused]);

  // Forgot Password cooldown effect
  useEffect(() => {
    let timer: any;
    if (forgotCooldown > 0) {
      timer = setInterval(() => {
        setForgotCooldown(prev => (prev <= 1 ? 0 : prev - 1));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [forgotCooldown]);

  const fetchWeatherForCoords = async (lat: number, lon: number, cityName?: string) => {
    try {
      // 1. Get City Name if not provided
      let city = cityName;
      if (!city) {
        const geoRes = await fetch(`https://api.bigdatacloud.com/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`);
        const geoJson = await geoRes.json();
        city = geoJson.city || geoJson.locality || geoJson.principalSubdivision || 'Location';
      }

      // 2. Get Weather details from Open-Meteo
      const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code`);
      const weatherJson = await weatherRes.json();
      const current = weatherJson.current;
      if (current) {
        const temp = Math.round(current.temperature_2m);
        const code = current.weather_code;
        let icon = '☀️';
        if ([1, 2, 3].includes(code)) icon = '🌤️';
        else if ([45, 48].includes(code)) icon = '🌫️';
        else if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) icon = '🌧️';
        else if ([71, 73, 75].includes(code)) icon = '❄️';
        else if ([95, 96, 99].includes(code)) icon = '⛈️';

        setWeather({ city: city || 'Location', temp, icon });
      }
    } catch (err) {
      console.error('Failed to fetch weather for coords:', err);
      setWeather(null);
    }
  };

  const fetchWeatherForCity = async (cityName: string) => {
    try {
      const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`);
      const geoJson = await geoRes.json();
      if (geoJson.results && geoJson.results.length > 0) {
        const { latitude, longitude } = geoJson.results[0];
        await fetchWeatherForCoords(latitude, longitude, cityName);
      } else {
        setWeather(null);
      }
    } catch (err) {
      console.error('Failed to fetch weather for city:', err);
      setWeather(null);
    }
  };

  const loadWeather = () => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          fetchWeatherForCoords(position.coords.latitude, position.coords.longitude);
        },
        (error) => {
          console.warn('Geolocation failed or denied, trying address-based weather:', error.message);
          if (addresses && addresses.length > 0) {
            const primaryAddress = addresses.find((a: any) => a.id === selectedAddressId) || addresses[0];
            if (primaryAddress && primaryAddress.city) {
              fetchWeatherForCity(primaryAddress.city);
              return;
            }
          }
          setWeather(null);
        },
        { timeout: 10000 }
      );
    } else {
      if (addresses && addresses.length > 0) {
        const primaryAddress = addresses.find((a: any) => a.id === selectedAddressId) || addresses[0];
        if (primaryAddress && primaryAddress.city) {
          fetchWeatherForCity(primaryAddress.city);
          return;
        }
      }
      setWeather(null);
    }
  };

  const fetchSellerApplication = async () => {
    if (!token) return;
    setLoadingSellerApp(true);
    try {
      const res = await fetch(`${API_BASE_URL}/seller/application`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      if (json.status === 'success') {
        setSellerApp(json.data.application);
        // Pre-fill form inputs if application exists
        if (json.data.application) {
          const app = json.data.application;
          setSellFullName(userProfile.farmerProfile?.name || '');
          setSellBusinessName(app.businessName || '');
          setSellEmail(userProfile.email || '');
          setSellMobileNumber(app.phoneNumber || '');
          setSellAddress(app.address || '');
          setSellCity(app.city || '');
          setSellDistrict(app.district || '');
          setSellState(app.state || '');
          setSellPostalCode(app.postalCode || '');
          setSellGstin(app.gstin || '');
          setSellDescription(app.description || '');
          setSellBusinessType(app.businessType || 'Individual');
        } else {
          // Defaults if new
          setSellFullName(userProfile.farmerProfile?.name || '');
          setSellEmail(userProfile.email || '');
          setSellMobileNumber(userProfile.farmerProfile?.phoneNumber || '');
          setSellBusinessName('');
          setSellAddress('');
          setSellCity('');
          setSellDistrict('');
          setSellState('');
          setSellPostalCode('');
          setSellGstin('');
          setSellDescription('');
          setSellBusinessType('Individual');
        }
      }
    } catch (err) {
      console.error('Fetch seller application failed:', err);
    } finally {
      setLoadingSellerApp(false);
    }
  };

  const handleSellerApplySubmit = async () => {
    setSellFormError(null);
    setSellFormSuccess(null);

    // Validations
    if (!sellFullName.trim() || !sellBusinessName.trim() || !sellEmail.trim() || !sellMobileNumber.trim() || !sellAddress.trim() || !sellCity.trim() || !sellDistrict.trim() || !sellState.trim() || !sellPostalCode.trim()) {
      setSellFormError('Required registration fields cannot be empty');
      return;
    }
    if (!/^\d{10}$/.test(sellMobileNumber.trim())) {
      setSellFormError('Mobile number must be exactly 10 digits');
      return;
    }
    if (!/^\d{6}$/.test(sellPostalCode.trim())) {
      setSellFormError('PIN code must be exactly 6 digits');
      return;
    }

    try {
      const body = {
        fullName: sellFullName.trim(),
        businessName: sellBusinessName.trim(),
        email: sellEmail.trim(),
        phoneNumber: sellMobileNumber.trim(),
        address: sellAddress.trim(),
        city: sellCity.trim(),
        district: sellDistrict.trim(),
        state: sellState.trim(),
        postalCode: sellPostalCode.trim(),
        gstin: sellGstin.trim() || undefined,
        description: sellDescription.trim() || undefined,
        businessType: sellBusinessType
      };

      const response = await fetch(`${API_BASE_URL}/seller/apply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });

      const json = await response.json();
      console.log('ORDER API RESPONSE:', JSON.stringify(json, null, 2));
      if (response.ok) {
        setSellFormSuccess('Seller application submitted successfully! Your application is waiting for admin approval.');
        setShowSellerForm(false);
        fetchSellerApplication();
      } else {
        setSellFormError(json.message || 'Failed to submit application.');
      }
    } catch (err) {
      console.error('Seller application failed:', err);
      setSellFormError('Failed to connect to backend server.');
    }
  };

  // OTP resend cooldown timer
  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = setInterval(() => {
      setOtpCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [otpCooldown]);

  // Listen for browser Back navigation (popstate)
// Listen for browser Back navigation (popstate)
useEffect(() => {
  if (
    typeof window !== 'undefined' &&
    typeof window.addEventListener === 'function'
  ) {
    const handlePopState = (event: PopStateEvent) => {
      if (event.state && event.state.screen === 'details') {
        setSelectedProductId(event.state.productId);
        setActiveScreen('details');
        fetchProductDetails(event.state.productId);
      } else {
        setSelectedProductId(null);
        setSelectedProductDetails(null);
        setActiveScreen('list');
      }
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }
}, []);

  useEffect(() => {
    if (token && userProfile && activeTab === 'profile') {
      fetchSellerApplication();
    }
  }, [token, userProfile, activeTab]);

  // Fetch categories on mount
  useEffect(() => {
    fetchCategories();
  }, []);

  // Dynamically update weather when user selection or address list changes
  useEffect(() => {
    if (token && userProfile) {
      loadWeather();
    }
  }, [token, userProfile, addresses, selectedAddressId]);

  // Fetch products and active user status when authenticated
  useEffect(() => {
    if (token && userProfile) {
      if (activeTab === 'home' && activeScreen === 'list') {
        fetchProducts();
      } else if (activeTab === 'cart' && activeScreen === 'list') {
        fetchCart();
      } else if (activeTab === 'cart' && activeScreen === 'checkout') {
        fetchAddresses();
      } else if (activeTab === 'wishlist') {
        fetchWishlist();
      } else if (activeTab === 'orders' && !selectedOrderDetails) {
        fetchOrders();
      }
    }
  }, [token, userProfile, searchQuery, selectedCatId, selectedBrand, activeTab, activeScreen, selectedOrderDetails, selectedAvailability]);

  // Fetch details when product selected
  useEffect(() => {
    if (selectedProductId) {
      fetchProductDetails(selectedProductId);
    }
  }, [selectedProductId]);

  const fetchCategories = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/categories`);
      const json = await response.json();
      if (json.status === 'success') {
        setCategories(json.data.categories);
      }
    } catch (err) {
      console.error('Categories fetch error:', err);
    }
  };

  const fetchProducts = async () => {
    console.log('PRODUCT API URL:', `${API_BASE_URL}/products`);
    setLoadingProducts(true);
    setCatalogError(null);
    try {
      let url = `${API_BASE_URL}/products?`;
      if (searchQuery) url += `q=${searchQuery}&`;
      if (selectedCatId) url += `categoryId=${selectedCatId}&`;
      if (selectedBrand) url += `brand=${selectedBrand}&`;
      if (minPrice) url += `minPrice=${minPrice}&`;
      if (maxPrice) url += `maxPrice=${maxPrice}&`;
      if (selectedAvailability === 'in_stock') url += 'availability=true&';

      const response = await fetch(url);
      const json = await response.json();
      if (json.status === 'success') {
        setProducts(json.data.products);
      }
    } catch (err) {
      console.error('Products fetch error:', err);
      setCatalogError('Connection error: The REST server is offline.');
    } finally {
      setLoadingProducts(false);
    }
  };

  const getFilteredAndSortedProducts = () => {
    let result = [...products];

    // Price Range Filter
    const minVal = parseFloat(minPrice);
    const maxVal = parseFloat(maxPrice);

    if (!isNaN(minVal)) {
      result = result.filter(p => {
        const price = p.discountPrice || p.price;
        return price >= minVal;
      });
    }

    if (!isNaN(maxVal)) {
      result = result.filter(p => {
        const price = p.discountPrice || p.price;
        return price <= maxVal;
      });
    }

    // Frontend Discount Filter
    if (selectedDiscountFilter !== 'all') {
      const minDiscount = parseInt(selectedDiscountFilter, 10);
      result = result.filter(p => {
        const discountPercent = p.discountPrice 
          ? Math.round(((p.price - p.discountPrice) / p.price) * 100)
          : 0;
        return discountPercent >= minDiscount;
      });
    }

    // Frontend Sorting Filter
    if (selectedSort === 'price_low') {
      result.sort((a, b) => {
        const priceA = a.discountPrice || a.price;
        const priceB = b.discountPrice || b.price;
        return priceA - priceB;
      });
    } else if (selectedSort === 'price_high') {
      result.sort((a, b) => {
        const priceA = a.discountPrice || a.price;
        const priceB = b.discountPrice || b.price;
        return priceB - priceA;
      });
    } else if (selectedSort === 'newest') {
      result.sort((a, b) => new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime());
    } else if (selectedSort === 'discount') {
      result.sort((a, b) => {
        const discA = a.discountPrice ? Math.round(((a.price - a.discountPrice) / a.price) * 100) : 0;
        const discB = b.discountPrice ? Math.round(((b.price - b.discountPrice) / b.price) * 100) : 0;
        return discB - discA;
      });
    }

    return result;
  };

  const fetchProductDetails = async (id: number) => {
    setLoadingDetails(true);
    setDetailQty(1);
    setSelectedDetailImage(null);
    setCurrentImageIndex(0);
    try {
      console.log('FETCHING PRODUCT DETAILS FOR ID:', id);
      const response = await fetch(`${API_BASE_URL}/products/${id}`);
      const json = await response.json();
      if (json.status === 'success') {
        const prod = json.data.product;
        setSelectedProductDetails(prod);
        const validImgs = getValidProductImages(prod);
        if (validImgs.length > 0) {
          const primary = prod.images?.find((img: any) => img.isPrimary);
          const primaryUrl = primary ? formatImageUrl(primary.imageUrl) : null;
          if (primaryUrl && validImgs.includes(primaryUrl)) {
            setSelectedDetailImage(primaryUrl);
            setCurrentImageIndex(validImgs.indexOf(primaryUrl));
          } else {
            setSelectedDetailImage(validImgs[0]);
            setCurrentImageIndex(0);
          }
        } else {
          setSelectedDetailImage(null);
          setCurrentImageIndex(0);
        }
      }
    } catch (err) {
      console.error('Product details fetch failed:', err);
    } finally {
      setLoadingDetails(false);
    }
  };

  const fetchCart = async () => {
    if (!token) return;
    try {
      const response = await fetch(`${API_BASE_URL}/cart`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const json = await response.json();
      if (json.status === 'success') {
        setCartItems(json.data.cart.items || []);
        setCartTotals(json.data.totals);
      }
    } catch (err) {
      console.error('Cart fetch failed:', err);
    }
  };

  const fetchWishlist = async () => {
    if (!token) return;
    try {
      const response = await fetch(`${API_BASE_URL}/wishlist`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const json = await response.json();
      if (json.status === 'success') {
        setWishlistItems(json.data.wishlist.items || []);
      }
    } catch (err) {
      console.error('Wishlist fetch failed:', err);
    }
  };

  const fetchAddresses = async () => {
    if (!token) return;
    setLoadingAddresses(true);
    try {
      const response = await fetch(`${API_BASE_URL}/addresses`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const json = await response.json();
      if (json.status === 'success') {
        const addrList = json.data.addresses || [];
        setAddresses(addrList);
        
        // Do NOT automatically select any address. Keep selectedAddressId only if it still exists.
        setSelectedAddressId(prev => {
          if (prev && addrList.some((a: any) => a.id === prev)) {
            return prev;
          }
          return null;
        });
      }
    } catch (err) {
      console.error('Addresses fetch failed:', err);
    } finally {
      setLoadingAddresses(false);
    }
  };

  const handleSaveAddress = async () => {
    if (!token) return;
    
    // Front-end Validations
    if (!addrFullName.trim()) {
      setAddressFormError('Full Name is required');
      return;
    }
    if (!addrMobileNumber.trim() || !/^\d{10}$/.test(addrMobileNumber.trim())) {
      setAddressFormError('Mobile Number must be exactly 10 digits');
      return;
    }
    if (!addrStreet.trim()) {
      setAddressFormError('Address Line 1 is required');
      return;
    }
    if (!addrCity.trim()) {
      setAddressFormError('Village / Town is required');
      return;
    }
    if (!addrDistrict.trim()) {
      setAddressFormError('District is required');
      return;
    }
    if (!addrState.trim()) {
      setAddressFormError('State is required');
      return;
    }
    if (!addrPostalCode.trim() || !/^\d{6}$/.test(addrPostalCode.trim())) {
      setAddressFormError('PIN Code must be exactly 6 digits');
      return;
    }

    setAddressFormError(null);
    const bodyData = {
      fullName: addrFullName.trim(),
      mobileNumber: addrMobileNumber.trim(),
      street: addrStreet.trim(),
      street2: addrStreet2.trim() || null,
      city: addrCity.trim(),
      district: addrDistrict.trim(),
      state: addrState.trim(),
      postalCode: addrPostalCode.trim(),
      isDefault: addrIsDefault,
    };

    try {
      const url = editingAddressId 
        ? `${API_BASE_URL}/addresses/${editingAddressId}` 
        : `${API_BASE_URL}/addresses`;
      const method = editingAddressId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(bodyData),
      });

      const json = await response.json();
      if (response.ok) {
        setShowAddressForm(false);
        setEditingAddressId(null);
        clearAddressForm();
        await fetchAddresses();
      } else {
        setAddressFormError(json.message || 'Failed to save address.');
      }
    } catch (err) {
      console.error('Save address failed:', err);
      setAddressFormError('Server communication failure.');
    }
  };

  const handleDeleteAddress = async (id: number) => {
    if (!token) return;
    const proceed = typeof window !== 'undefined' && typeof window.confirm === 'function'
      ? window.confirm('Are you sure you want to delete this address?')
      : true;

    if (!proceed) return;

    try {
      const response = await fetch(`${API_BASE_URL}/addresses/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.ok) {
        if (selectedAddressId === id) {
          setSelectedAddressId(null);
        }
        await fetchAddresses();
      } else {
        const json = await response.json();
        Alert.alert('Error', json.message || 'Failed to delete address.');
      }
    } catch (err) {
      console.error('Delete address failed:', err);
    }
  };

  const clearAddressForm = () => {
    setAddrFullName('');
    setAddrMobileNumber('');
    setAddrStreet('');
    setAddrStreet2('');
    setAddrCity('');
    setAddrDistrict('');
    setAddrState('');
    setAddrPostalCode('');
    setAddrIsDefault(false);
    setAddressFormError(null);
  };

  const openAddAddressForm = () => {
    clearAddressForm();
    setEditingAddressId(null);
    setShowAddressForm(true);
  };

  const openEditAddressForm = (addr: any) => {
    setAddrFullName(addr.fullName || '');
    setAddrMobileNumber(addr.mobileNumber || '');
    setAddrStreet(addr.street || '');
    setAddrStreet2(addr.street2 || '');
    setAddrCity(addr.city || '');
    setAddrDistrict(addr.district || '');
    setAddrState(addr.state || '');
    setAddrPostalCode(addr.postalCode || '');
    setAddrIsDefault(!!addr.isDefault);
    setAddressFormError(null);
    setEditingAddressId(addr.id);
    setShowAddressForm(true);
  };

  const fetchOrders = async () => {
    if (!token) return;
    try {
      const response = await fetch(`${API_BASE_URL}/orders`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const json = await response.json();
      if (json.status === 'success') {
        const mappedOrders = (json.data.orders || []).map((o: any) => ({
          ...o,
          paymentMethod: o.paymentMethod || 'Razorpay (UPI)',
        }));
        setOrders(mappedOrders);
      }
    } catch (err) {
      console.error('Orders fetch failed:', err);
    }
  };

  const fetchOrderById = async (id: number) => {
    if (!token) return;
    setLoadingOrderDetails(true);
    try {
      const response = await fetch(`${API_BASE_URL}/orders/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const json = await response.json();
      if (json.status === 'success') {
        setSelectedOrderDetails({
          ...json.data.order,
          paymentMethod: json.data.order?.paymentMethod || 'Razorpay (UPI)',
        });
      }
    } catch (err) {
      console.error('Order detail fetch failed:', err);
    } finally {
      setLoadingOrderDetails(false);
    }
  };

  const handleAddToCart = async (productId: number, quantity: number = 1) => {
    if (!token) return;
    try {
      const response = await fetch(`${API_BASE_URL}/cart/items`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ productId, quantity }),
      });
      const json = await response.json();

      if (response.ok) {
        Alert.alert('Cart Updated', 'Product successfully added to your shopping cart.');
        fetchCart();
      } else {
        Alert.alert('Stock Validation Error', json.message || 'Failed to add item.');
      }
    } catch (err) {
      console.error('Add to cart failed:', err);
    }
  };

  const handleBuyNow = async (productId: number, quantity: number = 1) => {
    if (!token) return;
    try {
      const response = await fetch(`${API_BASE_URL}/cart/items`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ productId, quantity }),
      });
      const json = await response.json();

      if (response.ok) {
        await fetchCart();
        setActiveTab('cart');
        setActiveScreen('checkout');
      } else {
        Alert.alert('Stock Validation Error', json.message || 'Failed to buy now.');
      }
    } catch (err) {
      console.error('Buy now failed:', err);
    }
  };

  const handleUpdateCartQuantity = async (itemId: number, newQty: number) => {
    if (!token) return;
    if (newQty <= 0) {
      handleRemoveCartItem(itemId);
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/cart/items/${itemId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ quantity: newQty }),
      });
      const json = await response.json();

      if (response.ok) {
        fetchCart();
      } else {
        Alert.alert('Stock Bound Warning', json.message || 'Cannot adjust quantity.');
      }
    } catch (err) {
      console.error('Update quantity failed:', err);
    }
  };

  const handleRemoveCartItem = async (itemId: number) => {
    if (!token) return;
    try {
      const response = await fetch(`${API_BASE_URL}/cart/items/${itemId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.ok) {
        fetchCart();
      }
    } catch (err) {
      console.error('Remove cart item failed:', err);
    }
  };

  const handleClearCart = async () => {
    if (!token) return;
    try {
      const response = await fetch(`${API_BASE_URL}/cart`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.ok) {
        setCartItems([]);
        setCartTotals({ subtotal: 0, discount: 0, total: 0 });
      }
    } catch (err) {
      console.error('Clear cart failed:', err);
    }
  };

  const handleWishlistToggle = async (productId: number) => {
    if (!token) return;
    const isWishlisted = wishlistItems.some(item => item.productId === productId);

    try {
      if (isWishlisted) {
        const response = await fetch(`${API_BASE_URL}/wishlist/${productId}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` },
        });
        if (response.ok) {
          fetchWishlist();
          Alert.alert('Wishlist', 'Product removed from wishlist.');
        }
      } else {
        const response = await fetch(`${API_BASE_URL}/wishlist`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ productId }),
        });
        if (response.ok) {
          fetchWishlist();
          Alert.alert('Wishlist', 'Product added to wishlist.');
        }
      }
    } catch (err) {
      console.error('Wishlist toggle error:', err);
    }
  };

  const loadRazorpayWebScript = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (typeof window === 'undefined') {
        resolve(false);
        return;
      }
      if ((window as any).Razorpay) {
        resolve(true);
        return;
      }
      const existingScript = document.querySelector(
        'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
      );
      if (existingScript) {
        existingScript.addEventListener('load', () => resolve(true));
        existingScript.addEventListener('error', () => resolve(false));
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handlePlaceOrder = async () => {
    if (!token) return;

    if (!selectedAddressId) {
      Alert.alert(
        'Delivery Address Required',
        'Please select a delivery address before placing your order.'
      );
      return;
    }

    if (!selectedPaymentMethod) {
      Alert.alert(
        'Payment Method Required',
        'Please select a payment method (Razorpay or Cash on Delivery) to proceed.'
      );
      return;
    }

    // ==========================================
    // CASH ON DELIVERY (COD) FLOW
    // ==========================================
    if (selectedPaymentMethod === 'COD') {
      try {
        setIsPlacingOrder(true);
        const response = await fetch(`${API_BASE_URL}/orders`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            addressId: selectedAddressId,
            paymentMethod: 'COD',
          }),
        });

        const json = await response.json();

        if (!response.ok) {
          Alert.alert(
            'Order Placement Failed',
            json.message || 'Failed to place Cash on Delivery order.'
          );
          return;
        }

        const createdOrder = json.data?.order;
        const confirmedOrder = {
          ...createdOrder,
          id: createdOrder?.id || (orders.length > 0 ? orders[0]?.id : 1),
          orderNumber: createdOrder?.id ? `KK${String(createdOrder.id).padStart(8, '0')}` : undefined,
          status: 'CONFIRMED',
          paymentStatus: 'PENDING',
          paymentMethod: 'Cash on Delivery',
          totalAmount: createdOrder?.totalAmount || cartTotals.total,
          createdAt: createdOrder?.createdAt || new Date().toISOString(),
          address: addresses.find((a) => a.id === selectedAddressId),
          items: createdOrder?.items || cartItems,
          payments: [
            {
              status: 'PENDING',
              method: 'Cash on Delivery',
              razorpayOrderId: json.data?.payment?.razorpayOrderId,
            },
          ],
        };

        setLastPlacedOrder(confirmedOrder);
        await fetchOrders();
        await fetchCart();
        setSelectedPaymentMethod(null);
        setActiveScreen('confirmation');
      } catch (error: any) {
        console.error('Cash on Delivery Order Error:', error);
        Alert.alert(
          'Order Placement Failed',
          error?.message || 'Could not place Cash on Delivery order.'
        );
      } finally {
        setIsPlacingOrder(false);
      }
      return;
    }

    // ==========================================
    // RAZORPAY ONLINE PAYMENT FLOW
    // ==========================================
    try {
      setIsPlacingOrder(true);
      // Step 1: Create the order and Razorpay order on the backend
      const response = await fetch(`${API_BASE_URL}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          addressId: selectedAddressId,
          paymentMethod: 'RAZORPAY',
        }),
      });

      const json = await response.json();

      if (!response.ok) {
        Alert.alert(
          'Checkout Failed',
          json.message || 'Failed to create order.'
        );
        return;
      }

      // Step 2: Get Razorpay order details from backend
      const razorpayOrderId =
        json.data?.payment?.razorpayOrderId ||
        json.data?.razorpayOrderId;

      const amount =
        json.data?.payment?.amount ||
        json.data?.order?.totalAmount ||
        json.data?.order?.total ||
        cartTotals.total;

      if (!razorpayOrderId) {
        Alert.alert(
          'Payment Error',
          'Razorpay order ID was not received from the server.'
        );
        return;
      }

      // Step 3: Open Razorpay checkout modal
      const options = {
        description: 'KisanKart Agriculture Order',
        image: 'https://i.imgur.com/3g7nmJC.png',
        currency: 'INR',
        key: 'rzp_test_TPwn3pNGAEgMkL',
        amount: Math.round(Number(amount) * 100),
        name: 'KisanKart',
        order_id: razorpayOrderId,
        prefill: {
          email: userProfile?.email || '',
          contact: userProfile?.farmerProfile?.phoneNumber || '',
          name: userProfile?.farmerProfile?.name || '',
        },
        theme: {
          color: '#2E7D32',
        },
      };

      let paymentData: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      };

      if (Platform.OS === 'web') {
        const isLoaded = await loadRazorpayWebScript();
        if (!isLoaded || typeof (window as any).Razorpay !== 'function') {
          Alert.alert(
            'Payment Error',
            'Razorpay Checkout SDK failed to load. Please check your internet connection.'
          );
          return;
        }

        paymentData = await new Promise((resolve, reject) => {
          const webOptions = {
            ...options,
            handler: function (resp: any) {
              resolve({
                razorpay_order_id: resp.razorpay_order_id,
                razorpay_payment_id: resp.razorpay_payment_id,
                razorpay_signature: resp.razorpay_signature,
              });
            },
            modal: {
              ondismiss: function () {
                reject({ description: 'Payment modal closed by user.' });
              },
            },
          };

          try {
            const rzp = new (window as any).Razorpay(webOptions);
            rzp.on('payment.failed', function (resp: any) {
              reject({
                description: resp.error?.description || resp.error?.reason || 'Payment failed.',
              });
            });
            rzp.open();
          } catch (err: any) {
            reject({ description: err?.message || 'Failed to initialize Razorpay checkout.' });
          }
        });
      } else {
        paymentData = await RazorpayCheckout.open(options);
      }

      console.log('RAZORPAY SUCCESS:', paymentData);

      // Step 4: Verify payment on backend
      const verifyResponse = await fetch(
        `${API_BASE_URL}/payments/verify`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            razorpay_order_id: paymentData.razorpay_order_id,
            razorpay_payment_id: paymentData.razorpay_payment_id,
            razorpay_signature: paymentData.razorpay_signature,
          }),
        }
      );

      const verifyJson = await verifyResponse.json();

      if (verifyResponse.ok) {
        const createdOrder = json.data?.order;
        const confirmedOrder = {
          ...createdOrder,
          id: createdOrder?.id || (orders.length > 0 ? orders[0]?.id : 1),
          orderNumber: createdOrder?.id ? `KK${String(createdOrder.id).padStart(8, '0')}` : undefined,
          status: 'CONFIRMED',
          paymentStatus: 'PAID',
          paymentMethod: 'Razorpay (UPI)',
          totalAmount: createdOrder?.totalAmount || amount,
          createdAt: createdOrder?.createdAt || new Date().toISOString(),
          address: addresses.find((a) => a.id === selectedAddressId),
          items: createdOrder?.items || cartItems,
          payments: [
            {
              status: 'PAID',
              method: 'Razorpay (UPI)',
              ...(verifyJson.data?.payment || {}),
            },
          ],
        };
        setLastPlacedOrder(confirmedOrder);
        await fetchOrders();
        await fetchCart();
        setSelectedPaymentMethod(null);
        setActiveScreen('confirmation');
      } else {
        Alert.alert(
          'Payment Verification Failed',
          verifyJson.message || 'Payment could not be verified.'
        );
      }
    } catch (error: any) {
      console.error('Razorpay Payment Error:', error);
      Alert.alert(
        'Payment Cancelled',
        error?.description || 'Payment was cancelled or failed.'
      );
    } finally {
      setIsPlacingOrder(false);
    }
  };
  const handleLogout = async () => {
    await AsyncStorage.multiRemove(['kisankart_token', 'kisankart_user']);
    setToken(null);
    setUserProfile(null);
    setAuthError(null);
    setEmail('');
    setPassword('');
    setShowPassword(false);
    setCartItems([]);
    setWishlistItems([]);
    setOrders([]);
    setAddresses([]);
    setSelectedAddressId(null);
    setActiveScreen('list');
    setSelectedProductId(null);
    setSelectedProductDetails(null);
    setSelectedDetailImage(null);
    setCurrentImageIndex(0);
    setSelectedOrderDetails(null);
    setLastPlacedOrder(null);
  };

  const handleDeactivateAccount = async () => {
    if (!confirm('Are you sure you want to deactivate your account?\n\nYou will be logged out and cannot log back in until platform support reactivates your account.')) return;
    if (!confirm('CONFIRM DEACTIVATION:\n\nDo you want to proceed with account deactivation?')) return;

    try {
      const response = await fetch(`${API_BASE_URL}/auth/deactivate`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        alert('Account deactivated successfully. You are now logged out.');
        handleLogout();
      } else {
        const json = await response.json();
        alert(json.message || 'Failed to deactivate account.');
      }
    } catch (err) {
      console.error(err);
      alert('Network error.');
    }
  };

  const handleDeleteAccount = async () => {
    if (!confirm('WARNING: Account Deletion\n\nAre you sure you want to permanently delete/anonymize your account? This action is irreversible.')) return;
    if (!confirm('FINAL CONFIRMATION:\n\nAll personal data (saved addresses, profiles) will be scrubbed. Order records will be kept anonymously for regulatory history.\n\nProceed with deletion?')) return;

    try {
      const response = await fetch(`${API_BASE_URL}/auth/delete`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        alert('Your account has been deleted/anonymized successfully.');
        handleLogout();
      } else {
        const json = await response.json();
        alert(json.message || 'Failed to delete account.');
      }
    } catch (err) {
      console.error(err);
      alert('Network error.');
    }
  };

  const handleAuthSubmit = async () => {
    setAuthError(null);
    setAuthLoading(true);

    try {
      if (isLogin) {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });

        const json = await response.json();

        if (!response.ok) {
          setAuthError(json.message || 'Authentication failed');
          setAuthLoading(false);
          return;
        }

        if (json.data.user.role !== 'FARMER') {
          setAuthError('Unauthorized: Access restricted to Farmers only.');
          setAuthLoading(false);
          return;
        }

        setToken(json.data.token);
          setUserProfile(json.data.user);

          await AsyncStorage.setItem('kisankart_token', json.data.token);
          await AsyncStorage.setItem(
            'kisankart_user',
            JSON.stringify(json.data.user)
          );
      } else {
        // Register / OTP Flow
        if (!isOtpSent) {
          const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
          if (!fullName) {
            setAuthError('First and Last names are required');
            setAuthLoading(false);
            return;
          }

          const response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
              email, 
              password, 
              role: 'FARMER', 
              name: fullName, 
              phoneNumber 
            }),
          });

          const json = await response.json();

          if (!response.ok) {
            if (json.errors) {
              const firstErrorPath = Object.keys(json.errors)[0];
              const errorMsg = json.errors[firstErrorPath]?._errors?.[0] || 'Validation failed';
              setAuthError(`${firstErrorPath}: ${errorMsg}`);
            } else {
              setAuthError(json.message || 'Registration failed');
            }
            setAuthLoading(false);
            return;
          }

          setIsOtpSent(true);
          setOtpCooldown(60);
          setAuthError('Verification OTP sent! Please check your phone for the 6-digit OTP.');
        } else {
          // Verify OTP and Log in
          if (!otpCode) {
            setAuthError('Please enter the 6-digit OTP code');
            setAuthLoading(false);
            return;
          }

          const response = await fetch(`${API_BASE_URL}/auth/verify-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, code: otpCode }),
          });

          const json = await response.json();

          if (!response.ok) {
            setAuthError(json.message || 'OTP verification failed');
            setAuthLoading(false);
            return;
          }

          // Verification success: Log in automatically
          setToken(json.data.token);
          setUserProfile(json.data.user);

          // Save session for persistent login
          await AsyncStorage.setItem(
            'kisankart_token',
            json.data.token
          );

          await AsyncStorage.setItem(
            'kisankart_user',
            JSON.stringify(json.data.user)
          );

          // Clean up states
          setFirstName('');
          setLastName('');
          setOtpCode('');
          setIsOtpSent(false);
        }
      }
    } catch (err) {
      console.error('Auth request failed:', err);
      setAuthError('Backend connection error: The server is offline.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (otpCooldown > 0) return;
    setAuthError(null);
    setAuthLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/resend-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const json = await response.json();

      if (!response.ok) {
        setAuthError(json.message || 'Failed to resend OTP');
      } else {
        setOtpCooldown(60);
        setAuthCodeReset();
        setAuthError('Verification OTP sent! Please check your phone for the 6-digit OTP.');
      }
    } catch (err) {
      console.error('Resend OTP request failed:', err);
      setAuthError('Backend offline.');
    } finally {
      setAuthLoading(false);
    }
  };

  const setAuthCodeReset = () => {
    setOtpCode('');
  };

  const handleHeroSlideCta = (categoryKeyword: string) => {
    const matched = categories.find(c =>
      c.name.toLowerCase().includes(categoryKeyword.toLowerCase())
    );
    if (matched) {
      setSelectedCatId(matched.id);
    } else {
      setSelectedCatId(null);
      setSearchQuery(categoryKeyword);
    }
    setActiveTab('home');
    setActiveScreen('list');
  };

  const handleForgotPasswordRequest = async () => {
    if (!forgotEmail || !forgotEmail.includes('@')) {
      setAuthError('Please enter a valid registered email address');
      return;
    }
    setAuthError(null);
    setAuthLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail.trim() }),
      });

      const json = await response.json();

      if (!response.ok) {
        setAuthError(json.message || 'Failed to process password reset request');
        setAuthLoading(false);
        return;
      }

      setForgotVerificationId(json.data?.verificationId || json.verificationId || null);
      setForgotCooldown(60);
      setForgotStep('reset');
      setAuthError('OTP sent! Please check your registered mobile number.');
    } catch (err) {
      console.error('Forgot password error:', err);
      setAuthError('Connection error: Could not reach backend server.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResetPasswordSubmit = async () => {
    if (!resetCode || resetCode.trim().length !== 6) {
      setAuthError('Please enter the 6-digit reset code');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setAuthError('New password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setAuthError('Passwords do not match');
      return;
    }

    setAuthError(null);
    setAuthLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: forgotEmail.trim(),
          resetCode: resetCode.trim(),
          verificationId: forgotVerificationId || undefined,
          newPassword: newPassword,
        }),
      });

      const json = await response.json();

      if (!response.ok) {
        setAuthError(json.message || 'Failed to reset password');
        setAuthLoading(false);
        return;
      }

      setForgotStep('success');
      setAuthError(null);
    } catch (err) {
      console.error('Reset password submit error:', err);
      setAuthError('Connection error: Could not reach backend server.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleProductSelect = (id: number) => {
    setSelectedProductId(id);
    setActiveScreen('details');
    fetchProductDetails(id);
    if (typeof window !== 'undefined' && window.history && window.history.pushState) {
      window.history.pushState({ screen: 'details', productId: id }, '', `#product-${id}`);
    }
  };

  const handleBackToHome = () => {
    setSelectedProductId(null);
    setSelectedProductDetails(null);
    setSelectedDetailImage(null);
    setCurrentImageIndex(0);
    setActiveScreen('list');
    if (typeof window !== 'undefined' && window.history && window.history.pushState) {
      window.history.pushState(null, '', ' ');
    }
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCatId(null);
    setSelectedBrand('');
    setMinPrice('');
    setMaxPrice('');
    setSelectedAvailability('all');
    setSelectedSort('relevance');
    setSelectedDiscountFilter('all');
    setShowFilterPanel(false);
    fetchProducts();
  };

  // Navigation State Ref to ensure BackHandler always has the latest state without stale closures
  const navStateRef = useRef({
    token,
    userProfile,
    activeTab,
    activeScreen,
    selectedProductId,
    selectedCatId,
    searchQuery,
    selectedOrderDetails,
    checkoutStep,
    showFilterPanel,
    showAddressForm,
    showUserDropdown,
    isForgotPassword,
    forgotStep,
    selectedBrand,
    minPrice,
    maxPrice,
    selectedDiscountFilter,
    selectedAvailability,
  });

  useEffect(() => {
    navStateRef.current = {
      token,
      userProfile,
      activeTab,
      activeScreen,
      selectedProductId,
      selectedCatId,
      searchQuery,
      selectedOrderDetails,
      checkoutStep,
      showFilterPanel,
      showAddressForm,
      showUserDropdown,
      isForgotPassword,
      forgotStep,
      selectedBrand,
      minPrice,
      maxPrice,
      selectedDiscountFilter,
      selectedAvailability,
    };
  });

  // Track tab navigation history stack so back button can step back through previously visited tabs
  const tabHistoryRef = useRef<Array<'home' | 'wishlist' | 'cart' | 'orders' | 'profile'>>(['home']);

  useEffect(() => {
    const history = tabHistoryRef.current;
    if (history[history.length - 1] !== activeTab) {
      history.push(activeTab);
    }
  }, [activeTab]);

  // Android Hardware Back Button navigation listener
  useEffect(() => {
    const onHardwareBackPress = () => {
      const state = navStateRef.current;

      // 1. Overlay dropdowns and modals: dismiss them first
      if (state.showUserDropdown) {
        setShowUserDropdown(false);
        return true;
      }
      if (state.showFilterPanel) {
        setShowFilterPanel(false);
        return true;
      }
      if (state.showAddressForm) {
        setShowAddressForm(false);
        return true;
      }

      // 2. Unauthenticated flows (Forgot Password steps)
      if (!state.token || !state.userProfile) {
        if (state.isForgotPassword) {
          if (state.forgotStep === 'reset') {
            setForgotStep('request');
            setAuthError(null);
            return true;
          }
          if (state.forgotStep === 'request') {
            setIsForgotPassword(false);
            setAuthError(null);
            return true;
          }
        }
        // At login/register root: let Android exit/minimize
        return false;
      }

      // 3. Authenticated Deep Screens
      // Dedicated Product Details Screen -> return to previous Product Listing / screen
      if (state.activeScreen === 'details') {
        handleBackToHome();
        return true;
      }

      // Checkout flow
      if (state.activeScreen === 'checkout') {
        if (state.checkoutStep === 'payment') {
          setCheckoutStep('address');
          return true;
        }
        setActiveScreen('list');
        return true;
      }

      // Order confirmation screen
      if (state.activeScreen === 'confirmation') {
        setActiveScreen('list');
        return true;
      }

      // Order Details screen (in Orders tab)
      if (state.activeTab === 'orders' && state.selectedOrderDetails) {
        setSelectedOrderDetails(null);
        return true;
      }

      // 4. Product Listing on Home tab: step back through active search/category/filters
      if (state.activeTab === 'home' && state.activeScreen === 'list') {
        if (state.searchQuery && state.searchQuery.trim() !== '') {
          setSearchQuery('');
          return true;
        }

        if (state.selectedCatId !== null) {
          setSelectedCatId(null);
          return true;
        }

        if (
          state.selectedBrand !== '' ||
          state.minPrice !== '' ||
          state.maxPrice !== '' ||
          state.selectedDiscountFilter !== 'all' ||
          state.selectedAvailability !== 'all'
        ) {
          clearFilters();
          return true;
        }

        // At clean Home screen root: genuinely no previous navigation screen
        return false;
      }

      // 5. Other tabs ('wishlist', 'cart', 'orders', 'profile') on list screen
      if (state.activeScreen === 'list') {
        const history = tabHistoryRef.current;
        while (history.length > 0 && history[history.length - 1] === state.activeTab) {
          history.pop();
        }
        if (history.length > 0) {
          const prevTab = history.pop()!;
          setActiveTab(prevTab);
          return true;
        } else if (state.activeTab !== 'home') {
          setActiveTab('home');
          return true;
        }
      }

      // Genuinely no previous navigation screen: retain normal Android app exit behavior
      return false;
    };

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      onHardwareBackPress
    );

    return () => {
      subscription.remove();
    };
  }, []);

  const getStatusStep = (status: string) => {
    const steps = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];
    return steps.indexOf(status.toUpperCase());
  };

  const getUserDisplayName = () => {
    if (userProfile?.farmerProfile?.name) {
      return userProfile.farmerProfile.name;
    }
    if (userProfile?.name) {
      return userProfile.name;
    }
    if (userProfile?.email) {
      const emailPrefix = userProfile.email.split('@')[0];
      return emailPrefix.charAt(0).toUpperCase() + emailPrefix.slice(1);
    }
    return 'Account';
  };

  // Show a short loading state while checking the saved login session.
  if (isRestoringSession) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="dark" />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#2E7D32" />
          <Text style={{ marginTop: 12, color: '#4b5563' }}>Restoring your session...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // 1. Render Unauthenticated Login/Register Screen
  if (!token || !userProfile) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="dark" />
        <ScrollView contentContainerStyle={styles.authScroll}>
          <View style={styles.authContainer}>
            <View style={{ alignItems: 'center', marginBottom: 20 }}>
              <Text style={{ fontSize: 40 }}>🌱</Text>
              <Text style={styles.brandTitle}>KisanKart</Text>
              <Text style={styles.brandSubtitle}>Everything Farmers Need, In One Place</Text>
            </View>

            {isForgotPassword ? (
              <View style={{ width: '100%' }}>
                <Text style={styles.authSectionHeader}>Reset Your Password</Text>
                <Text style={{ fontSize: 13, color: '#4b5563', marginBottom: 16, textAlign: 'center', lineHeight: 18 }}>
                  {forgotStep === 'request' && 'Enter your registered email address to receive a secure SMS verification code.'}
                  {forgotStep === 'reset' && 'Enter the 6-digit OTP sent to your registered mobile number and create a new password.'}
                  {forgotStep === 'success' && 'Your password has been successfully reset!'}
                </Text>

                {authError && (
                  <View style={[
                    styles.errorBox, 
                    (authError.includes('sent') || authError.includes('successful') || authError.includes('exists')) ? { borderColor: '#2d6a4f', backgroundColor: '#e9f5ed' } : {}
                  ]}>
                    <Text style={[
                      styles.errorText, 
                      (authError.includes('sent') || authError.includes('successful') || authError.includes('exists')) ? { color: '#2d6a4f' } : {}
                    ]}>
                      {authError}
                    </Text>
                  </View>
                )}

                {forgotStep === 'request' && (
                  <>
                    <View style={styles.inputGroup}>
                      <Text style={styles.inputLabel}>Registered Email Address</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="name@farm.com"
                        placeholderTextColor="#9ca3af"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        value={forgotEmail}
                        onChangeText={setForgotEmail}
                      />
                    </View>

                    <TouchableOpacity 
                      style={styles.submitBtn} 
                      onPress={handleForgotPasswordRequest}
                      disabled={authLoading}
                    >
                      {authLoading ? (
                        <ActivityIndicator color="#ffffff" size="small" />
                      ) : (
                        <Text style={styles.submitBtnText}>Send Reset Code</Text>
                      )}
                    </TouchableOpacity>
                  </>
                )}

                {forgotStep === 'reset' && (
                  <>

                    <View style={styles.inputGroup}>
                      <Text style={styles.inputLabel}>6-Digit Reset OTP</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="e.g. 123456"
                        placeholderTextColor="#9ca3af"
                        keyboardType="numeric"
                        maxLength={6}
                        value={resetCode}
                        onChangeText={(txt) => setResetCode(txt.replace(/[^0-9]/g, '').slice(0, 6))}
                      />
                    </View>

                    <View style={styles.inputGroup}>
                      <Text style={styles.inputLabel}>New Password</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="Minimum 6 characters"
                        placeholderTextColor="#9ca3af"
                        secureTextEntry
                        value={newPassword}
                        onChangeText={setNewPassword}
                      />
                    </View>

                    <View style={styles.inputGroup}>
                      <Text style={styles.inputLabel}>Confirm New Password</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="Re-enter new password"
                        placeholderTextColor="#9ca3af"
                        secureTextEntry
                        value={confirmNewPassword}
                        onChangeText={setConfirmNewPassword}
                      />
                    </View>

                    <TouchableOpacity 
                      style={styles.submitBtn} 
                      onPress={handleResetPasswordSubmit}
                      disabled={authLoading}
                    >
                      {authLoading ? (
                        <ActivityIndicator color="#ffffff" size="small" />
                      ) : (
                        <Text style={styles.submitBtnText}>Reset Password</Text>
                      )}
                    </TouchableOpacity>

                    <TouchableOpacity 
                      style={[styles.toggleBtn, forgotCooldown > 0 && { opacity: 0.6 }]} 
                      onPress={handleForgotPasswordRequest}
                      disabled={forgotCooldown > 0 || authLoading}
                    >
                      <Text style={styles.toggleBtnText}>
                        {forgotCooldown > 0 ? `Resend Code in ${forgotCooldown}s` : 'Resend Code'}
                      </Text>
                    </TouchableOpacity>
                  </>
                )}

                {forgotStep === 'success' && (
                  <View style={{ alignItems: 'center', marginVertical: 12 }}>
                    <Text style={{ fontSize: 36, marginBottom: 8 }}>✅</Text>
                    <Text style={{ fontSize: 15, fontWeight: 'bold', color: '#2d6a4f', textAlign: 'center', marginBottom: 16 }}>
                      Password Updated Successfully!
                    </Text>
                    <TouchableOpacity 
                      style={[styles.submitBtn, { width: '100%' }]} 
                      onPress={() => {
                        setIsForgotPassword(false);
                        setForgotStep('request');
                        setIsLogin(true);
                        setPassword('');
                        setAuthError('Please sign in with your new password.');
                      }}
                    >
                      <Text style={styles.submitBtnText}>Proceed to Sign In</Text>
                    </TouchableOpacity>
                  </View>
                )}

                <TouchableOpacity 
                  style={[styles.toggleBtn, { marginTop: 12 }]} 
                  onPress={() => {
                    setIsForgotPassword(false);
                    setForgotStep('request');
                    setAuthError(null);
                  }}
                >
                  <Text style={[styles.toggleBtnText, { color: '#6b7280' }]}>
                    ← Back to Sign In
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <Text style={styles.authSectionHeader}>
                  {isLogin ? 'Farmer App Sign In' : 'Create Farmer Account'}
                </Text>

                {authError && (
                  <View style={[
                    styles.errorBox, 
                    (authError.includes('successful') || authError.includes('sent')) && { borderColor: '#2d6a4f', backgroundColor: '#e9f5ed' }
                  ]}>
                    <Text style={[styles.errorText, (authError.includes('successful') || authError.includes('sent')) && { color: '#2d6a4f' }]}>
                      {authError}
                    </Text>
                  </View>
                )}

                {!isLogin && isOtpSent ? (
                  <>
                    <Text style={{ fontSize: 13, color: '#4b5563', marginBottom: 15, textAlign: 'center', lineHeight: 18 }}>
                      A 6-digit verification code has been sent via SMS to your mobile phone. Please enter it below to verify your identity and activate your account.
                    </Text>

                    <View style={styles.inputGroup}>
                      <Text style={styles.inputLabel}>Verification OTP Code</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="e.g. 123456"
                        placeholderTextColor="#9ca3af"
                        keyboardType="numeric"
                        value={otpCode}
                        onChangeText={(txt) => setOtpCode(txt.replace(/[^0-9]/g, '').slice(0, 6))}
                      />
                    </View>

                    <TouchableOpacity 
                      style={styles.submitBtn} 
                      onPress={handleAuthSubmit}
                      disabled={authLoading}
                    >
                      {authLoading ? (
                        <ActivityIndicator color="#ffffff" size="small" />
                      ) : (
                        <Text style={styles.submitBtnText}>Verify OTP & Create Account</Text>
                      )}
                    </TouchableOpacity>

                    <TouchableOpacity 
                      style={[styles.toggleBtn, otpCooldown > 0 && { opacity: 0.6 }]} 
                      onPress={handleResendOtp}
                      disabled={otpCooldown > 0 || authLoading}
                    >
                      <Text style={styles.toggleBtnText}>
                        {otpCooldown > 0 ? `Resend OTP in ${otpCooldown}s` : 'Resend OTP'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                      style={styles.toggleBtn} 
                      onPress={() => {
                        setIsOtpSent(false);
                        setAuthError(null);
                      }}
                    >
                      <Text style={[styles.toggleBtnText, { color: '#6b7280' }]}>
                        ← Change Registration Details
                      </Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <>
                    {!isLogin && (
                      <>
                        <View style={{ flexDirection: 'row', gap: 10 }}>
                          <View style={[styles.inputGroup, { flex: 1 }]}>
                            <Text style={styles.inputLabel}>First Name</Text>
                            <TextInput
                              style={styles.input}
                              placeholder="Rajesh"
                              placeholderTextColor="#9ca3af"
                              value={firstName}
                              onChangeText={setFirstName}
                            />
                          </View>

                          <View style={[styles.inputGroup, { flex: 1 }]}>
                            <Text style={styles.inputLabel}>Last Name</Text>
                            <TextInput
                              style={styles.input}
                              placeholder="Kumar"
                              placeholderTextColor="#9ca3af"
                              value={lastName}
                              onChangeText={setLastName}
                            />
                          </View>
                        </View>

                        <View style={styles.inputGroup}>
                          <Text style={styles.inputLabel}>Phone Number</Text>
                          <TextInput
                            style={styles.input}
                            placeholder="e.g. 9988776655"
                            placeholderTextColor="#9ca3af"
                            keyboardType="phone-pad"
                            value={phoneNumber}
                            onChangeText={(txt) => setPhoneNumber(txt.replace(/[^0-9]/g, '').slice(0, 10))}
                          />
                        </View>
                      </>
                    )}

                    <View style={styles.inputGroup}>
                      <Text style={styles.inputLabel}>Email Address</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="name@farm.com"
                        placeholderTextColor="#9ca3af"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        value={email}
                        onChangeText={setEmail}
                      />
                    </View>

                    <View style={styles.inputGroup}>
                      <Text style={styles.inputLabel}>Password</Text>
                      <View style={styles.passwordContainer}>
                        <TextInput
                          style={[styles.input, styles.passwordInput]}
                          placeholder="••••••••"
                          placeholderTextColor="#9ca3af"
                          secureTextEntry={!showPassword}
                          value={password}
                          onChangeText={setPassword}
                        />
                        <TouchableOpacity
                          style={styles.passwordToggleBtn}
                          onPress={() => setShowPassword(prev => !prev)}
                          activeOpacity={0.7}
                        >
                          <Text style={styles.passwordToggleText}>
                            {showPassword ? 'Hide' : 'Show'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>

                    {isLogin && (
                      <View style={{ alignItems: 'flex-end', marginTop: -2, marginBottom: 14 }}>
                        <TouchableOpacity 
                          onPress={() => {
                            setIsForgotPassword(true);
                            setForgotStep('request');
                            setForgotEmail(email || '');
                            setResetCode('');
                            setNewPassword('');
                            setConfirmNewPassword('');
                            setForgotVerificationId(null);
                            setAuthError(null);
                          }}
                        >
                          <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </>
                )}

                {(!(!isLogin && isOtpSent)) && (
                  <>
                    <TouchableOpacity 
                      style={styles.submitBtn} 
                      onPress={handleAuthSubmit}
                      disabled={authLoading}
                    >
                      {authLoading ? (
                        <ActivityIndicator color="#ffffff" size="small" />
                      ) : (
                        <Text style={styles.submitBtnText}>
                          {isLogin ? 'Sign In' : 'Register Account'}
                        </Text>
                      )}
                    </TouchableOpacity>

                    <TouchableOpacity 
                      style={styles.toggleBtn} 
                      onPress={() => {
                        setIsLogin(!isLogin);
                        setAuthError(null);
                        setShowPassword(false);
                      }}
                    >
                      <Text style={styles.toggleBtnText}>
                        {isLogin ? "Don't have an account? Register" : "Already have an account? Sign In"}
                      </Text>
                    </TouchableOpacity>
                  </>
                )}
              </>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Curated Deals of the Day (products with active discount)
 // Curated Deals of the Day (products with active discount)
const dealProducts = products.filter(
  p => p.discountPrice && p.discountPrice < p.price && p.availability
);

// Curated Popular Products (in-stock products with good inventory or featured)
const popularProducts = products
  .filter(p => p.availability)
  .slice(0, 10);

  // Reusable polished Product Card for horizontal carousels & responsive grid
  const renderProductCard = (p: Product, isHorizontal = false) => {
    const validImgs = getValidProductImages(p);
    const hasValidImage = validImgs.length > 0 && !failedImages[p.id];
    const displayImage = hasValidImage ? validImgs[0] : '';
    const isWish = wishlistItems.some(item => item.productId === p.id);
    const discountPercent = p.discountPrice 
      ? Math.round(((p.price - p.discountPrice) / p.price) * 100)
      : 0;

    const cardWidth = isHorizontal 
      ? (isDesktop ? 220 : 190)
      : (isDesktop ? '23.5%' : isTablet ? '48.5%' : '100%');

    return (
      <View 
        key={p.id} 
        style={[
          styles.productCard, 
          isHorizontal 
            ? { width: cardWidth, marginRight: 12, flexShrink: 0 } 
            : { width: cardWidth }
        ]}
      >
        {/* Clickable Image Target */}
        <TouchableOpacity activeOpacity={0.9} onPress={() => handleProductSelect(p.id)}>
          <View style={{ position: 'relative' }}>
            {hasValidImage ? (
              <Image 
                source={{ uri: displayImage }} 
                style={[styles.productImage, isHorizontal && { height: 130 }]} 
                resizeMode="cover"
                onError={() => {
                  setFailedImages(prev => ({ ...prev, [p.id]: true }));
                }}
              />
            ) : (
              <View style={[styles.noImageCardPlaceholder, isHorizontal && { height: 130 }]}>
                <Feather name="image" size={24} color="#9ca3af" />
                <Text style={styles.noImageCardText}>No Image Available</Text>
              </View>
            )}

            {p.discountPrice && (
              <View style={styles.discountBadge}>
                <Text style={styles.discountBadgeText}>{discountPercent}% OFF</Text>
              </View>
            )}

            {/* Floating Wishlist Button */}
            <TouchableOpacity 
              style={styles.wishlistHeartBtn} 
              onPress={() => handleWishlistToggle(p.id)}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Text style={{ fontSize: 16 }}>{isWish ? '❤️' : '🤍'}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>

        {/* Clickable Info Target */}
        <TouchableOpacity 
          activeOpacity={0.9} 
          onPress={() => handleProductSelect(p.id)}
          style={styles.productDetails}
        >
          <Text style={styles.productBrand}>{p.brand}</Text>
          <Text numberOfLines={2} style={styles.productName}>{p.name}</Text>
          <Text style={styles.productUnit}>Unit: {p.unit}</Text>

          <View style={styles.priceRow}>
            {p.discountPrice ? (
              <>
                <Text style={styles.productPrice}>₹{p.discountPrice}</Text>
                <Text style={styles.originalPrice}>₹{p.price}</Text>
              </>
            ) : (
              <Text style={styles.productPrice}>₹{p.price}</Text>
            )}
          </View>

          <Text numberOfLines={1} style={styles.sellerLabel}>
            By {p.seller?.businessName || 'Verified Farmer Vendor'}
          </Text>

          <View style={{ marginTop: 4 }}>
            {p.availability ? (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={styles.stockBadgeGreen}>✓ In Stock</Text>
                {p.inventory?.stock !== undefined && (
                  <Text style={{ fontSize: 11, color: '#059669', marginLeft: 4 }}>({p.inventory.stock})</Text>
                )}
              </View>
            ) : (
              <Text style={styles.stockBadgeRed}>Out of Stock</Text>
            )}
          </View>
        </TouchableOpacity>

        {/* Action Buttons: Add to Cart & Buy Now */}
        <View style={{ paddingHorizontal: 12, paddingBottom: 12, gap: 6, marginTop: 'auto' }}>
          <TouchableOpacity 
            style={[styles.submitBtn, { height: 34, marginTop: 0 }, !p.availability && { backgroundColor: '#9ca3af' }]} 
            onPress={() => handleAddToCart(p.id, 1)}
            disabled={!p.availability}
            activeOpacity={0.8}
          >
            <Text style={[styles.submitBtnText, { fontSize: 12 }]}>Add to Cart</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.submitBtn, { height: 34, marginTop: 0, backgroundColor: '#2d6a4f' }, !p.availability && { backgroundColor: '#d1d5db' }]} 
            onPress={() => handleProductSelect(p.id)}
            disabled={!p.availability}
            activeOpacity={0.8}
          >
            <Text style={[styles.submitBtnText, { fontSize: 12, color: '#ffffff' }]}>Buy Now</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // 2. Render Authenticated Farmer Web Application
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      
      {/* ==========================================
          WEB NAVBAR / HEADER (mimics true desktop bar)
          ========================================== */}
      <View style={styles.webHeader}>
        {/* Top Header Row */}
        <View style={styles.headerTopRow}>
          <TouchableOpacity 
            style={styles.headerLeft}
            onPress={() => { setActiveTab('home'); setActiveScreen('list'); setSelectedProductId(null); }}
            activeOpacity={0.8}
          >
            <Text style={{ fontSize: 24, marginRight: 6 }}>🌱</Text>
            <Text style={styles.headerLogo}>KisanKart</Text>
          </TouchableOpacity>

          {/* Desktop Search Bar (integrated in center on wide screens) */}
          {isDesktop && (
            <View style={styles.desktopSearchWrapper}>
              <Feather name="search" size={18} color="#2d6a4f" style={{ marginRight: 8 }} />
              <TextInput
                style={styles.headerSearchInput}
                placeholder="Search seeds, fertilizers, tools & more"
                placeholderTextColor="#6b7280"
                value={searchQuery}
                onChangeText={(txt) => {
                  setSearchQuery(txt);
                  setActiveTab('home');
                  setActiveScreen('list');
                }}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Feather name="x" size={16} color="#6b7280" />
                </TouchableOpacity>
              )}
            </View>
          )}

          <View style={styles.headerRight}>
            {weather && (
              <View style={styles.weatherCard}>
                <Text style={styles.weatherLabel}>
                  {weather.city}: {weather.temp}°C {weather.icon}
                </Text>
              </View>
            )}

            {/* Notification Bell */}
            <TouchableOpacity 
              style={styles.navBtn} 
              onPress={() => Alert.alert('Notifications', 'You have no unread notifications. Orders and farming advisories will appear here.')}
              accessibilityLabel="Notifications"
            >
              <Text style={{ fontSize: 18 }}>🔔</Text>
              <View style={styles.notificationDot} />
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.navBtn, activeTab === 'wishlist' && styles.navBtnActive]} 
              onPress={() => { setActiveTab('wishlist'); setActiveScreen('list'); }}
              accessibilityLabel="Wishlist"
            >
              <Text style={{ fontSize: 18 }}>❤️</Text>
              {wishlistItems.length > 0 && (
                <View style={styles.badgeCountRed}>
                  <Text style={styles.badgeText}>{wishlistItems.length}</Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.navBtn, activeTab === 'cart' && styles.navBtnActive]} 
              onPress={() => { setActiveTab('cart'); setActiveScreen('list'); }}
              accessibilityLabel="Cart"
            >
              <Text style={{ fontSize: 18 }}>🛒</Text>
              {cartItems.length > 0 && (
                <View style={styles.badgeCountGreen}>
                  <Text style={styles.badgeText}>{cartItems.length}</Text>
                </View>
              )}
            </TouchableOpacity>

            <View style={{ position: 'relative', zIndex: 1000 }}>
              <TouchableOpacity 
                style={[styles.navBtn, activeTab === 'profile' && styles.navBtnActive]} 
                onPress={() => setShowUserDropdown(!showUserDropdown)}
                accessibilityLabel="Account Menu"
              >
                <Text style={styles.navText}>👤 {isDesktop ? getUserDisplayName() : ''}</Text>
              </TouchableOpacity>

              {showUserDropdown && (
                <View style={styles.dropdownMenu}>
                  <Text style={styles.dropdownHeader}>Your Account</Text>
                  
                  <TouchableOpacity 
                    style={styles.dropdownItem} 
                    onPress={() => { setShowUserDropdown(false); setActiveTab('profile'); }}
                  >
                    <Text style={styles.dropdownItemText}>👤 My Profile</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={styles.dropdownItem} 
                    onPress={() => { setShowUserDropdown(false); setActiveTab('orders'); setSelectedOrderDetails(null); }}
                  >
                    <Text style={styles.dropdownItemText}>📦 Orders</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={styles.dropdownItem} 
                    onPress={() => { setShowUserDropdown(false); alert('Coupons feature coming soon!'); }}
                  >
                    <Text style={styles.dropdownItemText}>🎟 Coupons</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={styles.dropdownItem} 
                    onPress={() => { setShowUserDropdown(false); alert('Rewards feature coming soon!'); }}
                  >
                    <Text style={styles.dropdownItemText}>🎁 Rewards</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={styles.dropdownItem} 
                    onPress={() => { setShowUserDropdown(false); alert('KisanKart Plus feature coming soon!'); }}
                  >
                    <Text style={styles.dropdownItemText}>✦ KisanKart Plus</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={styles.dropdownItem} 
                    onPress={() => { setShowUserDropdown(false); setActiveTab('profile'); }}
                  >
                    <Text style={styles.dropdownItemText}>📍 Saved Addresses</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={styles.dropdownItem} 
                    onPress={() => { setShowUserDropdown(false); setActiveTab('wishlist'); }}
                  >
                    <Text style={styles.dropdownItemText}>♡ Wishlist</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={styles.dropdownItem} 
                    onPress={() => { setShowUserDropdown(false); alert('Gift Cards feature coming soon!'); }}
                  >
                    <Text style={styles.dropdownItemText}>💳 Gift Cards</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={styles.dropdownItem} 
                    onPress={() => { setShowUserDropdown(false); Alert.alert('Notifications', 'You have no unread notifications.'); }}
                  >
                    <Text style={styles.dropdownItemText}>🔔 Notifications</Text>
                  </TouchableOpacity>

                  <View style={{ borderTopWidth: 1, borderColor: '#f3f4f6', marginTop: 4, paddingTop: 4 }}>
                    <TouchableOpacity 
                      style={styles.dropdownItem} 
                      onPress={() => { setShowUserDropdown(false); handleLogout(); }}
                    >
                      <Text style={[styles.dropdownItemText, { color: '#ef4444' }]}>↪ Logout</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Mobile Search Bar (prominent dedicated row on mobile/tablet) */}
        {!isDesktop && (
          <View style={styles.mobileSearchWrapper}>
            <Feather name="search" size={18} color="#2d6a4f" style={{ marginRight: 8 }} />
            <TextInput
              style={styles.mobileSearchInput}
              placeholder="Search seeds, fertilizers, tools & more"
              placeholderTextColor="#6b7280"
              value={searchQuery}
              onChangeText={(txt) => {
                setSearchQuery(txt);
                setActiveTab('home');
                setActiveScreen('list');
              }}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Feather name="x" size={16} color="#6b7280" />
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      {/* Main Body */}
      <View style={styles.container}>
        
        {/* ==========================================
            TAB: HOME / PRODUCTS
            ========================================== */}
        {activeTab === 'home' && (
          <View style={{ flex: 1 }}>
            {activeScreen === 'list' ? (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                
                {/* Flipkart-Style Agriculture Carousel Slider */}
                <View 
                  style={[styles.sliderContainer, { height: isDesktop ? 280 : 195 }]}
                  {...(Platform.OS === 'web' ? {
                    onMouseEnter: () => setIsSliderPaused(true),
                    onMouseLeave: () => setIsSliderPaused(false),
                  } : {})}
                  {...heroPanResponder.panHandlers}
                >
                  {/* Current Active Slide */}
                  <View style={styles.sliderSlide}>
                    <Image 
                      source={{ uri: HERO_SLIDES[activeSlideIndex].imageUrl }} 
                      style={styles.sliderImage}
                      resizeMode="cover"
                    />
                    <View style={styles.sliderOverlay}>
                      <View style={[styles.sliderContent, { maxWidth: isDesktop ? '60%' : '100%' }]}>
                        <View style={[styles.sliderBadge, { backgroundColor: HERO_SLIDES[activeSlideIndex].accentColor }]}>
                          <Text style={styles.sliderBadgeText}>{HERO_SLIDES[activeSlideIndex].tag}</Text>
                        </View>
                        <Text style={[styles.sliderTitle, !isDesktop && { fontSize: 16, lineHeight: 20, marginBottom: 4 }]} numberOfLines={2}>
                          {HERO_SLIDES[activeSlideIndex].title}
                        </Text>
                        <Text style={[styles.sliderSubtitle, !isDesktop && { fontSize: 11, lineHeight: 15 }]} numberOfLines={2}>
                          {HERO_SLIDES[activeSlideIndex].subtitle}
                        </Text>
                        <View style={{ flexDirection: 'row', gap: 10, marginTop: isDesktop ? 14 : 8 }}>
                          <TouchableOpacity 
                            style={[styles.sliderCtaPrimary, !isDesktop && { paddingHorizontal: 12, paddingVertical: 6 }]}
                            onPress={() => handleHeroSlideCta(HERO_SLIDES[activeSlideIndex].categoryKeyword)}
                            activeOpacity={0.8}
                          >
                            <Text style={styles.sliderCtaPrimaryText}>{HERO_SLIDES[activeSlideIndex].ctaText} →</Text>
                          </TouchableOpacity>
                          <TouchableOpacity 
                            style={[styles.sliderCtaSecondary, !isDesktop && { paddingHorizontal: 12, paddingVertical: 6 }]}
                            onPress={() => { setSelectedCatId(null); setSearchQuery(''); }}
                            activeOpacity={0.8}
                          >
                            <Text style={styles.sliderCtaSecondaryText}>All Products</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  </View>

                  {/* Dot Indicators */}
                  <View style={styles.sliderDotsContainer}>
                    {HERO_SLIDES.map((slide, idx) => {
                      const isActive = idx === activeSlideIndex;
                      return (
                        <TouchableOpacity
                          key={slide.id}
                          style={[styles.sliderDot, isActive && styles.sliderDotActive]}
                          onPress={() => setActiveSlideIndex(idx)}
                          accessibilityLabel={`Slide ${idx + 1}`}
                        />
                      );
                    })}
                  </View>
                </View>

                {/* Quick Category Chips Row (Flipkart / Blinkit Style) */}
                <View style={styles.categoryChipsContainer}>
                  <ScrollView 
                    horizontal 
                    showsHorizontalScrollIndicator={false} 
                    contentContainerStyle={styles.categoryChipsContent}
                  >
                    <TouchableOpacity 
                      style={[styles.categoryChip, selectedCatId === null && styles.categoryChipActive]} 
                      onPress={() => setSelectedCatId(null)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.categoryChipText, selectedCatId === null && styles.categoryChipTextActive]}>
                        🌾 All
                      </Text>
                    </TouchableOpacity>
                    {categories.map((cat) => {
                      const isSelected = selectedCatId === cat.id;
                      return (
                        <TouchableOpacity 
                          key={cat.id} 
                          style={[styles.categoryChip, isSelected && styles.categoryChipActive]} 
                          onPress={() => {
                            if (selectedCatId === cat.id) {
                              setSelectedCatId(null);
                            } else {
                              setSelectedCatId(cat.id);
                            }
                          }}
                          activeOpacity={0.8}
                        >
                          <Text style={[styles.categoryChipText, isSelected && styles.categoryChipTextActive]}>
                            {getCategoryEmoji(cat.name)} {cat.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>

                {/* Trust & Safety Agri Banner */}
                <View style={styles.trustBanner}>
                  <View style={styles.trustItem}>
                    <Text style={styles.trustIcon}>🌱</Text>
                    <Text style={styles.trustText}>100% Genuine Agri-Inputs</Text>
                  </View>
                  <View style={styles.trustDivider} />
                  <View style={styles.trustItem}>
                    <Text style={styles.trustIcon}>🔒</Text>
                    <Text style={styles.trustText}>Secure Checkout</Text>
                  </View>
                  <View style={styles.trustDivider} />
                  <View style={styles.trustItem}>
                    <Text style={styles.trustIcon}>✓</Text>
                    <Text style={styles.trustText}>Verified Sellers</Text>
                  </View>
                </View>

                {catalogError && (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{catalogError}</Text>
                  </View>
                )}

                {/* Deals of the Day (Curated discounted agriculture inputs) */}
                {(!searchQuery && selectedCatId === null && dealProducts.length > 0) && (
                  <View style={styles.dealSection}>
                    <View style={styles.sectionHeaderRow}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={styles.dealSectionTitle}>🔥 Deals of the Day</Text>
                        <View style={styles.dealBadgePill}>
                          <Text style={styles.dealBadgePillText}>Limited Agri Offers</Text>
                        </View>
                      </View>
                      <TouchableOpacity 
                        onPress={() => setSelectedDiscountFilter('10')}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.viewAllBtnText}>View All Deals &rarr;</Text>
                      </TouchableOpacity>
                    </View>
                    <ScrollView 
                      horizontal 
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.horizontalProductsContent}
                    >
                      {dealProducts.map(p => renderProductCard(p, true))}
                    </ScrollView>
                  </View>
                )}

                {/* Popular in Farming Section (Curated in-stock farming essentials) */}
                {(!searchQuery && selectedCatId === null && popularProducts.length > 0) && (
                  <View style={styles.dealSection}>
                    <View style={styles.sectionHeaderRow}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={styles.dealSectionTitle}>⭐ Popular in Farming</Text>
                        <View style={[styles.dealBadgePill, { backgroundColor: '#e0f2fe', borderColor: '#bae6fd' }]}>
                          <Text style={[styles.dealBadgePillText, { color: '#0284c7' }]}>High Demand</Text>
                        </View>
                      </View>
                      <Text style={{ fontSize: 12, color: '#6b7280', fontWeight: '500' }}>
                        {popularProducts.length} items
                      </Text>
                    </View>
                    <ScrollView 
                      horizontal 
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.horizontalProductsContent}
                    >
                      {popularProducts.map(p => renderProductCard(p, true))}
                    </ScrollView>
                  </View>
                )}

                {/* Left filter + right products container */}
                <View style={[styles.catalogWorkspace, { flexDirection: isDesktop ? 'row' : 'column' }]}>
                  {/* Left Sidebar Filter (Desktop only) */}
                  {isDesktop && (
                    <View style={styles.sidebarFilter}>
                      <Text style={styles.filterTitle}>Filter Options</Text>
                      
                      {/* Price Range */}
                      <View style={{ marginBottom: 14 }}>
                        <Text style={styles.filterSubLabel}>Price Range</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, width: '100%' }}>
                          <TextInput 
                            style={[styles.sidebarInput, { flex: 1 }]} 
                            placeholder="Min ₹" 
                            placeholderTextColor="#9ca3af" 
                            keyboardType="numeric" 
                            value={minPrice} 
                            onChangeText={(txt) => setMinPrice(txt.replace(/[^0-9]/g, ''))} 
                          />
                          <Text style={{ color: '#4b5563' }}>-</Text>
                          <TextInput 
                            style={[styles.sidebarInput, { flex: 1 }]} 
                            placeholder="Max ₹" 
                            placeholderTextColor="#9ca3af" 
                            keyboardType="numeric" 
                            value={maxPrice} 
                            onChangeText={(txt) => setMaxPrice(txt.replace(/[^0-9]/g, ''))} 
                          />
                        </View>
                      </View>

                      {/* Brand */}
                      <View style={{ marginBottom: 14 }}>
                        <Text style={styles.filterSubLabel}>Brand / Manufacturer</Text>
                        <TextInput style={styles.sidebarInputWide} placeholder="e.g. IFFCO, Falcon" placeholderTextColor="#9ca3af" value={selectedBrand} onChangeText={setSelectedBrand} />
                      </View>

                      {/* Availability */}
                      <View style={{ marginBottom: 14 }}>
                        <Text style={styles.filterSubLabel}>Availability</Text>
                        <View style={{ flexDirection: 'row', gap: 6 }}>
                          <TouchableOpacity 
                            style={[styles.smallFilterBtn, selectedAvailability === 'all' && styles.smallFilterBtnActive]}
                            onPress={() => setSelectedAvailability('all')}
                          >
                            <Text style={[styles.smallFilterBtnText, selectedAvailability === 'all' && styles.smallFilterBtnTextActive]}>All</Text>
                          </TouchableOpacity>
                          <TouchableOpacity 
                            style={[styles.smallFilterBtn, selectedAvailability === 'in_stock' && styles.smallFilterBtnActive]}
                            onPress={() => setSelectedAvailability('in_stock')}
                          >
                            <Text style={[styles.smallFilterBtnText, selectedAvailability === 'in_stock' && styles.smallFilterBtnTextActive]}>In Stock</Text>
                          </TouchableOpacity>
                        </View>
                      </View>

                      {/* Sort By */}
                      <View style={{ marginBottom: 14 }}>
                        <Text style={styles.filterSubLabel}>Sort By</Text>
                        <View style={styles.selectWrapper}>
                          <select 
                            value={selectedSort} 
                            onChange={(e) => setSelectedSort(e.target.value)}
                            style={styles.webSelect}
                          >
                            <option value="relevance">Relevance</option>
                            <option value="price_low">Price: Low to High</option>
                            <option value="price_high">Price: High to Low</option>
                            <option value="newest">Newest</option>
                            <option value="discount">Discount</option>
                          </select>
                        </View>
                      </View>

                      {/* Discount Filter */}
                      <View style={{ marginBottom: 14 }}>
                        <Text style={styles.filterSubLabel}>Discount</Text>
                        <View style={styles.selectWrapper}>
                          <select 
                            value={selectedDiscountFilter} 
                            onChange={(e) => setSelectedDiscountFilter(e.target.value)}
                            style={styles.webSelect}
                          >
                            <option value="all">All Discounts</option>
                            <option value="10">10%+ OFF</option>
                            <option value="20">20%+ OFF</option>
                            <option value="30">30%+ OFF</option>
                          </select>
                        </View>
                      </View>

                      {/* Apply & Reset Buttons */}
                      <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                        <TouchableOpacity style={[styles.submitBtn, { flex: 1, height: 38, marginTop: 0 }]} onPress={fetchProducts}>
                          <Text style={styles.submitBtnText}>Apply</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.submitBtn, { flex: 1, height: 38, marginTop: 0, backgroundColor: '#6b7280' }]} onPress={clearFilters}>
                          <Text style={styles.submitBtnText}>Reset</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}

                  {/* Top filter trigger (Tablet & Mobile only) */}
                  {!isDesktop && (
                    <View style={{ marginBottom: 10 }}>
                      <TouchableOpacity style={styles.filterTrigger} onPress={() => setShowFilterPanel(!showFilterPanel)}>
                        <Text style={styles.filterTriggerText}>⚙️ Filter Parameters</Text>
                      </TouchableOpacity>
                      {showFilterPanel && (
                        <View style={styles.filterPanel}>
                          <Text style={styles.filterTitle}>Filter Options</Text>
                          
                          <View style={styles.priceFilterRow}>
                            <TextInput 
                              style={[styles.filterInput, { flex: 1 }]} 
                              placeholder="Min Price" 
                              placeholderTextColor="#6b7280" 
                              keyboardType="numeric" 
                              value={minPrice} 
                              onChangeText={(txt) => setMinPrice(txt.replace(/[^0-9]/g, ''))} 
                            />
                            <Text style={{ color: '#374151', marginHorizontal: 4 }}>to</Text>
                            <TextInput 
                              style={[styles.filterInput, { flex: 1 }]} 
                              placeholder="Max Price" 
                              placeholderTextColor="#6b7280" 
                              keyboardType="numeric" 
                              value={maxPrice} 
                              onChangeText={(txt) => setMaxPrice(txt.replace(/[^0-9]/g, ''))} 
                            />
                          </View>

                          <View style={{ marginBottom: 10 }}>
                            <TextInput style={styles.sidebarInputWide} placeholder="Filter Brand" placeholderTextColor="#6b7280" value={selectedBrand} onChangeText={setSelectedBrand} />
                          </View>

                          <View style={{ marginBottom: 10 }}>
                            <Text style={styles.filterSubLabel}>Availability</Text>
                            <View style={{ flexDirection: 'row', gap: 6 }}>
                              <TouchableOpacity 
                                style={[styles.smallFilterBtn, selectedAvailability === 'all' && styles.smallFilterBtnActive]}
                                onPress={() => setSelectedAvailability('all')}
                              >
                                <Text style={[styles.smallFilterBtnText, selectedAvailability === 'all' && styles.smallFilterBtnTextActive]}>All</Text>
                              </TouchableOpacity>
                              <TouchableOpacity 
                                style={[styles.smallFilterBtn, selectedAvailability === 'in_stock' && styles.smallFilterBtnActive]}
                                onPress={() => setSelectedAvailability('in_stock')}
                              >
                                <Text style={[styles.smallFilterBtnText, selectedAvailability === 'in_stock' && styles.smallFilterBtnTextActive]}>In Stock</Text>
                              </TouchableOpacity>
                            </View>
                          </View>

                          <View style={{ marginBottom: 12 }}>
                            <Text style={styles.filterSubLabel}>Sort By</Text>
                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                              {[
                                { label: 'Relevance', value: 'relevance' },
                                { label: 'Price: Low to High', value: 'price_low' },
                                { label: 'Price: High to Low', value: 'price_high' },
                                { label: 'Newest', value: 'newest' },
                                { label: 'Discount', value: 'discount' },
                              ].map(opt => {
                                const isSelected = selectedSort === opt.value;
                                return (
                                  <TouchableOpacity
                                    key={opt.value}
                                    style={[
                                      styles.smallFilterBtn,
                                      { flex: undefined, paddingHorizontal: 10, paddingVertical: 6 },
                                      isSelected && styles.smallFilterBtnActive
                                    ]}
                                    onPress={() => setSelectedSort(opt.value)}
                                    activeOpacity={0.7}
                                  >
                                    <Text style={[
                                      styles.smallFilterBtnText,
                                      isSelected && styles.smallFilterBtnTextActive
                                    ]}>
                                      {opt.label}
                                    </Text>
                                  </TouchableOpacity>
                                );
                              })}
                            </View>
                          </View>

                          <View style={{ marginBottom: 12 }}>
                            <Text style={styles.filterSubLabel}>Discount</Text>
                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                              {[
                                { label: 'All', value: 'all' },
                                { label: '10%+', value: '10' },
                                { label: '20%+', value: '20' },
                                { label: '30%+', value: '30' },
                              ].map(opt => {
                                const isSelected = selectedDiscountFilter === opt.value;
                                return (
                                  <TouchableOpacity
                                    key={opt.value}
                                    style={[
                                      styles.smallFilterBtn,
                                      { flex: undefined, paddingHorizontal: 12, paddingVertical: 6 },
                                      isSelected && styles.smallFilterBtnActive
                                    ]}
                                    onPress={() => setSelectedDiscountFilter(opt.value)}
                                    activeOpacity={0.7}
                                  >
                                    <Text style={[
                                      styles.smallFilterBtnText,
                                      isSelected && styles.smallFilterBtnTextActive
                                    ]}>
                                      {opt.label}
                                    </Text>
                                  </TouchableOpacity>
                                );
                              })}
                            </View>
                          </View>

                          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                            <TouchableOpacity style={[styles.submitBtn, { flex: 1, height: 36, marginTop: 0 }]} onPress={() => { setShowFilterPanel(false); fetchProducts(); }}>
                              <Text style={styles.submitBtnText}>Apply</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.submitBtn, { flex: 1, height: 36, marginTop: 0, backgroundColor: '#6b7280' }]} onPress={clearFilters}>
                              <Text style={styles.submitBtnText}>Reset</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      )}
                    </View>
                  )}

                  {/* Right Products list */}
                  <View style={{ flex: 1, marginLeft: isDesktop ? 20 : 0 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <Text style={styles.catalogHeader}>
                        {searchQuery.trim() 
                          ? `Results for "${searchQuery}"`
                          : selectedCatId 
                            ? `${categories.find(c => c.id === selectedCatId)?.name || 'Filtered'} Products`
                            : '🌾 All Agriculture Products'
                        }
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={{ fontSize: 13, color: '#4b5563' }}>({getFilteredAndSortedProducts().length} products found)</Text>
                        {(searchQuery.trim() !== '' || selectedCatId !== null) && (
                          <TouchableOpacity onPress={clearFilters} style={styles.clearFilterChip} activeOpacity={0.7}>
                            <Text style={styles.clearFilterChipText}>Clear ✕</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>

                    {loadingProducts ? (
                      <ActivityIndicator size="large" color="#2d6a4f" style={{ marginTop: 40 }} />
                    ) : (
                      <View style={styles.productGrid}>
                        {getFilteredAndSortedProducts().map((p) => renderProductCard(p, false))}
                        {getFilteredAndSortedProducts().length === 0 && (
                          <View style={styles.emptyStateContainer}>
                            <Text style={{ fontSize: 40 }}>🔍</Text>
                            <Text style={styles.emptyStateTitle}>No Agricultural Inputs Found</Text>
                            <Text style={styles.emptyStateDesc}>Try adjusting your search keywords or price filters.</Text>
                            <TouchableOpacity 
                              style={[styles.submitBtn, { marginTop: 14, paddingHorizontal: 20, height: 38 }]} 
                              onPress={clearFilters}
                            >
                              <Text style={styles.submitBtnText}>Show All Products</Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    )}
                  </View>
                </View>
              </ScrollView>
            ) : (
              // Dedicated Product Details Screen
              <View style={{ flex: 1 }}>
                {loadingDetails || !selectedProductDetails ? (
                  <ActivityIndicator size="large" color="#2d6a4f" style={{ marginTop: 50 }} />
                ) : (
                  <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                    <View style={[styles.detailWorkspace, { flexDirection: isDesktop ? 'row' : 'column' }]}>
                      {/* Product Image on left with Carousel */}
                      <View style={{ flex: 1, alignItems: 'center' }}>
                        {(() => {
                          const detailValidImages = getValidProductImages(selectedProductDetails);
                          const totalDetailImages = detailValidImages.length;
                          const isDetailFailed = !!failedImages[selectedProductDetails.id];

                          const activeImageIndex = (selectedDetailImage && detailValidImages.indexOf(selectedDetailImage) !== -1)
                            ? detailValidImages.indexOf(selectedDetailImage)
                            : (currentImageIndex < totalDetailImages ? currentImageIndex : 0);

                          const currentDetailImage = totalDetailImages > 0 ? detailValidImages[activeImageIndex] : '';

                          const handlePrevDetailImage = () => {
                            if (totalDetailImages <= 1) return;
                            const newIdx = (activeImageIndex - 1 + totalDetailImages) % totalDetailImages;
                            setCurrentImageIndex(newIdx);
                            setSelectedDetailImage(detailValidImages[newIdx]);
                          };

                          const handleNextDetailImage = () => {
                            if (totalDetailImages <= 1) return;
                            const newIdx = (activeImageIndex + 1) % totalDetailImages;
                            setCurrentImageIndex(newIdx);
                            setSelectedDetailImage(detailValidImages[newIdx]);
                          };

                          const handleThumbnailClick = (imgUrl: string, idx: number) => {
                            setCurrentImageIndex(idx);
                            setSelectedDetailImage(imgUrl);
                          };

                          const detailPanResponder = PanResponder.create({
                            onStartShouldSetPanResponder: () => false,
                            onStartShouldSetPanResponderCapture: () => false,
                            onMoveShouldSetPanResponder: (_evt, gestureState) => {
                              if (totalDetailImages <= 1) return false;
                              const isHorizontal = Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.5;
                              const isSignificant = Math.abs(gestureState.dx) > 15;
                              return isHorizontal && isSignificant;
                            },
                            onMoveShouldSetPanResponderCapture: (_evt, gestureState) => {
                              if (totalDetailImages <= 1) return false;
                              const isHorizontal = Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.5;
                              const isSignificant = Math.abs(gestureState.dx) > 15;
                              return isHorizontal && isSignificant;
                            },
                            onPanResponderTerminationRequest: () => false,
                            onPanResponderRelease: (_evt, gestureState) => {
                              const SWIPE_THRESHOLD = 35;
                              if (gestureState.dx < -SWIPE_THRESHOLD) {
                                // Swiped LEFT -> NEXT image
                                handleNextDetailImage();
                              } else if (gestureState.dx > SWIPE_THRESHOLD) {
                                // Swiped RIGHT -> PREVIOUS image
                                handlePrevDetailImage();
                              }
                            },
                            onPanResponderTerminate: () => {},
                          });

                          return (
                            <>
                              <View style={styles.detailCarouselContainer} {...detailPanResponder.panHandlers}>
                                {totalDetailImages > 0 && !isDetailFailed ? (
                                  <>
                                    <Image 
                                      source={{ uri: currentDetailImage }} 
                                      style={styles.detailImage} 
                                      resizeMode="cover"
                                      onError={() => {
                                        setFailedImages(prev => ({ ...prev, [selectedProductDetails.id]: true }));
                                      }}
                                    />

                                    {/* Image Counter (bottom-center) */}
                                    {totalDetailImages > 1 && (
                                      <View style={styles.carouselCounter}>
                                        <Text style={styles.carouselCounterText}>
                                          {activeImageIndex + 1} / {totalDetailImages}
                                        </Text>
                                      </View>
                                    )}
                                  </>
                                ) : (
                                  <View style={styles.noImageDetailPlaceholder}>
                                    <Feather name="image" size={54} color="#9ca3af" />
                                    <Text style={styles.noImageDetailText}>No Image Available</Text>
                                  </View>
                                )}
                              </View>

                              {/* Thumbnails below */}
                              {totalDetailImages > 0 && !isDetailFailed && (
                                <View style={{ flexDirection: 'row', gap: 10, marginTop: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
                                  {detailValidImages.map((imgUrl: string, idx: number) => {
                                    const isSelected = activeImageIndex === idx;
                                    return (
                                      <TouchableOpacity 
                                        key={`${imgUrl}-${idx}`} 
                                        onPress={() => handleThumbnailClick(imgUrl, idx)}
                                        activeOpacity={0.8}
                                        style={{
                                          borderWidth: 2,
                                          borderColor: isSelected ? '#2d6a4f' : '#e5e7eb',
                                          borderRadius: 8,
                                          padding: 2,
                                          backgroundColor: '#ffffff',
                                          transform: isSelected ? [{ scale: 1.05 }] : [{ scale: 1.0 }],
                                        }}
                                      >
                                        <Image 
                                          source={{ uri: imgUrl }} 
                                          style={{ width: 60, height: 60, borderRadius: 6, resizeMode: 'cover' }} 
                                        />
                                      </TouchableOpacity>
                                    );
                                  })}
                                </View>
                              )}
                            </>
                          );
                        })()}
                      </View>

                      {/* Info on right */}
                      <View style={{ flex: 1, marginLeft: isDesktop ? 30 : 0, marginTop: isDesktop ? 0 : 20 }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Text style={styles.detailBrand}>{selectedProductDetails.brand}</Text>
                          <TouchableOpacity onPress={() => handleWishlistToggle(selectedProductDetails.id)}>
                            <Text style={{ fontSize: 24 }}>
                              {wishlistItems.some(item => item.productId === selectedProductDetails.id) ? '❤️' : '🤍'}
                            </Text>
                          </TouchableOpacity>
                        </View>
                        
                        <Text style={styles.detailName}>{selectedProductDetails.name}</Text>
                        <Text style={styles.detailUnit}>Unit details: {selectedProductDetails.unit}</Text>

                        <View style={styles.detailPriceRow}>
                          {selectedProductDetails.discountPrice ? (
                            <>
                              <Text style={styles.detailPrice}>₹{selectedProductDetails.discountPrice}</Text>
                              <Text style={styles.detailOriginal}>₹{selectedProductDetails.price}</Text>
                              <Text style={styles.detailDiscountPercent}>
                                ({Math.round(((selectedProductDetails.price - selectedProductDetails.discountPrice) / selectedProductDetails.price) * 100)}% OFF)
                              </Text>
                            </>
                          ) : (
                            <Text style={styles.detailPrice}>₹{selectedProductDetails.price}</Text>
                          )}
                        </View>

                        <View style={styles.badgeRow}>
                          <View style={[styles.weatherCard, { backgroundColor: selectedProductDetails.availability ? '#e9f5ed' : '#fef2f2', borderColor: selectedProductDetails.availability ? '#d8f3dc' : '#fee2e2' }]}>
                            <Text style={{ color: selectedProductDetails.availability ? '#2d6a4f' : '#ef4444', fontWeight: '700', fontSize: 13 }}>
                              {selectedProductDetails.availability ? `In Stock (${selectedProductDetails.inventory?.stock} left)` : 'Out of Stock'}
                            </Text>
                          </View>
                        </View>

                        <Text style={styles.detailSectionTitle}>Product Description</Text>
                        <Text style={styles.detailText}>{selectedProductDetails.description}</Text>

                        {selectedProductDetails.specifications && (
                          <>
                            <Text style={styles.detailSectionTitle}>Technical Specifications</Text>
                            <Text style={styles.detailText}>{selectedProductDetails.specifications}</Text>
                          </>
                        )}

                        <Text style={styles.detailSectionTitle}>Verified Vendor</Text>
                        <View style={styles.sellerCard}>
                          <Text style={styles.sellerName}>{selectedProductDetails.seller?.businessName}</Text>
                          <Text style={styles.sellerText}>📞 Phone: {selectedProductDetails.seller?.phoneNumber}</Text>
                          <Text style={styles.sellerText}>📍 Address: {selectedProductDetails.seller?.address}</Text>
                        </View>

                        {selectedProductDetails.availability && (
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20 }}>
                            <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#374151' }}>Quantity:</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#d1d5db', borderRadius: 6 }}>
                              <TouchableOpacity 
                                style={{ paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#f3f4f6', borderTopLeftRadius: 5, borderBottomLeftRadius: 5 }} 
                                onPress={() => setDetailQty(prev => Math.max(1, prev - 1))}
                              >
                                <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#374151' }}>-</Text>
                              </TouchableOpacity>
                              <Text style={{ paddingHorizontal: 16, fontSize: 15, fontWeight: 'bold', color: '#111827' }}>{detailQty}</Text>
                              <TouchableOpacity 
                                style={{ paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#f3f4f6', borderTopRightRadius: 5, borderBottomRightRadius: 5 }} 
                                onPress={() => setDetailQty(prev => {
                                  const stock = selectedProductDetails.inventory?.stock ?? 99;
                                  return Math.min(stock, prev + 1);
                                })}
                              >
                                <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#374151' }}>+</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        )}

                        <View style={{ flexDirection: isDesktop ? 'row' : 'column', gap: 12, marginTop: 24 }}>
                          <TouchableOpacity 
                            style={[
                              styles.submitBtn, 
                              { flex: 1, marginTop: 0 }, 
                              !selectedProductDetails.availability && { backgroundColor: '#9ca3af' }
                            ]} 
                            onPress={() => handleAddToCart(selectedProductDetails.id, detailQty)}
                            disabled={!selectedProductDetails.availability}
                          >
                            <Text style={styles.submitBtnText}>
                              {selectedProductDetails.availability ? 'Add to Cart' : 'Out of Stock'}
                            </Text>
                          </TouchableOpacity>

                          {selectedProductDetails.availability && (
                            <TouchableOpacity 
                              style={[
                                styles.submitBtn, 
                                { flex: 1, marginTop: 0, backgroundColor: '#2d6a4f' }
                              ]} 
                              onPress={() => handleBuyNow(selectedProductDetails.id, detailQty)}
                            >
                              <Text style={styles.submitBtnText}>Buy Now</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                    </View>
                  </ScrollView>
                )}
              </View>
            )}
          </View>
        )}

        {/* ==========================================
            TAB: WISHLIST
            ========================================== */}
        {activeTab === 'wishlist' && (
          <View style={{ flex: 1 }}>
            <Text style={styles.mainTabTitle}>My Saved Wishlist</Text>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
              <View style={[styles.wishlistGrid, { flexDirection: 'column' }]}>
                {wishlistItems.map((item) => (
                  <View key={item.id} style={styles.wishlistRow}>
                    <Image source={{ uri: failedImages[item.product.id] ? 'https://images.unsplash.com/photo-1464226184884-fa280b87c3a9?w=600&auto=format&fit=crop&q=80' : getProductImage(item.product) }} style={styles.cartRowImage} onError={() => setFailedImages(prev => ({ ...prev, [item.product.id]: true }))} />
                    <View style={{ flex: 1, marginLeft: 16 }}>
                      <Text style={styles.cartItemName}>{item.product.name}</Text>
                      <Text style={styles.cartItemSeller}>Brand: {item.product.brand}</Text>
                      <Text style={styles.cartItemPrice}>₹{item.product.discountPrice ?? item.product.price}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <TouchableOpacity 
                        style={[styles.submitBtn, { height: 36, paddingHorizontal: 16, marginTop: 0 }]} 
                        onPress={() => handleAddToCart(item.productId, 1)}
                      >
                        <Text style={[styles.submitBtnText, { fontSize: 13 }]}>Buy Now</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={[styles.submitBtn, { height: 36, paddingHorizontal: 16, marginTop: 0, backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fee2e2' }]} 
                        onPress={() => handleWishlistToggle(item.productId)}
                      >
                        <Text style={[styles.submitBtnText, { fontSize: 13, color: '#ef4444' }]}>Remove</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
                {wishlistItems.length === 0 && (
                  <View style={styles.emptyStateContainer}>
                    <Text style={{ fontSize: 40 }}>❤️</Text>
                    <Text style={styles.emptyStateTitle}>Your Wishlist is Empty</Text>
                    <Text style={styles.emptyStateDesc}>Save products here to easily purchase them later.</Text>
                  </View>
                )}
              </View>
            </ScrollView>
          </View>
        )}

        {/* ==========================================
            TAB: CART
            ========================================== */}
        {activeTab === 'cart' && (
          <View style={{ flex: 1 }}>
            {activeScreen === 'list' && (
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 16 }}>
                  <Text style={styles.mainTabTitle}>Shopping Cart</Text>
                  {cartItems.length > 0 && (
                    <TouchableOpacity 
                      style={styles.clearCartBtn}
                      onPress={handleClearCart}
                      accessibilityRole="button"
                      accessibilityLabel="Clear All Items"
                    >
                      <Feather name="trash-2" size={13} color="#dc2626" style={{ marginRight: 5 }} />
                      <Text style={styles.clearCartText}>Clear All Items</Text>
                    </TouchableOpacity>
                  )}
                </View>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                  <View style={[styles.cartLayout, { flexDirection: isDesktop ? 'row' : 'column' }]}>
                    
                    {/* Left: Cart items list */}
                    <View style={{ flex: 2 }}>
                      {cartItems.map((item) => (
                        <View key={item.id} style={styles.wishlistRow}>
                          <Image source={{ uri: failedImages[item.product.id] ? 'https://images.unsplash.com/photo-1464226184884-fa280b87c3a9?w=600&auto=format&fit=crop&q=80' : getProductImage(item.product) }} style={styles.cartRowImage} onError={() => setFailedImages(prev => ({ ...prev, [item.product.id]: true }))} />
                          <View style={{ flex: 1, marginLeft: 16 }}>
                            <Text numberOfLines={1} style={styles.cartItemName}>{item.product.name}</Text>
                            <Text style={styles.cartItemSeller}>Seller: {item.product.seller?.businessName}</Text>
                            <Text style={styles.cartItemPrice}>
                              ₹{item.product.discountPrice ?? item.product.price} / {item.product.unit}
                            </Text>
                            
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 12 }}>
                              <TouchableOpacity style={styles.qtyControl} onPress={() => handleUpdateCartQuantity(item.id, item.quantity - 1)}>
                                <Text style={{ color: '#2d6a4f', fontWeight: 'bold', fontSize: 16 }}>-</Text>
                              </TouchableOpacity>
                              <Text style={{ color: '#111827', fontWeight: 'bold', fontSize: 14 }}>{item.quantity}</Text>
                              <TouchableOpacity style={styles.qtyControl} onPress={() => handleUpdateCartQuantity(item.id, item.quantity + 1)}>
                                <Text style={{ color: '#2d6a4f', fontWeight: 'bold', fontSize: 16 }}>+</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                          <TouchableOpacity 
                            style={styles.cartRemoveBtn} 
                            onPress={() => handleRemoveCartItem(item.id)}
                            accessibilityRole="button"
                            accessibilityLabel="Remove item"
                            {...(Platform.OS === 'web' ? { title: "Remove item" } : {})}
                          >
                            <Feather name="trash-2" size={16} color="#ef4444" />
                          </TouchableOpacity>
                        </View>
                      ))}

                      {cartItems.length === 0 && (
                        <View style={styles.emptyStateContainer}>
                          <Text style={{ fontSize: 40 }}>🛒</Text>
                          <Text style={styles.emptyStateTitle}>Your Shopping Cart is Empty</Text>
                          <Text style={styles.emptyStateDesc}>Add items to cart and proceed to test sandbox checkout.</Text>
                        </View>
                      )}
                    </View>

                    {/* Right: Checkout summaries card */}
                    {cartItems.length > 0 && (
                      <View style={[styles.totalsCard, { flex: 1, marginLeft: isDesktop ? 20 : 0 }]}>
                        <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#1b4332', marginBottom: 12 }}>Cart Summary</Text>
                        <View style={styles.totalRow}><Text style={styles.totalLabel}>Subtotal</Text><Text style={styles.totalVal}>₹{cartTotals.subtotal}</Text></View>
                        <View style={styles.totalRow}><Text style={styles.totalLabel}>Discounts</Text><Text style={[styles.totalVal, { color: '#2d6a4f' }]}>-₹{cartTotals.discount}</Text></View>
                        <View style={[styles.totalRow, { borderTopWidth: 1, borderColor: '#e5e7eb', paddingTop: 10, marginTop: 10 }]}><Text style={[styles.totalLabel, { fontWeight: 'bold', color: '#111827' }]}>Grand Total</Text><Text style={[styles.totalVal, { fontWeight: 'bold', color: '#2d6a4f', fontSize: 16 }]}>₹{cartTotals.total}</Text></View>
                        
                        <TouchableOpacity 
                          style={[styles.submitBtn, { marginTop: 20 }]} 
                          onPress={() => {
                            setCheckoutStep('address');
                            setActiveScreen('checkout');
                          }}
                        >
                          <Text style={styles.submitBtnText}>Proceed to Checkout →</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                </ScrollView>
              </View>
            )}

            {activeScreen === 'checkout' && (
              // Step-Based Checkout Screen
              <View style={{ flex: 1 }}>
                {/* Step-Based Back Button */}
                {checkoutStep === 'payment' ? (
                  <TouchableOpacity 
                    style={styles.backButton} 
                    onPress={() => setCheckoutStep('address')}
                    accessibilityRole="button"
                    accessibilityLabel="Back to Address Selection"
                  >
                    <Text style={styles.backButtonText}>&larr; Back to Delivery Address</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity 
                    style={styles.backButton} 
                    onPress={() => setActiveScreen('list')}
                    accessibilityRole="button"
                    accessibilityLabel="Back to Cart"
                  >
                    <Text style={styles.backButtonText}>&larr; Back to Cart</Text>
                  </TouchableOpacity>
                )}

                {/* Checkout Progress Stepper */}
                <View style={styles.stepperContainer}>
                  <TouchableOpacity 
                    style={[styles.stepperStep, checkoutStep === 'address' ? styles.stepperStepActive : styles.stepperStepDone]}
                    onPress={() => setCheckoutStep('address')}
                  >
                    <View style={[styles.stepperBadge, checkoutStep === 'address' ? styles.stepperBadgeActive : styles.stepperBadgeDone]}>
                      <Text style={styles.stepperBadgeText}>
                        {checkoutStep === 'payment' && selectedAddressId ? '✓' : '1'}
                      </Text>
                    </View>
                    <Text style={[styles.stepperLabel, checkoutStep === 'address' && styles.stepperLabelActive]}>
                      1. Delivery Address
                    </Text>
                  </TouchableOpacity>

                  <View style={[styles.stepperLine, checkoutStep === 'payment' && styles.stepperLineActive]} />

                  <View style={[styles.stepperStep, checkoutStep === 'payment' && styles.stepperStepActive]}>
                    <View style={[styles.stepperBadge, checkoutStep === 'payment' ? styles.stepperBadgeActive : styles.stepperBadgeInactive]}>
                      <Text style={[styles.stepperBadgeText, checkoutStep !== 'payment' && { color: '#6b7280' }]}>2</Text>
                    </View>
                    <Text style={[styles.stepperLabel, checkoutStep === 'payment' && styles.stepperLabelActive]}>
                      2. Order Summary & Payment
                    </Text>
                  </View>
                </View>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                  {checkoutStep === 'address' ? (
                    /* STEP 1: Address Selection */
                    <View style={[styles.cartLayout, { flexDirection: isDesktop ? 'row' : 'column' }]}>
                      {/* Left: Addresses */}
                      <View style={{ flex: 2 }}>
                        <Text style={styles.detailSectionTitle}>Select Delivery Address</Text>
                        {loadingAddresses ? (
                          <ActivityIndicator size="small" color="#2d6a4f" style={{ marginVertical: 12 }} />
                        ) : !showAddressForm ? (
                          <View>
                            {addresses.length > 0 && (
                              <Text style={[styles.filterSubLabel, { marginBottom: 10, fontSize: 13 }]}>Saved Addresses</Text>
                            )}

                            {addresses.map((a) => {
                              const isSel = selectedAddressId === a.id;
                              return (
                                <View 
                                  key={a.id} 
                                  style={[styles.addressCard, isSel && styles.addressCardActive]}
                                >
                                  {isSel && (
                                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                                      <Text style={{ color: '#2d6a4f', fontWeight: 'bold', fontSize: 13 }}>✓ Selected for Delivery</Text>
                                    </View>
                                  )}
                                  <Text style={styles.addressCardName}>{a.fullName}</Text>
                                  <Text style={styles.addressCardText}>📞 {a.mobileNumber}</Text>
                                  <Text style={styles.addressCardText}>{a.street}{a.street2 ? `, ${a.street2}` : ''}</Text>
                                  <Text style={styles.addressCardText}>{a.city}, {a.district || ''}, {a.state} - {a.postalCode}</Text>
                                  
                                  <View style={styles.addressActionRow}>
                                    <TouchableOpacity 
                                      style={[
                                        styles.submitBtn, 
                                        { height: 30, paddingHorizontal: 12, marginTop: 0, flex: 0 },
                                        isSel && { backgroundColor: '#e9f5ed', borderWidth: 1, borderColor: '#d8f3dc' }
                                      ]}
                                      onPress={() => setSelectedAddressId(a.id)}
                                    >
                                      <Text style={[styles.submitBtnText, { fontSize: 11 }, isSel && { color: '#2d6a4f' }]}>
                                        {isSel ? 'Selected' : 'Select Address'}
                                      </Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity 
                                      style={{ justifyContent: 'center' }}
                                      onPress={(e: any) => { e.stopPropagation(); openEditAddressForm(a); }}
                                    >
                                      <Text style={styles.addressActionTextEdit}>Edit</Text>
                                    </TouchableOpacity>
                                    
                                    <TouchableOpacity 
                                      style={{ justifyContent: 'center' }}
                                      onPress={(e: any) => {
                                        e.stopPropagation();
                                        handleDeleteAddress(a.id);
                                      }}
                                    >
                                      <Text style={styles.addressActionTextDelete}>Delete</Text>
                                    </TouchableOpacity>
                                  </View>
                                </View>
                              );
                            })}

                            {addresses.length === 0 && (
                              <View style={styles.addressRequiredBox}>
                                <Text style={styles.addressRequiredText}>
                                  No delivery address added yet. Please add a delivery address to proceed.
                                </Text>
                              </View>
                            )}

                            <TouchableOpacity style={styles.addAddressBtn} onPress={openAddAddressForm}>
                              <Text style={styles.addAddressBtnText}>➕ Add Delivery Address</Text>
                            </TouchableOpacity>
                          </View>
                        ) : (
                          // Address Form
                          <View style={styles.addressFormCard}>
                            <Text style={styles.addressFormTitle}>
                              {editingAddressId ? '✏️ Edit Delivery Address' : '➕ Add Delivery Address'}
                            </Text>

                            <View style={styles.addressInputGroup}>
                              <Text style={styles.addressInputLabel}>Full Name *</Text>
                              <TextInput 
                                style={styles.addressInput} 
                                placeholder="e.g. Ramesh Kumar" 
                                placeholderTextColor="#9ca3af"
                                value={addrFullName} 
                                onChangeText={setAddrFullName} 
                              />
                            </View>

                            <View style={styles.addressInputGroup}>
                              <Text style={styles.addressInputLabel}>Mobile Number *</Text>
                              <TextInput 
                                style={styles.addressInput} 
                                placeholder="10-digit mobile number" 
                                placeholderTextColor="#9ca3af"
                                keyboardType="numeric"
                                maxLength={10}
                                value={addrMobileNumber} 
                                onChangeText={setAddrMobileNumber} 
                              />
                            </View>

                            <View style={styles.addressInputGroup}>
                              <Text style={styles.addressInputLabel}>Address Line 1 *</Text>
                              <TextInput 
                                style={styles.addressInput} 
                                placeholder="Flat, House no., Building, Sector" 
                                placeholderTextColor="#9ca3af"
                                value={addrStreet} 
                                onChangeText={setAddrStreet} 
                              />
                            </View>

                            <View style={styles.addressInputGroup}>
                              <Text style={styles.addressInputLabel}>Address Line 2 (Optional)</Text>
                              <TextInput 
                                style={styles.addressInput} 
                                placeholder="Area, Landmark" 
                                placeholderTextColor="#9ca3af"
                                value={addrStreet2} 
                                onChangeText={setAddrStreet2} 
                              />
                            </View>

                            <View style={styles.addressFormRow}>
                              <View style={styles.addressInputGroup}>
                                <Text style={styles.addressInputLabel}>Village / Town / City *</Text>
                                <TextInput 
                                  style={styles.addressInput} 
                                  placeholder="Village/City" 
                                  placeholderTextColor="#9ca3af"
                                  value={addrCity} 
                                  onChangeText={setAddrCity} 
                                />
                              </View>

                              <View style={styles.addressInputGroup}>
                                <Text style={styles.addressInputLabel}>District *</Text>
                                <TextInput 
                                  style={styles.addressInput} 
                                  placeholder="District" 
                                  placeholderTextColor="#9ca3af"
                                  value={addrDistrict} 
                                  onChangeText={setAddrDistrict} 
                                />
                              </View>
                            </View>

                            <View style={styles.addressFormRow}>
                              <View style={styles.addressInputGroup}>
                                <Text style={styles.addressInputLabel}>State *</Text>
                                <TextInput 
                                  style={styles.addressInput} 
                                  placeholder="State" 
                                  placeholderTextColor="#9ca3af"
                                  value={addrState} 
                                  onChangeText={setAddrState} 
                                />
                              </View>

                              <View style={styles.addressInputGroup}>
                                <Text style={styles.addressInputLabel}>PIN Code *</Text>
                                <TextInput 
                                  style={styles.addressInput} 
                                  placeholder="6-digit PIN" 
                                  placeholderTextColor="#9ca3af"
                                  keyboardType="numeric"
                                  maxLength={6}
                                  value={addrPostalCode} 
                                  onChangeText={setAddrPostalCode} 
                                />
                              </View>
                            </View>

                            {addressFormError && (
                              <Text style={styles.addressFormErrorText}>{addressFormError}</Text>
                            )}

                            <View style={styles.addressFormActions}>
                              <TouchableOpacity style={styles.saveAddressBtn} onPress={handleSaveAddress}>
                                <Text style={styles.saveAddressBtnText}>Save Address</Text>
                              </TouchableOpacity>
                              <TouchableOpacity style={styles.cancelAddressBtn} onPress={() => setShowAddressForm(false)}>
                                <Text style={styles.cancelAddressBtnText}>Cancel</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        )}
                      </View>

                      {/* Right: Step 1 Action Summary Card */}
                      <View style={[styles.totalsCard, { flex: 1, marginLeft: isDesktop ? 20 : 0 }]}>
                        <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#1b4332', marginBottom: 12 }}>Order Summary</Text>
                        <View style={styles.totalRow}><Text style={styles.totalLabel}>Items Count</Text><Text style={styles.totalVal}>{cartItems.length} items</Text></View>
                        <View style={styles.totalRow}><Text style={styles.totalLabel}>Order Subtotal</Text><Text style={styles.totalVal}>₹{cartTotals.total}</Text></View>
                        <View style={styles.totalRow}><Text style={styles.totalLabel}>Delivery Charge</Text><Text style={[styles.totalVal, { color: '#2d6a4f' }]}>FREE</Text></View>
                        <View style={[styles.totalRow, { borderTopWidth: 1, borderColor: '#e5e7eb', paddingTop: 10, marginTop: 10 }]}>
                          <Text style={[styles.totalLabel, { fontWeight: 'bold', color: '#111827' }]}>Grand Total</Text>
                          <Text style={[styles.totalVal, { fontWeight: 'bold', color: '#2d6a4f', fontSize: 16 }]}>₹{cartTotals.total}</Text>
                        </View>

                        {!selectedAddressId ? (
                          <Text style={{ color: '#dc2626', fontSize: 12, marginTop: 14, textAlign: 'center' }}>
                            ⚠️ Please choose a delivery address to proceed.
                          </Text>
                        ) : (
                          <Text style={{ color: '#2d6a4f', fontSize: 12, fontWeight: '600', marginTop: 14, textAlign: 'center' }}>
                            ✓ Address selected! Ready for payment.
                          </Text>
                        )}

                        <TouchableOpacity 
                          style={[
                            styles.submitBtn, 
                            { marginTop: 16 },
                            !selectedAddressId && { backgroundColor: '#9ca3af' }
                          ]} 
                          onPress={() => {
                            if (selectedAddressId) {
                              setCheckoutStep('payment');
                            } else {
                              Alert.alert('Address Required', 'Please select or add a delivery address to proceed.');
                            }
                          }}
                          disabled={!selectedAddressId}
                        >
                          <Text style={styles.submitBtnText}>Deliver to this Address & Continue →</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : (
                    /* STEP 2: Order Summary & Payment */
                    <View style={[styles.cartLayout, { flexDirection: isDesktop ? 'row' : 'column' }]}>
                      {/* Left: Address Recap + Items */}
                      <View style={{ flex: 2 }}>
                        {/* Selected Address Recap Box */}
                        {(() => {
                          const currentAddr = addresses.find(a => a.id === selectedAddressId);
                          return (
                            <View style={[styles.addressCard, styles.addressCardActive, { marginBottom: 20 }]}>
                              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                  <Text style={{ color: '#2d6a4f', fontWeight: 'bold', fontSize: 14 }}>📍 Delivering To:</Text>
                                </View>
                                <TouchableOpacity onPress={() => setCheckoutStep('address')}>
                                  <Text style={{ color: '#2d6a4f', fontWeight: 'bold', fontSize: 13, textDecorationLine: 'underline' }}>
                                    Change Address
                                  </Text>
                                </TouchableOpacity>
                              </View>
                              {currentAddr ? (
                                <>
                                  <Text style={styles.addressCardName}>{currentAddr.fullName} (📞 {currentAddr.mobileNumber})</Text>
                                  <Text style={styles.addressCardText}>{currentAddr.street}{currentAddr.street2 ? `, ${currentAddr.street2}` : ''}</Text>
                                  <Text style={styles.addressCardText}>{currentAddr.city}, {currentAddr.district || ''}, {currentAddr.state} - {currentAddr.postalCode}</Text>
                                </>
                              ) : (
                                <Text style={{ color: '#dc2626', fontSize: 13 }}>No address selected</Text>
                              )}
                            </View>
                          );
                        })()}

                        {/* Choose Payment Method */}
                        <View style={{ marginBottom: 20 }}>
                          <Text style={{ fontSize: 16, fontWeight: '700', color: '#1b4332', marginBottom: 12 }}>
                            Choose Payment Method
                          </Text>

                          {/* Option 1: Razorpay */}
                          <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={() => setSelectedPaymentMethod('RAZORPAY')}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              padding: 14,
                              borderRadius: 12,
                              borderWidth: 2,
                              borderColor: selectedPaymentMethod === 'RAZORPAY' ? '#2d6a4f' : '#e5e7eb',
                              backgroundColor: selectedPaymentMethod === 'RAZORPAY' ? '#f0fdf4' : '#ffffff',
                              marginBottom: 10,
                            }}
                          >
                            <View
                              style={{
                                width: 22,
                                height: 22,
                                borderRadius: 11,
                                borderWidth: 2,
                                borderColor: selectedPaymentMethod === 'RAZORPAY' ? '#2d6a4f' : '#9ca3af',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginRight: 14,
                              }}
                            >
                              {selectedPaymentMethod === 'RAZORPAY' && (
                                <View
                                  style={{
                                    width: 12,
                                    height: 12,
                                    borderRadius: 6,
                                    backgroundColor: '#2d6a4f',
                                  }}
                                />
                              )}
                            </View>

                            <View style={{ flex: 1 }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                                <Text style={{ fontSize: 15, fontWeight: '700', color: '#111827' }}>
                                  Razorpay
                                </Text>
                                <View style={{ backgroundColor: '#e0f2fe', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 }}>
                                  <Text style={{ fontSize: 11, color: '#0369a1', fontWeight: '600' }}>Instant Online</Text>
                                </View>
                              </View>
                              <Text style={{ fontSize: 13, color: '#4b5563', marginTop: 3 }}>
                                UPI • Cards • Net Banking
                              </Text>
                            </View>
                          </TouchableOpacity>

                          {/* Option 2: Cash on Delivery */}
                          <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={() => setSelectedPaymentMethod('COD')}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              padding: 14,
                              borderRadius: 12,
                              borderWidth: 2,
                              borderColor: selectedPaymentMethod === 'COD' ? '#2d6a4f' : '#e5e7eb',
                              backgroundColor: selectedPaymentMethod === 'COD' ? '#f0fdf4' : '#ffffff',
                            }}
                          >
                            <View
                              style={{
                                width: 22,
                                height: 22,
                                borderRadius: 11,
                                borderWidth: 2,
                                borderColor: selectedPaymentMethod === 'COD' ? '#2d6a4f' : '#9ca3af',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginRight: 14,
                              }}
                            >
                              {selectedPaymentMethod === 'COD' && (
                                <View
                                  style={{
                                    width: 12,
                                    height: 12,
                                    borderRadius: 6,
                                    backgroundColor: '#2d6a4f',
                                  }}
                                />
                              )}
                            </View>

                            <View style={{ flex: 1 }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                                <Text style={{ fontSize: 15, fontWeight: '700', color: '#111827' }}>
                                  Cash on Delivery
                                </Text>
                                <View style={{ backgroundColor: '#fef3c7', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 }}>
                                  <Text style={{ fontSize: 11, color: '#b45309', fontWeight: '600' }}>Pay at Doorstep</Text>
                                </View>
                              </View>
                              <Text style={{ fontSize: 13, color: '#4b5563', marginTop: 3 }}>
                                Pay when your order is delivered
                              </Text>
                            </View>
                          </TouchableOpacity>
                        </View>

                        <Text style={styles.detailSectionTitle}>Order Items ({cartItems.length})</Text>
                        {cartItems.map((item) => (
                          <View key={item.id} style={styles.checkoutItemRow}>
                            <View style={{ flex: 1, paddingRight: 10 }}>
                              <Text style={{ color: '#111827', fontWeight: '500' }}>{item.product.name}</Text>
                              <Text style={{ color: '#6b7280', fontSize: 12 }}>Qty: {item.quantity} × ₹{item.product.discountPrice ?? item.product.price}</Text>
                            </View>
                            <Text style={{ color: '#111827', fontWeight: 'bold', fontSize: 14 }}>
                              ₹{(item.product.discountPrice ?? item.product.price) * item.quantity}
                            </Text>
                          </View>
                        ))}
                      </View>

                      {/* Right: Payable Invoice */}
                      <View style={[styles.totalsCard, { flex: 1, marginLeft: isDesktop ? 20 : 0 }]}>
                        <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#1b4332', marginBottom: 12 }}>Payable Invoice</Text>
                        <View style={styles.totalRow}><Text style={styles.totalLabel}>Invoice Subtotal</Text><Text style={styles.totalVal}>₹{cartTotals.total}</Text></View>
                        <View style={styles.totalRow}><Text style={styles.totalLabel}>Delivery Charge</Text><Text style={[styles.totalVal, { color: '#2d6a4f' }]}>FREE</Text></View>
                        <View style={[styles.totalRow, { borderTopWidth: 1, borderColor: '#e5e7eb', paddingTop: 10, marginTop: 10 }]}><Text style={[styles.totalLabel, { fontWeight: 'bold', color: '#111827' }]}>Amount Payable</Text><Text style={[styles.totalVal, { fontWeight: 'bold', color: '#2d6a4f', fontSize: 16 }]}>₹{cartTotals.total}</Text></View>
                        
                        <View style={{ marginTop: 12, padding: 10, backgroundColor: selectedPaymentMethod ? '#f8fafc' : '#fffbeb', borderRadius: 8, borderWidth: 1, borderColor: selectedPaymentMethod ? '#e2e8f0' : '#fde68a' }}>
                          <Text style={{ color: selectedPaymentMethod ? '#334155' : '#92400e', fontSize: 12, textAlign: 'center', fontWeight: '500' }}>
                            {selectedPaymentMethod === 'RAZORPAY' && '💳 Selected: Razorpay (UPI • Cards • Net Banking)'}
                            {selectedPaymentMethod === 'COD' && '💵 Selected: Cash on Delivery (Pay at Doorstep)'}
                            {!selectedPaymentMethod && '⚠️ Please choose a payment method'}
                          </Text>
                        </View>
                        
                        <TouchableOpacity 
                          style={[
                            styles.submitBtn, 
                            { marginTop: 16 },
                            (!selectedPaymentMethod || isPlacingOrder) && { backgroundColor: '#9ca3af' }
                          ]} 
                          onPress={handlePlaceOrder}
                          disabled={!selectedAddressId || isPlacingOrder}
                        >
                          <Text style={styles.submitBtnText}>
                            {isPlacingOrder 
                              ? 'Processing Order...'
                              : selectedPaymentMethod === 'COD'
                                ? `Place Order (Cash on Delivery) 📦`
                                : selectedPaymentMethod === 'RAZORPAY'
                                  ? `Pay ₹${cartTotals.total.toLocaleString('en-IN')} with Razorpay 🔒`
                                  : 'Select a Payment Method'
                            }
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.toggleBtn, { marginTop: 10 }]}
                          onPress={() => setCheckoutStep('address')}
                        >
                          <Text
                            style={[
                              styles.toggleBtnText,
                              { color: '#4b5563', fontSize: 12 },
                            ]}
                          >
                            Back to Address
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}
                </ScrollView>
              </View>
            )}

            {activeScreen === 'confirmation' && (() => {
              const currentOrder = lastPlacedOrder || (orders.length > 0 ? orders[0] : null);
              const orderNumberDisplay = currentOrder?.id 
                ? `#KK${String(currentOrder.id).padStart(8, '0')}` 
                : '#KK10024891';
              
              const orderDateDisplay = currentOrder?.createdAt
                ? new Date(currentOrder.createdAt).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                    hour12: true,
                  })
                : new Date().toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                    hour12: true,
                  });

              const paymentMethodDisplay = currentOrder?.paymentMethod || 'Razorpay (UPI)';
              const isCodOrder = paymentMethodDisplay.toLowerCase().includes('cash on delivery') || currentOrder?.paymentStatus === 'PENDING';
              
              const rawAmount = currentOrder?.totalAmount ?? cartTotals.total ?? 0;
              const formattedAmount = `₹${Number(rawAmount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

              return (
                <View style={styles.paymentSuccessScreen}>
                  <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.paymentSuccessContent}
                  >
                    <View style={styles.successResponsiveContainer}>
                      {/* 1. Payment Success Header */}
                      <View style={styles.successHeader}>
                        <View style={styles.successBrandArea}>
                          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <Text style={{ fontSize: 24, marginRight: 6 }}>🌱</Text>
                            <Text style={styles.successBrand}>KisanKart</Text>
                          </View>
                          <Text style={styles.successBrandTagline}>
                            Everything Farmers Need, In One Place
                          </Text>
                        </View>

                        <Text style={styles.successThankYou}>
                          Thank you for{'\n'}supporting our farmers!
                        </Text>
                      </View>

                      {/* 2. Success Icon with Subtle Confetti Effect */}
                      <View style={styles.successIconArea}>
                        <View style={styles.successIconWrapper}>
                          {/* Outer subtle decorative glow */}
                          <View style={styles.successIconGlowRing} />
                          
                          {/* Decorative sparkle accents */}
                          <Text style={styles.confettiSparkle1}>✨</Text>
                          <Text style={styles.confettiSparkle2}>🌱</Text>
                          <Text style={styles.confettiSparkle3}>✨</Text>
                          
                          {/* Main Circular Green Indicator */}
                          <View style={styles.successIconCircle}>
                            <Feather name="check" size={52} color="#FFFFFF" />
                          </View>
                        </View>

                        {/* 3. Success Message */}
                        <Text style={styles.paymentSuccessTitle}>
                          {isCodOrder ? 'Order Placed Successfully!' : 'Payment Successful!'}
                        </Text>

                        <Text style={styles.paymentSuccessSubtitle}>
                          {isCodOrder ? 'Your order has been placed with Cash on Delivery.' : 'Your order has been placed successfully.'}
                        </Text>

                        <Text style={styles.paymentSuccessShipping}>
                          We'll notify you once it's shipped.
                        </Text>
                      </View>

                      {/* 4. Order Details Card */}
                      <View style={styles.orderSuccessCard}>
                        {/* Header: Package Icon + Order Details + Real Order Number */}
                        <View style={styles.orderSuccessHeader}>
                          <View style={styles.orderSuccessIconBox}>
                            <Feather name="package" size={20} color="#15803D" />
                          </View>

                          <Text style={styles.orderSuccessTitle}>
                            Order Details
                          </Text>

                          <Text style={styles.orderSuccessNumber}>
                            {orderNumberDisplay}
                          </Text>
                        </View>

                        <View style={styles.successDivider} />

                        {/* Order Date */}
                        <View style={styles.successDetailRow}>
                          <Text style={styles.successDetailLabel}>
                            Order Date
                          </Text>
                          <Text style={styles.successDetailValue}>
                            {orderDateDisplay}
                          </Text>
                        </View>

                        {/* Payment Method */}
                        <View style={styles.successDetailRow}>
                          <Text style={styles.successDetailLabel}>
                            Payment Method
                          </Text>
                          <Text style={styles.successDetailValue}>
                            {paymentMethodDisplay}
                          </Text>
                        </View>

                        {/* Payment Status */}
                        <View style={styles.successDetailRow}>
                          <Text style={styles.successDetailLabel}>
                            Payment Status
                          </Text>
                          <View style={[styles.orderPlacedBadge, isCodOrder ? { backgroundColor: '#fffbeb', borderColor: '#fef3c7' } : { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' }]}>
                            <View style={[styles.orderPlacedDot, isCodOrder ? { backgroundColor: '#d97706' } : { backgroundColor: '#16a34a' }]} />
                            <Text style={[styles.orderPlacedText, isCodOrder ? { color: '#b45309' } : { color: '#15803d' }]}>
                              {isCodOrder ? 'Payment Pending / Pay on Delivery' : 'Paid'}
                            </Text>
                          </View>
                        </View>

                        {/* Total Amount */}
                        <View style={styles.successDetailRow}>
                          <Text style={styles.successDetailLabel}>
                            Total Amount
                          </Text>
                          <Text style={styles.successAmount}>
                            {formattedAmount}
                          </Text>
                        </View>

                        {/* Order Status */}
                        <View style={styles.successDetailRow}>
                          <Text style={styles.successDetailLabel}>
                            Order Status
                          </Text>
                          <View style={styles.orderPlacedBadge}>
                            <View style={styles.orderPlacedDot} />
                            <Text style={styles.orderPlacedText}>
                              Order Confirmed
                            </Text>
                          </View>
                        </View>

                        <View style={styles.successDivider} />

                        {/* 5. View Order Details Action Row */}
                        <TouchableOpacity
                          style={styles.viewOrderRow}
                          activeOpacity={0.7}
                          onPress={() => {
                            if (currentOrder?.id) {
                              fetchOrderById(currentOrder.id);
                            } else if (currentOrder) {
                              setSelectedOrderDetails(currentOrder);
                            }
                            setActiveTab('orders');
                            setActiveScreen('list');
                          }}
                        >
                          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                            <Feather name="file-text" size={17} color="#15803D" style={{ marginRight: 10 }} />
                            <Text style={styles.viewOrderText}>
                              View Order Details
                            </Text>
                          </View>
                          <Feather name="chevron-right" size={20} color="#64748B" />
                        </TouchableOpacity>
                      </View>

                      {/* 6. Continue Shopping Button */}
                      <TouchableOpacity
                        style={styles.continueShoppingButton}
                        activeOpacity={0.8}
                        onPress={() => {
                          setActiveTab('home');
                          setActiveScreen('list');
                          setSelectedProductId(null);
                        }}
                      >
                        <Feather name="shopping-bag" size={19} color="#FFFFFF" style={styles.successButtonIcon} />
                        <Text style={styles.continueShoppingText}>
                          Continue Shopping
                        </Text>
                      </TouchableOpacity>

                      {/* 7. View My Orders Button */}
                      <TouchableOpacity
                        style={styles.viewOrdersButton}
                        activeOpacity={0.8}
                        onPress={() => {
                          setSelectedOrderDetails(null);
                          setActiveTab('orders');
                          setActiveScreen('list');
                        }}
                      >
                        <Feather name="list" size={19} color="#15803D" style={styles.successButtonIcon} />
                        <Text style={styles.viewOrdersText}>
                          View My Orders
                        </Text>
                      </TouchableOpacity>

                      {/* 8. Sustainability / Thank-You Section */}
                      <View style={styles.greenThankYouCard}>
                        <View style={styles.greenThankYouIcon}>
                          <Text style={{ fontSize: 26 }}>🌱</Text>
                        </View>

                        <View style={styles.greenThankYouTextArea}>
                          <Text style={styles.greenThankYouTitle}>
                            Together for a Greener Tomorrow
                          </Text>

                          <Text style={styles.greenThankYouSubtitle}>
                            Thank you for choosing sustainable farming products and supporting our farmers.
                          </Text>
                        </View>
                      </View>
                    </View>
                  </ScrollView>
                </View>
              );
            })()}
          </View>
        )}

        {/* ==========================================
            TAB: ORDERS
            ========================================== */}
        {activeTab === 'orders' && (
          <View style={{ flex: 1 }}>
            {!selectedOrderDetails ? (
              <View style={{ flex: 1 }}>
                <Text style={styles.mainTabTitle}>Order History logs</Text>
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                  {orders.map((order) => (
                    <TouchableOpacity 
                      key={order.id} 
                      style={styles.orderHistoryCard} 
                      onPress={() => fetchOrderById(order.id)}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#f3f4f6', paddingBottom: 8 }}>
                        <Text style={{ color: '#1b4332', fontWeight: 'bold' }}>Order #{order.id}</Text>
                        <Text style={{ color: '#6b7280', fontSize: 12 }}>{new Date(order.createdAt).toLocaleDateString()}</Text>
                      </View>
                      <Text style={{ color: '#374151', fontSize: 12, marginTop: 8 }}>
                        Items: {order.items.map(i => `${i.product?.name} (x${i.quantity})`).join(', ')}
                      </Text>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
                        <Text style={{ color: '#2d6a4f', fontWeight: 'bold', fontSize: 14 }}>
                          {order.paymentStatus === 'PAID' ? 'Total paid: ' : 'Total: '}₹{order.totalAmount}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                          <View style={{ backgroundColor: order.paymentMethod?.toLowerCase().includes('cash') ? '#fef3c7' : '#e0f2fe', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginRight: 6 }}>
                            <Text style={{ color: order.paymentMethod?.toLowerCase().includes('cash') ? '#b45309' : '#0369a1', fontSize: 10, fontWeight: 'bold' }}>
                              {order.paymentMethod?.toLowerCase().includes('cash') ? 'COD' : 'ONLINE'}
                            </Text>
                          </View>
                          <View style={styles.statusPill}>
                            <Text style={{ color: '#ffffff', fontSize: 11, fontWeight: 'bold' }}>{order.status}</Text>
                          </View>
                        </View>
                      </View>
                    </TouchableOpacity>
                  ))}
                  {orders.length === 0 && (
                    <View style={styles.emptyStateContainer}>
                      <Text style={{ fontSize: 40 }}>📦</Text>
                      <Text style={styles.emptyStateTitle}>No Orders Placed Yet</Text>
                      <Text style={styles.emptyStateDesc}>Your test checkout transactions will appear here.</Text>
                    </View>
                  )}
                </ScrollView>
              </View>
            ) : (
              // Order tracking timeline screen
              <View style={{ flex: 1 }}>
                <TouchableOpacity style={styles.backButton} onPress={() => setSelectedOrderDetails(null)}>
                  <Text style={styles.backButtonText}>&larr; Back to History</Text>
                </TouchableOpacity>

                {loadingOrderDetails ? (
                  <ActivityIndicator size="large" color="#2d6a4f" style={{ marginTop: 50 }} />
                ) : (
                  <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                    <Text style={styles.mainTabTitle}>Order Details #{selectedOrderDetails.id}</Text>
                    <Text style={{ color: '#6b7280', fontSize: 12, marginBottom: 16 }}>Placed: {new Date(selectedOrderDetails.createdAt).toLocaleString()}</Text>

                    {/* Timeline status tracker */}
                    <Text style={styles.detailSectionTitle}>Order Status Timeline</Text>
                    <View style={styles.timelineContainer}>
                      {['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'].map((step, idx) => {
                        const currentIdx = getStatusStep(selectedOrderDetails.status);
                        const isDone = idx <= currentIdx;
                        return (
                          <View key={step} style={styles.timelineRow}>
                            <View style={[styles.timelineDot, isDone && { backgroundColor: '#2d6a4f' }]} />
                            <Text style={[styles.timelineText, isDone && { color: '#1b4332', fontWeight: 'bold' }]}>
                              {step} {idx === currentIdx && '👈 active'}
                            </Text>
                          </View>
                        );
                      })}
                    </View>

                    {/* Delivery Address */}
                    {selectedOrderDetails.address && (
                      <View>
                        <Text style={styles.detailSectionTitle}>Delivery Address</Text>
                        <View style={styles.addressCard}>
                          <Text style={styles.addressCardName}>{selectedOrderDetails.address.fullName}</Text>
                          <Text style={styles.addressCardText}>📞 {selectedOrderDetails.address.mobileNumber}</Text>
                          <Text style={styles.addressCardText}>{selectedOrderDetails.address.street}{selectedOrderDetails.address.street2 ? `, ${selectedOrderDetails.address.street2}` : ''}</Text>
                          <Text style={styles.addressCardText}>{selectedOrderDetails.address.city}, {selectedOrderDetails.address.district || ''}, {selectedOrderDetails.address.state} - {selectedOrderDetails.address.postalCode}</Text>
                        </View>
                      </View>
                    )}

                    <Text style={styles.detailSectionTitle}>Products Ordered</Text>
                    {selectedOrderDetails.items.map((item) => (
                      <View key={item.id} style={styles.wishlistRow}>
                        <Image source={{ uri: failedImages[item.product.id] ? 'https://images.unsplash.com/photo-1464226184884-fa280b87c3a9?w=600&auto=format&fit=crop&q=80' : getProductImage(item.product) }} style={styles.cartRowImage} onError={() => setFailedImages(prev => ({ ...prev, [item.product.id]: true }))} />
                        <View style={{ flex: 1, marginLeft: 16 }}>
                          <Text numberOfLines={1} style={styles.cartItemName}>{item.product.name}</Text>
                          <Text style={styles.cartItemSeller}>Seller: {item.product.seller?.businessName}</Text>
                          <Text style={styles.cartItemPrice}>₹{item.priceAtPurchase} (x{item.quantity})</Text>
                        </View>
                      </View>
                    ))}

                    <View style={[styles.totalsCard, { marginTop: 20 }]}>
                      <View style={styles.totalRow}><Text style={styles.totalLabel}>Total Amount</Text><Text style={styles.totalVal}>₹{selectedOrderDetails.totalAmount}</Text></View>
                      <View style={styles.totalRow}><Text style={styles.totalLabel}>Payment Method</Text><Text style={styles.totalVal}>{selectedOrderDetails.paymentMethod || 'Razorpay (UPI)'}</Text></View>
                      <View style={styles.totalRow}><Text style={styles.totalLabel}>Payment Status</Text><Text style={[styles.totalVal, { color: selectedOrderDetails.paymentStatus === 'PAID' ? '#2d6a4f' : '#d97706', fontWeight: 'bold' }]}>{selectedOrderDetails.paymentStatus === 'PAID' ? 'Paid' : 'Payment Pending / Pay on Delivery'}</Text></View>
                    </View>
                  </ScrollView>
                )}
              </View>
            )}
          </View>
        )}

        {/* ==========================================
            TAB: PROFILE
            ========================================== */}
        {activeTab === 'profile' && (
          <View style={styles.centered}>
            {showSellerForm ? (
              // Seller Registration Form
              <View style={[styles.profileCard, { maxWidth: 550 }]}>
                <TouchableOpacity 
                  style={{ alignSelf: 'flex-start', marginBottom: 12 }} 
                  onPress={() => setShowSellerForm(false)}
                >
                  <Text style={{ color: '#2d6a4f', fontSize: 14 }}>&larr; Back to Profile</Text>
                </TouchableOpacity>

                <Text style={[styles.mainTabTitle, { marginBottom: 16 }]}>Become a KisanKart Seller 🚜</Text>
                <ScrollView showsVerticalScrollIndicator={false} style={{ width: '100%', maxHeight: 450 }}>
                  
                  <View style={styles.addressInputGroup}>
                    <Text style={styles.addressInputLabel}>Full Name *</Text>
                    <TextInput 
                      style={styles.addressInput}
                      placeholder="Enter Full Name" 
                      placeholderTextColor="#9ca3af"
                      value={sellFullName} 
                      onChangeText={setSellFullName} 
                    />
                  </View>

                  <View style={styles.addressInputGroup}>
                    <Text style={styles.addressInputLabel}>Business / Shop Name *</Text>
                    <TextInput 
                      style={styles.addressInput}
                      placeholder="e.g. GreenEarth Organics" 
                      placeholderTextColor="#9ca3af"
                      value={sellBusinessName} 
                      onChangeText={setSellBusinessName} 
                    />
                  </View>

                  <View style={styles.addressInputGroup}>
                    <Text style={styles.addressInputLabel}>Email Address *</Text>
                    <TextInput 
                      style={styles.addressInput}
                      placeholder="e.g. seller@example.com" 
                      placeholderTextColor="#9ca3af"
                      keyboardType="email-address"
                      value={sellEmail} 
                      onChangeText={setSellEmail} 
                    />
                  </View>

                  <View style={styles.addressInputGroup}>
                    <Text style={styles.addressInputLabel}>Mobile Number *</Text>
                    <TextInput 
                      style={styles.addressInput}
                      placeholder="10-digit mobile number" 
                      placeholderTextColor="#9ca3af"
                      keyboardType="numeric"
                      maxLength={10}
                      value={sellMobileNumber} 
                      onChangeText={setSellMobileNumber} 
                    />
                  </View>

                  <View style={styles.addressInputGroup}>
                    <Text style={styles.addressInputLabel}>Business Address *</Text>
                    <TextInput 
                      style={styles.addressInput}
                      placeholder="Flat/House no., Shop no., Street" 
                      placeholderTextColor="#9ca3af"
                      value={sellAddress} 
                      onChangeText={setSellAddress} 
                    />
                  </View>

                  <View style={styles.addressFormRow}>
                    <View style={styles.addressInputGroup}>
                      <Text style={styles.addressInputLabel}>Village / Town *</Text>
                      <TextInput 
                        style={styles.addressInput}
                        placeholder="Village/Town" 
                        placeholderTextColor="#9ca3af"
                        value={sellCity} 
                        onChangeText={setSellCity} 
                      />
                    </View>

                    <View style={styles.addressInputGroup}>
                      <Text style={styles.addressInputLabel}>District *</Text>
                      <TextInput 
                        style={styles.addressInput}
                        placeholder="District" 
                        placeholderTextColor="#9ca3af"
                        value={sellDistrict} 
                        onChangeText={setSellDistrict} 
                      />
                    </View>
                  </View>

                  <View style={styles.addressFormRow}>
                    <View style={styles.addressInputGroup}>
                      <Text style={styles.addressInputLabel}>State *</Text>
                      <TextInput 
                        style={styles.addressInput}
                        placeholder="State" 
                        placeholderTextColor="#9ca3af"
                        value={sellState} 
                        onChangeText={setSellState} 
                      />
                    </View>

                    <View style={styles.addressInputGroup}>
                      <Text style={styles.addressInputLabel}>PIN Code *</Text>
                      <TextInput 
                        style={styles.addressInput}
                        placeholder="6-digit PIN" 
                        placeholderTextColor="#9ca3af"
                        keyboardType="numeric"
                        maxLength={6}
                        value={sellPostalCode} 
                        onChangeText={setSellPostalCode} 
                      />
                    </View>
                  </View>

                  <View style={styles.addressInputGroup}>
                    <Text style={styles.addressInputLabel}>Business Type *</Text>
                    <View style={{ borderWidth: 1, borderColor: '#d1d5db', borderRadius: 6, backgroundColor: '#f9fafb', padding: 8 }}>
                      <select 
                        value={sellBusinessType} 
                        onChange={(e) => setSellBusinessType(e.target.value)}
                        style={{ border: 'none', background: 'none', width: '100%', outline: 'none', fontSize: 14, color: '#374151' }}
                      >
                        <option value="Individual">Individual</option>
                        <option value="Farmer Producer Organization">Farmer Producer Organization</option>
                        <option value="Partnership">Partnership</option>
                        <option value="Private Company">Private Company</option>
                        <option value="Other">Other</option>
                      </select>
                    </View>
                  </View>

                  <View style={styles.addressInputGroup}>
                    <Text style={styles.addressInputLabel}>GST Number (Optional)</Text>
                    <TextInput 
                      style={styles.addressInput}
                      placeholder="e.g. 22AAAAA0000A1Z5" 
                      placeholderTextColor="#9ca3af"
                      value={sellGstin} 
                      onChangeText={setSellGstin} 
                    />
                  </View>

                  <View style={styles.addressInputGroup}>
                    <Text style={styles.addressInputLabel}>Business Description (Optional)</Text>
                    <TextInput 
                      style={[styles.addressInput, { height: 60 }]}
                      placeholder="Describe your business and produce details" 
                      placeholderTextColor="#9ca3af"
                      multiline
                      value={sellDescription} 
                      onChangeText={setSellDescription} 
                    />
                  </View>

                  {sellFormError && (
                    <Text style={[styles.addressFormErrorText, { marginVertical: 8 }]}>{sellFormError}</Text>
                  )}
                </ScrollView>

                <View style={[styles.addressFormActions, { marginTop: 16 }]}>
                  <TouchableOpacity style={styles.saveAddressBtn} onPress={handleSellerApplySubmit}>
                    <Text style={styles.saveAddressBtnText}>Submit Application</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.cancelAddressBtn} onPress={() => setShowSellerForm(false)}>
                    <Text style={styles.cancelAddressBtnText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              // Profile dashboard
              <View style={styles.profileCard}>
                <View style={styles.avatarContainer}>
                  <Text style={{ fontSize: 32 }}>👤</Text>
                </View>
                <Text style={styles.profileName}>{getUserDisplayName()}</Text>
                <Text style={styles.profileText}>📧 Email: {userProfile.email}</Text>
                <Text style={styles.profileText}>📞 Phone: {userProfile.farmerProfile?.phoneNumber || 'Not provided'}</Text>

                {/* Seller Application Status Alert Box */}
                <View style={{ width: '100%', marginTop: 20, borderTopWidth: 1, borderColor: '#e5e7eb', paddingTop: 16 }}>
                  <Text style={{ fontSize: 15, fontWeight: 'bold', color: '#1b4332', marginBottom: 8 }}>Seller Center Status</Text>
                  {loadingSellerApp ? (
                    <ActivityIndicator size="small" color="#2d6a4f" style={{ marginVertical: 8 }} />
                  ) : sellerApp ? (
                    sellerApp.verificationStatus === 'PENDING' ? (
                      <View style={{ backgroundColor: '#fffbeb', borderLeftWidth: 4, borderColor: '#d97706', padding: 12, borderRadius: 4, marginBottom: 8 }}>
                        <Text style={{ color: '#b45309', fontWeight: 'bold', fontSize: 13, marginBottom: 2 }}>⏳ Seller Application: PENDING</Text>
                        <Text style={{ color: '#78350f', fontSize: 12 }}>Your application is waiting for admin approval.</Text>
                      </View>
                    ) : sellerApp.verificationStatus === 'REJECTED' ? (
  <View
    style={{
      backgroundColor: '#fef2f2',
      borderLeftWidth: 4,
      borderColor: '#dc2626',
      padding: 12,
      borderRadius: 4,
      marginBottom: 8,
    }}
  >
    <Text
      style={{
        color: '#b91c1c',
        fontWeight: 'bold',
        fontSize: 13,
        marginBottom: 2,
      }}
    >
      Seller Application: REJECTED
    </Text>

    <Text
      style={{
        color: '#991b1b',
        fontSize: 12,
        marginBottom: 6,
      }}
    >
      Reason: {sellerApp.rejectionReason || 'Details do not meet platform guidelines.'}
    </Text>

    <TouchableOpacity
      style={{
        backgroundColor: '#dc2626',
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 4,
        alignSelf: 'flex-start',
      }}
      onPress={() => setShowSellerForm(true)}
    >
      <Text
        style={{
          color: '#fff',
          fontSize: 11,
          fontWeight: 'bold',
        }}
      >
        Re-apply / Edit Details
      </Text>
    </TouchableOpacity>
  </View>
) : (
                      <View style={{ backgroundColor: '#f0fdf4', borderLeftWidth: 4, borderColor: '#16a34a', padding: 12, borderRadius: 4, marginBottom: 8 }}>
                        <Text style={{ color: '#15803d', fontWeight: 'bold', fontSize: 13, marginBottom: 2 }}>✅ Seller Application: APPROVED</Text>
                        <Text style={{ color: '#166534', fontSize: 12 }}>Welcome! Please log in to the Seller Portal to manage your business.</Text>
                      </View>
                    )
                  ) : (
                    <TouchableOpacity 
                      style={[styles.profileActionBtn, { backgroundColor: '#2d6a4f', borderColor: '#2d6a4f' }]} 
                      onPress={() => setShowSellerForm(true)}
                    >
                      <Text style={[styles.profileActionText, { color: '#fff' }]}>🚜 Become a Seller</Text>
                    </TouchableOpacity>
                  )}
                </View>

                {sellFormSuccess && (
                  <Text style={{ color: '#15803d', fontSize: 12, marginTop: 10, textAlign: 'center' }}>{sellFormSuccess}</Text>
                )}

                <View style={{ width: '100%', gap: 12, marginTop: 24 }}>
                  <TouchableOpacity style={styles.profileActionBtn} onPress={() => { setActiveTab('orders'); setSelectedOrderDetails(null); }}>
                    <Text style={styles.profileActionText}>My Orders</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.profileActionBtn} onPress={() => { setActiveTab('wishlist'); }}>
                    <Text style={styles.profileActionText}>My Saved Wishlist</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.profileActionBtn} onPress={() => { setActiveTab('cart'); setActiveScreen('list'); }}>
                    <Text style={styles.profileActionText}>My Shopping Cart</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={[styles.profileActionBtn, { backgroundColor: '#fef3c7', borderColor: '#f59e0b', borderWidth: 1 }]} 
                    onPress={handleDeactivateAccount}
                  >
                    <Text style={[styles.profileActionText, { color: '#d97706' }]}>Deactivate Account</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={[styles.profileActionBtn, { backgroundColor: '#fee2e2', borderColor: '#f87171', borderWidth: 1 }]} 
                    onPress={handleDeleteAccount}
                  >
                    <Text style={[styles.profileActionText, { color: '#dc2626' }]}>Delete Account</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity style={[styles.submitBtn, { backgroundColor: '#ef4444', marginTop: 12 }]} onPress={handleLogout}>
                    <Text style={styles.submitBtnText}>Sign Out Account</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        )}
      </View>

      {/* Navigation Tab Bar (For responsive layout, hides on desktop screens) */}
      {!isDesktop && (
        <View style={styles.tabBar}>
          <TouchableOpacity 
            style={[styles.tabItem, activeTab === 'home' && styles.tabItemActive]} 
            onPress={() => { setActiveTab('home'); setActiveScreen('list'); setSelectedProductId(null); }}
            activeOpacity={0.7}
          >
            <Feather name="home" size={20} color={activeTab === 'home' ? '#2d6a4f' : '#6b7280'} />
            <Text style={[styles.tabText, activeTab === 'home' && styles.tabActive]}>Home</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.tabItem, activeTab === 'wishlist' && styles.tabItemActive]} 
            onPress={() => { setActiveTab('wishlist'); setActiveScreen('list'); }}
            activeOpacity={0.7}
          >
            <View style={{ position: 'relative' }}>
              <Feather name="heart" size={20} color={activeTab === 'wishlist' ? '#2d6a4f' : '#6b7280'} />
              {wishlistItems.length > 0 && (
                <View style={styles.tabBadgeRed}>
                  <Text style={styles.tabBadgeText}>{wishlistItems.length > 9 ? '9+' : wishlistItems.length}</Text>
                </View>
              )}
            </View>
            <Text style={[styles.tabText, activeTab === 'wishlist' && styles.tabActive]}>Wishlist</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.tabItem, activeTab === 'cart' && styles.tabItemActive]} 
            onPress={() => { setActiveTab('cart'); setActiveScreen('list'); }}
            activeOpacity={0.7}
          >
            <View style={{ position: 'relative' }}>
              <Feather name="shopping-cart" size={20} color={activeTab === 'cart' ? '#2d6a4f' : '#6b7280'} />
              {cartItems.length > 0 && (
                <View style={styles.tabBadgeGreen}>
                  <Text style={styles.tabBadgeText}>{cartItems.length > 9 ? '9+' : cartItems.length}</Text>
                </View>
              )}
            </View>
            <Text style={[styles.tabText, activeTab === 'cart' && styles.tabActive]}>Cart</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.tabItem, activeTab === 'orders' && styles.tabItemActive]} 
            onPress={() => { setActiveTab('orders'); setSelectedOrderDetails(null); }}
            activeOpacity={0.7}
          >
            <Feather name="package" size={20} color={activeTab === 'orders' ? '#2d6a4f' : '#6b7280'} />
            <Text style={[styles.tabText, activeTab === 'orders' && styles.tabActive]}>Orders</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.tabItem, activeTab === 'profile' && styles.tabItemActive]} 
            onPress={() => setActiveTab('profile')}
            activeOpacity={0.7}
          >
            <Feather name="user" size={20} color={activeTab === 'profile' ? '#2d6a4f' : '#6b7280'} />
            <Text style={[styles.tabText, activeTab === 'profile' && styles.tabActive]}>Profile</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f4f6f8',
  },
  dropdownMenu: {
    position: 'absolute',
    top: 50,
    right: 0,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    width: 200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    padding: 8,
    zIndex: 1000,
  },
  dropdownHeader: {
    fontSize: 10,
    fontWeight: '800',
    color: '#9ca3af',
    paddingHorizontal: 8,
    paddingVertical: 6,
    textTransform: 'uppercase',
  },
  dropdownItem: {
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 4,
  },
  dropdownItemText: {
    fontSize: 13,
    color: '#374151',
    fontWeight: '500',
  },
  selectWrapper: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 6,
    backgroundColor: '#f3f4f6',
    height: 32,
    justifyContent: 'center',
    paddingHorizontal: 8,
    marginBottom: 12,
  },
  webSelect: {
    borderWidth: 0,
    background: 'none',
    width: '100%',
    height: '100%',
    outline: 'none',
    fontSize: 12,
    color: '#111827',
    cursor: 'pointer',
  } as any,
  smallFilterBtn: {
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    justifyContent: 'center',
    alignItems: 'center',
    flex: 1,
  },
  smallFilterBtnActive: {
    backgroundColor: '#e9f5ed',
    borderColor: '#2d6a4f',
  },
  smallFilterBtnText: {
    fontSize: 12,
    color: '#374151',
    fontWeight: '600',
  },
  smallFilterBtnTextActive: {
    color: '#2d6a4f',
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
    backgroundColor: '#f4f6f8',
  },
  scrollContent: {
    paddingBottom: 40,
    paddingTop: 10,
  },
  authScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#e9f5ed',
  },
  authContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },
  brandTitle: {
    color: '#1b4332',
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 8,
  },
  brandSubtitle: {
    color: '#4b5563',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
    fontWeight: '500',
  },
  authSectionHeader: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1b4332',
    marginBottom: 20,
    textAlign: 'center',
  },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fca5a5',
    padding: 10,
    borderRadius: 8,
    marginBottom: 16,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    color: '#374151',
    fontSize: 13,
    marginBottom: 6,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 42,
    color: '#111827',
    fontSize: 14,
  },
  submitBtn: {
    backgroundColor: '#2d6a4f',
    borderRadius: 8,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  toggleBtn: {
    alignItems: 'center',
    marginTop: 16,
  },
  toggleBtnText: {
    color: '#2d6a4f',
    fontSize: 13,
    fontWeight: '600',
  },
  
  // ==========================================
  // Web navbar / header
  // ==========================================
  webHeader: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    paddingHorizontal: 16,
    paddingVertical: 10,
    zIndex: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 2,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerLogo: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1b4332',
  },
  desktopSearchWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 20,
    paddingHorizontal: 14,
    height: 38,
    marginHorizontal: 20,
    maxWidth: 540,
  },
  headerSearchInput: {
    flex: 1,
    fontSize: 13,
    color: '#111827',
    paddingVertical: 0,
    height: '100%',
  },
  mobileSearchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
    marginTop: 10,
    width: '100%',
  },
  mobileSearchInput: {
    flex: 1,
    fontSize: 13,
    color: '#111827',
    paddingVertical: 0,
    height: '100%',
  },
  notificationDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#ef4444',
  },
  headerCenter: {
    flex: 1,
    maxWidth: 500,
    marginHorizontal: 20,
  },
  headerSearch: {
    backgroundColor: '#f3f4f6',
    borderRadius: 20,
    height: 38,
    paddingHorizontal: 16,
    fontSize: 13,
    color: '#111827',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  weatherCard: {
    backgroundColor: '#e9f5ed',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 15,
  },
  weatherLabel: {
    color: '#2d6a4f',
    fontSize: 12,
    fontWeight: 'bold',
  },
  navBtn: {
    position: 'relative',
    padding: 6,
    borderRadius: 8,
  },
  navBtnActive: {
    backgroundColor: '#f3f4f6',
  },
  navText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  badgeCountRed: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#ef4444',
    borderRadius: 8,
    width: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeCountGreen: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#2d6a4f',
    borderRadius: 8,
    width: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: 'bold',
  },
  logoutBtn: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  logoutBtnText: {
    fontSize: 12,
    color: '#4b5563',
    fontWeight: '600',
  },

  // ==========================================
  // Hero section
  // ==========================================
  heroSection: {
    backgroundColor: '#e9f5ed',
    borderRadius: 16,
    padding: 24,
    marginBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#d8f3dc',
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1b4332',
    lineHeight: 34,
  },
  heroSubtitle: {
    fontSize: 14,
    color: '#4b5563',
    marginTop: 8,
    lineHeight: 20,
  },
  heroBtnPrimary: {
    backgroundColor: '#2d6a4f',
    borderRadius: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  heroBtnSecondary: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d8f3dc',
    borderRadius: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  heroBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  heroBtnSecText: {
    color: '#2d6a4f',
    fontSize: 13,
    fontWeight: 'bold',
  },
  heroImage: {
    width: 160,
    height: 120,
    borderRadius: 12,
  },

  // ==========================================
  // Categories Section
  // ==========================================
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1b4332',
    marginBottom: 12,
    marginTop: 10,
  },
  categorySection: {
    marginBottom: 24,
  },
  categoriesScroll: {
    height: 84,
    flexGrow: 0,
  },
  categoriesContent: {
    alignItems: 'center',
    paddingRight: 16,
  },
  categoryCard: {
    width: 170,
    height: 72,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#dfe7e2',
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  categoryCardActive: {
    backgroundColor: '#e9f5ed',
    borderColor: '#2d6a4f',
  },
  categoryText: {
    color: '#374151',
    fontWeight: 'bold',
    fontSize: 13,
  },
  categoryTextActive: {
    color: '#2d6a4f',
  },

  // ==========================================
  // Catalog workspace (responsive)
  // ==========================================
  catalogWorkspace: {
    flex: 1,
  },
  sidebarFilter: {
    width: 250,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 16,
  },
  filterTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1b4332',
    marginBottom: 14,
  },
  filterSubLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4b5563',
    marginBottom: 6,
  },
  sidebarInput: {
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 6,
    height: 32,
    paddingHorizontal: 8,
    fontSize: 12,
    color: '#111827',
    flex: 1,
  },
  sidebarInputWide: {
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 6,
    height: 32,
    paddingHorizontal: 8,
    fontSize: 12,
    color: '#111827',
  },
  catalogHeader: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1b4332',
  },

  // ==========================================
  // Products Grid
  // ==========================================
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  productCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
  },
  productImage: {
    width: '100%',
    height: 140,
    backgroundColor: '#f3f4f6',
  },
  discountBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: '#ef4444',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  discountBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  wishlistHeartBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: 15,
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  productDetails: {
    padding: 12,
  },
  productBrand: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#9ca3af',
    textTransform: 'uppercase',
  },
  productName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
    marginTop: 2,
    height: 36,
  },
  productUnit: {
    fontSize: 11,
    color: '#6b7280',
    marginTop: 2,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  productPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2d6a4f',
  },
  originalPrice: {
    fontSize: 11,
    color: '#9ca3af',
    textDecorationLine: 'line-through',
    marginLeft: 6,
  },
  sellerLabel: {
    fontSize: 11,
    color: '#6b7280',
    marginTop: 4,
  },
  stockBadgeGreen: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#2d6a4f',
    backgroundColor: '#e9f5ed',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  stockBadgeRed: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#ef4444',
    backgroundColor: '#fef2f2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },

  // ==========================================
  // Details view
  // ==========================================
  detailWorkspace: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 24,
  },
  detailImage: {
    width: '100%',
    maxWidth: 400,
    height: 300,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
  },
  detailBrand: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#2d6a4f',
    textTransform: 'uppercase',
  },
  detailName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1b4332',
    marginTop: 6,
  },
  detailUnit: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 4,
  },
  detailPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 12,
    gap: 8,
  },
  detailPrice: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2d6a4f',
  },
  detailOriginal: {
    fontSize: 18,
    color: '#9ca3af',
    textDecorationLine: 'line-through',
  },
  detailDiscountPercent: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#ef4444',
  },
  badgeRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  detailSectionTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1b4332',
    marginTop: 20,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    paddingBottom: 6,
  },
  detailText: {
    fontSize: 13,
    color: '#4b5563',
    lineHeight: 20,
  },
  sellerCard: {
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 12,
    marginTop: 6,
  },
  sellerName: {
    color: '#111827',
    fontWeight: 'bold',
    fontSize: 14,
    marginBottom: 4,
  },
  sellerText: {
    color: '#4b5563',
    fontSize: 12,
    marginTop: 2,
  },

  // ==========================================
  // Tab lists: cart, wishlist, orders, profile
  // ==========================================
  mainTabTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1b4332',
    marginTop: 16,
    marginBottom: 10,
  },
  wishlistGrid: {
    gap: 12,
  },
  wishlistRow: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.01,
    shadowRadius: 4,
  },
  cartRowImage: {
    width: 72,
    height: 72,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
  },
  cartItemName: {
    color: '#111827',
    fontWeight: 'bold',
    fontSize: 14,
  },
  cartItemSeller: {
    color: '#6b7280',
    fontSize: 12,
    marginTop: 2,
  },
  cartItemPrice: {
    color: '#2d6a4f',
    fontWeight: 'bold',
    fontSize: 14,
    marginTop: 2,
  },
  qtyControl: {
    backgroundColor: '#e9f5ed',
    borderWidth: 1,
    borderColor: '#d8f3dc',
    width: 28,
    height: 28,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  totalsCard: {
    backgroundColor: '#e9f5ed',
    borderWidth: 1,
    borderColor: '#d8f3dc',
    borderRadius: 12,
    padding: 20,
    marginTop: 16,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 4,
  },
  totalLabel: {
    color: '#4b5563',
    fontSize: 13,
  },
  totalVal: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '700',
  },
  cartLayout: {
    gap: 20,
  },
  checkoutItemRow: {
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    paddingVertical: 10, 
    borderBottomWidth: 1, 
    borderBottomColor: '#e5e7eb',
  },

  // ==========================================
  // Orders history
  // ==========================================
  orderHistoryCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  statusPill: {
    backgroundColor: '#2d6a4f',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  timelineContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 20,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#d1d5db',
    marginRight: 14,
  },
  timelineText: {
    color: '#6b7280',
    fontSize: 13,
  },

  // ==========================================
  // Profile
  // ==========================================
  profileCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    width: '100%',
    maxWidth: 450,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 8,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#e9f5ed',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#d8f3dc',
  },
  profileName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1b4332',
    marginBottom: 12,
  },
  profileText: {
    fontSize: 13,
    color: '#4b5563',
    marginVertical: 3,
    textAlign: 'center',
  },
  profileActionBtn: {
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileActionText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#374151',
  },

  // ==========================================
  // Empty & load states
  // ==========================================
  emptyStateContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1b4332',
    marginTop: 12,
  },
  emptyStateDesc: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
    textAlign: 'center',
    maxWidth: 250,
  },
  confirmationTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1b4332',
    marginTop: 16,
  },
  confirmationSubtitle: {
    fontSize: 13,
    color: '#4b5563',
    textAlign: 'center',
    maxWidth: 350,
    marginTop: 8,
    lineHeight: 18,
  },

  // ==========================================
  // Mobile / Tablet TabBar fallbacks
  // ==========================================
  tabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 60,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingBottom: Platform.OS === 'ios' ? 12 : 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 8,
    zIndex: 900,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 8,
    minWidth: 54,
  },
  tabItemActive: {
    backgroundColor: '#e9f5ed',
  },
  tabText: {
    color: '#6b7280',
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  tabActive: {
    color: '#2d6a4f',
    fontWeight: '700',
  },
  tabBadgeRed: {
    position: 'absolute',
    top: -5,
    right: -10,
    backgroundColor: '#ef4444',
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  tabBadgeGreen: {
    position: 'absolute',
    top: -5,
    right: -10,
    backgroundColor: '#2d6a4f',
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  tabBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  backButton: {
    marginTop: 16,
    marginBottom: 16,
    alignSelf: 'flex-start',
  },
  backButtonText: {
    color: '#2d6a4f',
    fontWeight: 'bold',
    fontSize: 14,
  },
  filterTrigger: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  filterTriggerText: {
    color: '#2d6a4f',
    fontWeight: 'bold',
    fontSize: 13,
  },
  filterPanel: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  priceFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  filterInput: {
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 6,
    height: 36,
    paddingHorizontal: 10,
    color: '#111827',
    fontSize: 13,
    flex: 1,
  },
  wipDesc: {
    color: '#6b7280',
    fontSize: 12,
    marginTop: 4,
  },
  // ==========================================
  // Address CRUD Styles
  // ==========================================
  addressCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#dfe7e2',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    position: 'relative',
  },
  addressCardActive: {
    borderColor: '#2d6a4f',
    borderWidth: 2,
    backgroundColor: '#e9f5ed',
  },
  addressCardName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1b4332',
  },
  addressCardText: {
    fontSize: 13,
    color: '#4b5563',
    lineHeight: 18,
    marginTop: 2,
  },
  defaultBadge: {
    fontSize: 10,
    backgroundColor: '#2d6a4f',
    color: '#ffffff',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  addressActionRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
    paddingTop: 8,
  },
  addressActionTextEdit: {
    fontSize: 12,
    color: '#2d6a4f',
    fontWeight: 'bold',
  },
  addressActionTextDelete: {
    fontSize: 12,
    color: '#ef4444',
    fontWeight: 'bold',
  },
  addressRequiredBox: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fca5a5',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  addressRequiredText: {
    color: '#b91c1c',
    fontSize: 13,
    fontWeight: '500',
  },
  addAddressBtn: {
    backgroundColor: '#e9f5ed',
    borderWidth: 1,
    borderColor: '#2d6a4f',
    borderStyle: 'dashed',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  addAddressBtnText: {
    color: '#2d6a4f',
    fontWeight: 'bold',
    fontSize: 13,
  },
  addressFormCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 16,
    marginBottom: 16,
  },
  addressFormTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1b4332',
    marginBottom: 12,
  },
  addressFormRow: {
    flexDirection: 'row',
    gap: 12,
  },
  addressInputGroup: {
    flex: 1,
    marginBottom: 12,
  },
  addressInputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
  },
  addressInput: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 6,
    height: 38,
    paddingHorizontal: 12,
    color: '#111827',
    fontSize: 13,
  },
  defaultCheckboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 16,
  },
  defaultCheckboxLabel: {
    fontSize: 13,
    color: '#374151',
  },
  addressFormErrorText: {
    color: '#ef4444',
    fontSize: 12,
    marginBottom: 12,
    fontWeight: 'bold',
  },
  addressFormActions: {
    flexDirection: 'row',
    gap: 12,
  },
  saveAddressBtn: {
    flex: 1,
    backgroundColor: '#2d6a4f',
    borderRadius: 6,
    height: 38,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveAddressBtnText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 13,
  },
  cancelAddressBtn: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    borderRadius: 6,
    height: 38,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  cancelAddressBtnText: {
    color: '#4b5563',
    fontWeight: 'bold',
    fontSize: 13,
  },

  // Flipkart-style Carousel Slider
  sliderContainer: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 24,
    position: 'relative',
    backgroundColor: '#0f291e',
    height: 280,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
  },
  sliderSlide: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  sliderImage: {
    width: '100%',
    height: '100%',
  },
  sliderOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.48)',
    paddingHorizontal: 28,
    paddingVertical: 24,
    justifyContent: 'center',
  },
  sliderContent: {
    justifyContent: 'center',
  },
  sliderBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    marginBottom: 10,
  },
  sliderBadgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sliderTitle: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 30,
    marginBottom: 8,
  },
  sliderSubtitle: {
    color: '#f3f4f6',
    fontSize: 13,
    lineHeight: 18,
  },
  sliderCtaPrimary: {
    backgroundColor: '#2d6a4f',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  sliderCtaPrimaryText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  sliderCtaSecondary: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.6)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  sliderCtaSecondaryText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
  sliderArrow: {
    position: 'absolute',
    top: '50%',
    marginTop: -20,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 3,
  },
  sliderArrowLeft: {
    left: 14,
  },
  sliderArrowRight: {
    right: 14,
  },
  sliderDotsContainer: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  sliderDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
    marginHorizontal: 4,
  },
  sliderDotActive: {
    width: 24,
    backgroundColor: '#ffffff',
  },

  // Cart modern actions
  cartRemoveBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    justifyContent: 'center',
    alignItems: 'center',
  },
  clearCartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef2f2',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  clearCartText: {
    color: '#dc2626',
    fontSize: 12,
    fontWeight: 'bold',
  },

  // Checkout Stepper
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginVertical: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
  },
  stepperStep: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepperStepActive: {},
  stepperStepDone: {},
  stepperBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  stepperBadgeActive: {
    backgroundColor: '#2d6a4f',
  },
  stepperBadgeDone: {
    backgroundColor: '#1b4332',
  },
  stepperBadgeInactive: {
    backgroundColor: '#e5e7eb',
  },
  stepperBadgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  stepperLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6b7280',
  },
  stepperLabelActive: {
    color: '#1b4332',
    fontWeight: 'bold',
  },
  stepperLine: {
    flex: 1,
    height: 2,
    backgroundColor: '#e5e7eb',
    marginHorizontal: 16,
    maxWidth: 80,
  },
  stepperLineActive: {
    backgroundColor: '#2d6a4f',
  },

  // Auth & Forgot Password
  forgotPasswordText: {
    color: '#2d6a4f',
    fontSize: 13,
    fontWeight: '600',
  },

  passwordContainer: {
    position: 'relative',
    justifyContent: 'center',
    width: '100%',
  },
  passwordInput: {
    paddingRight: 60,
  },
  passwordToggleBtn: {
    position: 'absolute',
    right: 12,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  passwordToggleText: {
    color: '#2d6a4f',
    fontSize: 13,
    fontWeight: '600',
  },

  // Product Card No-Image Placeholder
  noImageCardPlaceholder: {
    width: '100%',
    height: 140,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  noImageCardText: {
    fontSize: 11,
    color: '#6b7280',
    fontWeight: '600',
    marginTop: 6,
    textAlign: 'center',
  },

  // Detail Carousel Styles
  detailCarouselContainer: {
    position: 'relative',
    width: '100%',
    maxWidth: 400,
    height: 300,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  carouselArrowBtn: {
    position: 'absolute',
    top: '50%',
    marginTop: -20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 5,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
  },
  carouselArrowLeft: {
    left: 12,
  },
  carouselArrowRight: {
    right: 12,
  },
  carouselCounter: {
    position: 'absolute',
    bottom: 12,
    alignSelf: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    zIndex: 20,
  },
  carouselCounterText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  noImageDetailPlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
  },
  noImageDetailText: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
  },

  // Quick Category Chips (Flipkart / Blinkit Style)
  categoryChipsContainer: {
    marginBottom: 14,
  },
  categoryChipsContent: {
    alignItems: 'center',
    paddingVertical: 2,
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginRight: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  categoryChipActive: {
    backgroundColor: '#2d6a4f',
    borderColor: '#2d6a4f',
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  categoryChipTextActive: {
    color: '#ffffff',
    fontWeight: 'bold',
  },

  // Trust & Safety Agri Banner
  trustBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  trustItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  trustIcon: {
    fontSize: 14,
  },
  trustText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#2d6a4f',
  },
  trustDivider: {
    width: 1,
    height: 14,
    backgroundColor: '#e5e7eb',
  },

  // Deals & Popular Horizontal Carousels
  dealSection: {
    marginBottom: 22,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  dealSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1b4332',
  },
  dealBadgePill: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  dealBadgePillText: {
    color: '#ef4444',
    fontSize: 10,
    fontWeight: '700',
  },
  viewAllBtnText: {
    color: '#2d6a4f',
    fontSize: 12,
    fontWeight: 'bold',
  },
  horizontalProductsContent: {
    paddingVertical: 4,
    paddingRight: 16,
  },

  // Filter Clear Chip
  clearFilterChip: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  clearFilterChipText: {
    color: '#dc2626',
    fontSize: 11,
    fontWeight: 'bold',
  },
  paymentSuccessScreen: {
    flex: 1,
    backgroundColor: '#F4FBF5',
  },

  paymentSuccessContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },

  successResponsiveContainer: {
    maxWidth: 540,
    width: '100%',
    alignSelf: 'center',
  },

  successHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },

  successBrandArea: {
    flex: 1,
    marginRight: 12,
  },

  successBrand: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1b4332',
  },

  successBrandTagline: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },

  successThankYou: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
    color: '#15803D',
    textAlign: 'right',
  },

  successIconArea: {
    alignItems: 'center',
    marginBottom: 16,
  },

  successIconWrapper: {
    position: 'relative',
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },

  successIconGlowRing: {
    position: 'absolute',
    width: 114,
    height: 114,
    borderRadius: 57,
    backgroundColor: '#DCFCE7',
  },

  confettiSparkle1: {
    position: 'absolute',
    top: 4,
    left: 8,
    fontSize: 18,
  },

  confettiSparkle2: {
    position: 'absolute',
    top: 10,
    right: 6,
    fontSize: 16,
  },

  confettiSparkle3: {
    position: 'absolute',
    bottom: 8,
    left: 4,
    fontSize: 16,
  },

  successIconCircle: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#15803D',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 6,
  },

  paymentSuccessTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#064E3B',
    textAlign: 'center',
  },

  paymentSuccessSubtitle: {
    fontSize: 15,
    color: '#475569',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 21,
  },

  paymentSuccessShipping: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 3,
  },

  orderSuccessCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginTop: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },

  orderSuccessHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  orderSuccessIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E8F8EA',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  orderSuccessTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
    color: '#064E3B',
  },

  orderSuccessNumber: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
  },

  successDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 14,
  },

  successDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },

  successDetailLabel: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },

  successDetailValue: {
    fontSize: 14,
    color: '#1E293B',
    fontWeight: '600',
    textAlign: 'right',
  },

  successAmount: {
    fontSize: 18,
    fontWeight: '800',
    color: '#15803D',
  },

  orderPlacedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F8EA',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },

  orderPlacedDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#16A34A',
    marginRight: 6,
  },

  orderPlacedText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#15803D',
  },

  viewOrderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
    paddingBottom: 2,
  },

  viewOrderText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#15803D',
  },

  continueShoppingButton: {
    height: 50,
    borderRadius: 14,
    backgroundColor: '#15803D',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    marginBottom: 12,
    shadowColor: '#15803D',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
    elevation: 3,
  },

  successButtonIcon: {
    marginRight: 8,
  },

  continueShoppingText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  viewOrdersButton: {
    height: 50,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#15803D',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    marginBottom: 16,
  },

  viewOrdersText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#15803D',
  },

  greenThankYouCard: {
    backgroundColor: '#E8F8EA',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#C6F6D5',
    marginBottom: 16,
  },

  greenThankYouIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  greenThankYouTextArea: {
    flex: 1,
  },

  greenThankYouTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#064E3B',
    marginBottom: 2,
  },

  greenThankYouSubtitle: {
    fontSize: 12,
    lineHeight: 17,
    color: '#334155',
  },


});
