import React, { useState, useEffect } from 'react';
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
  useWindowDimensions
} from 'react-native';
import { StatusBar } from 'expo-status-bar';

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
  createdAt: string;
  address?: Address;
  items: {
    id: number;
    productId: number;
    quantity: number;
    priceAtPurchase: number;
    product: Product;
  }[];
  payments?: { status: string; method: string }[];
}

const API_BASE_URL = 'http://localhost:5000/api';

// Categorized high-definition Unsplash images mapper to solve mismatched placeholders
// Categorized high-definition Unsplash images mapper to solve mismatched placeholders
const getProductImage = (product: Product): string => {
  // 1. Valid Database / Seller Uploaded Image Priority
  if (product.images && product.images.length > 0 && product.images[0]?.imageUrl) {
    const dbUrl = product.images[0].imageUrl;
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

export default function App() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;
  const isTablet = width >= 768 && width < 1024;

  const [token, setToken] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  
  // Navigation State
  const [activeTab, setActiveTab] = useState<'home' | 'wishlist' | 'cart' | 'orders' | 'profile'>('home');
  const [activeScreen, setActiveScreen] = useState<'list' | 'details' | 'checkout' | 'confirmation'>('list');
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [selectedProductDetails, setSelectedProductDetails] = useState<Product | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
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

  // Authentication State
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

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

  const loadWeather = () => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          fetchWeatherForCoords(position.coords.latitude, position.coords.longitude);
        },
        async (error) => {
          console.warn('Geolocation failed or denied, trying IP-based weather:', error.message);
          // Fallback to IP-based location geocoding
          try {
            const ipRes = await fetch('https://ipapi.co/json/');
            const ipJson = await ipRes.json();
            if (ipJson.latitude && ipJson.longitude) {
              fetchWeatherForCoords(ipJson.latitude, ipJson.longitude, ipJson.city);
            } else {
              setWeather(null);
            }
          } catch (ipErr) {
            console.error('IP geocoding failed:', ipErr);
            setWeather(null);
          }
        },
        { timeout: 10000 }
      );
    } else {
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

  useEffect(() => {
    if (token && userProfile && activeTab === 'profile') {
      fetchSellerApplication();
    }
  }, [token, userProfile, activeTab]);

  // Fetch categories on mount
  useEffect(() => {
    fetchCategories();
    loadWeather();
  }, []);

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
  }, [token, userProfile, searchQuery, selectedCatId, selectedBrand, activeTab, activeScreen, selectedOrderDetails]);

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
    setLoadingProducts(true);
    setCatalogError(null);
    try {
      let url = `${API_BASE_URL}/products?`;
      if (searchQuery) url += `q=${searchQuery}&`;
      if (selectedCatId) url += `categoryId=${selectedCatId}&`;
      if (selectedBrand) url += `brand=${selectedBrand}&`;
      if (minPrice) url += `minPrice=${minPrice}&`;
      if (maxPrice) url += `maxPrice=${maxPrice}&`;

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

  const fetchProductDetails = async (id: number) => {
    setLoadingDetails(true);
    try {
      const response = await fetch(`${API_BASE_URL}/products/${id}`);
      const json = await response.json();
      if (json.status === 'success') {
        setSelectedProductDetails(json.data.product);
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
        setOrders(json.data.orders || []);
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
        setSelectedOrderDetails(json.data.order);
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

  const handlePlaceOrder = async () => {
    if (!token) return;
    if (!selectedAddressId) {
      Alert.alert('Delivery Address Required', 'Please select a delivery address before placing your order.');
      return;
    }
    try {
      const response = await fetch(`${API_BASE_URL}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ addressId: selectedAddressId }),
      });

      const json = await response.json();
      if (response.ok) {
        setActiveScreen('confirmation');
      } else {
        Alert.alert('Checkout Failed', json.message || 'Failed to place order.');
      }
    } catch (err) {
      console.error('Order creation failed:', err);
    }
  };

  const handleLogout = () => {
    setToken(null);
    setUserProfile(null);
    setAuthError(null);
    setEmail('');
    setPassword('');
    setCartItems([]);
    setWishlistItems([]);
    setOrders([]);
    setAddresses([]);
    setSelectedAddressId(null);
    setActiveScreen('list');
    setSelectedProductId(null);
    setSelectedProductDetails(null);
    setSelectedOrderDetails(null);
  };

  const handleAuthSubmit = async () => {
    setAuthError(null);
    setAuthLoading(true);

    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/register';
      const body = isLogin 
        ? { email, password }
        : { email, password, role: 'FARMER', name, phoneNumber };

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const json = await response.json();

      if (!response.ok) {
        if (json.errors) {
          const firstErrorPath = Object.keys(json.errors)[0];
          const errorMsg = json.errors[firstErrorPath]?._errors?.[0] || 'Validation failed';
          setAuthError(`${firstErrorPath}: ${errorMsg}`);
        } else {
          setAuthError(json.message || 'Authentication failed');
        }
        setAuthLoading(false);
        return;
      }

      if (isLogin) {
        if (json.data.user.role !== 'FARMER') {
          setAuthError('Unauthorized: Access restricted to Farmers only.');
          setAuthLoading(false);
          return;
        }
        setToken(json.data.token);
        setUserProfile(json.data.user);
      } else {
        setIsLogin(true);
        setPassword('');
        setAuthError('Registration successful! Please login with your new account.');
      }
    } catch (err) {
      console.error('Auth request failed:', err);
      setAuthError('Backend connection error: The server is offline.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleProductSelect = (id: number) => {
    setSelectedProductId(id);
    setActiveScreen('details');
  };

  const clearFilters = () => {
    setSelectedCatId(null);
    setSelectedBrand('');
    setMinPrice('');
    setMaxPrice('');
    setShowFilterPanel(false);
    fetchProducts();
  };

  const getStatusStep = (status: string) => {
    const steps = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];
    return steps.indexOf(status.toUpperCase());
  };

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

            <Text style={styles.authSectionHeader}>
              {isLogin ? 'Farmer App Sign In' : 'Create Farmer Account'}
            </Text>

            {authError && (
              <View style={[
                styles.errorBox, 
                authError.includes('successful') && { borderColor: '#2d6a4f', backgroundColor: '#e9f5ed' }
              ]}>
                <Text style={[styles.errorText, authError.includes('successful') && { color: '#2d6a4f' }]}>
                  {authError}
                </Text>
              </View>
            )}

            {!isLogin && (
              <>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Full Name</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Rajesh Kumar"
                    placeholderTextColor="#9ca3af"
                    value={name}
                    onChangeText={setName}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Phone Number</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. 9988776655"
                    placeholderTextColor="#9ca3af"
                    keyboardType="phone-pad"
                    value={phoneNumber}
                    onChangeText={setPhoneNumber}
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
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor="#9ca3af"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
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
              }}
            >
              <Text style={styles.toggleBtnText}>
                {isLogin ? "Don't have an account? Register" : "Already have an account? Sign In"}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // 2. Render Authenticated Farmer Web Application
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      
      {/* ==========================================
          WEB NAVBAR / HEADER (mimics true desktop bar)
          ========================================== */}
      <View style={styles.webHeader}>
        <TouchableOpacity 
          style={styles.headerLeft}
          onPress={() => { setActiveTab('home'); setActiveScreen('list'); setSelectedProductId(null); }}
        >
          <Text style={{ fontSize: 24, marginRight: 6 }}>🌱</Text>
          <Text style={styles.headerLogo}>KisanKart</Text>
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <TextInput
            style={styles.headerSearch}
            placeholder="Search seeds, fertilizers, tools, irrigation equipment..."
            placeholderTextColor="#6b7280"
            value={searchQuery}
            onChangeText={(txt) => {
              setSearchQuery(txt);
              setActiveTab('home');
              setActiveScreen('list');
            }}
          />
        </View>

        <View style={styles.headerRight}>
          {weather && (
            <View style={styles.weatherCard}>
              <Text style={styles.weatherLabel}>
                {weather.city}: {weather.temp}°C {weather.icon}
              </Text>
            </View>
          )}

          <TouchableOpacity 
            style={[styles.navBtn, activeTab === 'wishlist' && styles.navBtnActive]} 
            onPress={() => { setActiveTab('wishlist'); setActiveScreen('list'); }}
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
          >
            <Text style={{ fontSize: 18 }}>🛒</Text>
            {cartItems.length > 0 && (
              <View style={styles.badgeCountGreen}>
                <Text style={styles.badgeText}>{cartItems.length}</Text>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.navBtn, activeTab === 'profile' && styles.navBtnActive]} 
            onPress={() => setActiveTab('profile')}
          >
            <Text style={styles.navText}>👤 {userProfile.farmerProfile?.name || 'Farmer'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Text style={styles.logoutBtnText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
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
                
                {/* Hero section */}
                <View style={styles.heroSection}>
                  <View style={{ flex: 1, paddingRight: isDesktop ? 40 : 0 }}>
                    <Text style={styles.heroTitle}>Grow Better. Farm Smarter.</Text>
                    <Text style={styles.heroSubtitle}>
                      Quality agricultural seeds, organic fertilizers, knapsack sprayers, and tools delivered directly to your farm.
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
                      <TouchableOpacity 
                        style={styles.heroBtnPrimary}
                        onPress={() => fetchProducts()}
                      >
                        <Text style={styles.heroBtnText}>Shop Now</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={styles.heroBtnSecondary}
                        onPress={() => setSelectedCatId(null)}
                      >
                        <Text style={styles.heroBtnSecText}>Explore Categories</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                  {isDesktop && (
                    <Image 
                      source={{ uri: 'https://images.unsplash.com/photo-1592841200221-a6898f307baa?w=600' }} 
                      style={styles.heroImage} 
                    />
                  )}
                </View>

                {/* Categories Section */}
                <View style={styles.categorySection}>
                  <Text style={styles.sectionTitle}>Shop by Category</Text>
                  <ScrollView 
                    horizontal 
                    showsHorizontalScrollIndicator={false} 
                    style={styles.categoriesScroll}
                    contentContainerStyle={styles.categoriesContent}
                  >
                    <TouchableOpacity 
                      style={[styles.categoryCard, selectedCatId === null && styles.categoryCardActive]} 
                      onPress={() => setSelectedCatId(null)}
                    >
                      <Text style={[styles.categoryText, selectedCatId === null && styles.categoryTextActive]}>
                        🌾 All Catalog
                      </Text>
                    </TouchableOpacity>
                    {categories.map((cat) => (
                      <TouchableOpacity 
                        key={cat.id} 
                        style={[styles.categoryCard, selectedCatId === cat.id && styles.categoryCardActive]} 
                        onPress={() => setSelectedCatId(cat.id)}
                      >
                        <Text style={[styles.categoryText, selectedCatId === cat.id && styles.categoryTextActive]}>
                          {getCategoryEmoji(cat.name)} {cat.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                {catalogError && (
                  <View style={styles.errorBox}><Text style={styles.errorText}>{catalogError}</Text></View>
                )}

                {/* Left filter + right products container */}
                <View style={[styles.catalogWorkspace, { flexDirection: isDesktop ? 'row' : 'column' }]}>
                  {/* Left Sidebar Filter (Desktop only) */}
                  {isDesktop && (
                    <View style={styles.sidebarFilter}>
                      <Text style={styles.filterTitle}>Filter Options</Text>
                      <View style={{ marginBottom: 16 }}>
                        <Text style={styles.filterSubLabel}>Price Range</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <TextInput style={styles.sidebarInput} placeholder="Min (₹)" placeholderTextColor="#9ca3af" keyboardType="numeric" value={minPrice} onChangeText={setMinPrice} />
                          <Text style={{ color: '#4b5563' }}>-</Text>
                          <TextInput style={styles.sidebarInput} placeholder="Max (₹)" placeholderTextColor="#9ca3af" keyboardType="numeric" value={maxPrice} onChangeText={setMaxPrice} />
                        </View>
                      </View>

                      <View style={{ marginBottom: 16 }}>
                        <Text style={styles.filterSubLabel}>Brand / Manufacturer</Text>
                        <TextInput style={styles.sidebarInputWide} placeholder="e.g. IFFCO, Falcon" placeholderTextColor="#9ca3af" value={selectedBrand} onChangeText={setSelectedBrand} />
                      </View>

                      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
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
                            <TextInput style={styles.filterInput} placeholder="Min Price" placeholderTextColor="#6b7280" keyboardType="numeric" value={minPrice} onChangeText={setMinPrice} />
                            <Text style={{ color: '#374151' }}>to</Text>
                            <TextInput style={styles.filterInput} placeholder="Max Price" placeholderTextColor="#6b7280" keyboardType="numeric" value={maxPrice} onChangeText={setMaxPrice} />
                          </View>
                          <View style={styles.priceFilterRow}>
                            <TextInput style={[styles.filterInput, { flex: 1 }]} placeholder="Filter Brand" placeholderTextColor="#6b7280" value={selectedBrand} onChangeText={setSelectedBrand} />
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
                      <Text style={styles.catalogHeader}>Recommended Platform Products</Text>
                      <Text style={{ fontSize: 13, color: '#4b5563' }}>({products.length} products found)</Text>
                    </View>

                    {loadingProducts ? (
                      <ActivityIndicator size="large" color="#2d6a4f" style={{ marginTop: 40 }} />
                    ) : (
                      <View style={styles.productGrid}>
                        {products.map((p) => {
                          const image = getProductImage(p);
                          const isWish = wishlistItems.some(item => item.productId === p.id);
                          const discountPercent = p.discountPrice 
                            ? Math.round(((p.price - p.discountPrice) / p.price) * 100)
                            : 0;

                          // Compute Card Width based on screen size
                          const cardWidth = isDesktop ? '23.5%' : isTablet ? '48.5%' : '100%';

                          return (
                            <TouchableOpacity 
                              key={p.id} 
                              style={[styles.productCard, { width: cardWidth }]}
                              activeOpacity={0.95}
                              onPress={() => handleProductSelect(p.id)}
                            >
                              <View style={{ position: 'relative' }}>
                                <Image 
                                  source={{ uri: failedImages[p.id] ? 'https://images.unsplash.com/photo-1464226184884-fa280b87c3a9?w=600&auto=format&fit=crop&q=80' : image }} 
                                  style={styles.productImage} 
                                  onError={() => {
                                    setFailedImages(prev => ({ ...prev, [p.id]: true }));
                                  }}
                                />
                                {p.discountPrice && (
                                  <View style={styles.discountBadge}>
                                    <Text style={styles.discountBadgeText}>{discountPercent}% OFF</Text>
                                  </View>
                                )}
                                <TouchableOpacity 
                                  style={styles.wishlistHeartBtn} 
                                  onPress={(e: any) => {
                                    if (e && typeof e.stopPropagation === 'function') {
                                      e.stopPropagation();
                                    }
                                    handleWishlistToggle(p.id);
                                  }}
                                >
                                  <Text style={{ fontSize: 18 }}>{isWish ? '❤️' : '🤍'}</Text>
                                </TouchableOpacity>
                              </View>

                              <View style={styles.productDetails}>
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

                                <Text style={styles.sellerLabel}>Seller: {p.seller?.businessName || 'KisanKart'}</Text>

                                <View style={{ marginTop: 6 }}>
                                  {p.availability ? (
                                    <Text style={styles.stockBadgeGreen}>In Stock ({p.inventory?.stock} left)</Text>
                                  ) : (
                                    <Text style={styles.stockBadgeRed}>Out of Stock</Text>
                                  )}
                                </View>

                                <View style={{ gap: 8, marginTop: 12 }}>
                                  <TouchableOpacity 
                                    style={[styles.submitBtn, { height: 34, marginTop: 0 }, !p.availability && { backgroundColor: '#9ca3af' }]} 
                                    onPress={(e: any) => {
                                      if (e && typeof e.stopPropagation === 'function') {
                                        e.stopPropagation();
                                      }
                                      handleAddToCart(p.id, 1);
                                    }}
                                    disabled={!p.availability}
                                  >
                                    <Text style={[styles.submitBtnText, { fontSize: 12 }]}>Add to Cart</Text>
                                  </TouchableOpacity>
                                  
                                  <TouchableOpacity 
                                    style={[styles.submitBtn, { height: 34, marginTop: 0, backgroundColor: '#e9f5ed', borderWidth: 1, borderColor: '#d8f3dc' }]} 
                                    onPress={() => handleProductSelect(p.id)}
                                  >
                                    <Text style={[styles.submitBtnText, { fontSize: 12, color: '#2d6a4f' }]}>View Details</Text>
                                  </TouchableOpacity>
                                </View>
                              </View>
                            </TouchableOpacity>
                          );
                        })}
                        {products.length === 0 && (
                          <View style={styles.emptyStateContainer}>
                            <Text style={{ fontSize: 40 }}>🔍</Text>
                            <Text style={styles.emptyStateTitle}>No Agricultural Inputs Found</Text>
                            <Text style={styles.emptyStateDesc}>Try adjusting your search keywords or price filters.</Text>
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
                <TouchableOpacity style={styles.backButton} onPress={() => { setActiveScreen('list'); setSelectedProductId(null); setSelectedProductDetails(null); }}>
                  <Text style={styles.backButtonText}>&larr; Back to Marketplace</Text>
                </TouchableOpacity>

                {loadingDetails || !selectedProductDetails ? (
                  <ActivityIndicator size="large" color="#2d6a4f" style={{ marginTop: 50 }} />
                ) : (
                  <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                    <View style={[styles.detailWorkspace, { flexDirection: isDesktop ? 'row' : 'column' }]}>
                      {/* Product Image on left */}
                      <View style={{ flex: 1, alignItems: 'center' }}>
                        <Image 
                          source={{ uri: failedImages[selectedProductDetails.id] ? 'https://images.unsplash.com/photo-1464226184884-fa280b87c3a9?w=600&auto=format&fit=crop&q=80' : getProductImage(selectedProductDetails) }} 
                          style={styles.detailImage} 
                          onError={() => {
                            setFailedImages(prev => ({ ...prev, [selectedProductDetails!.id]: true }));
                          }}
                        />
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

                        <TouchableOpacity 
                          style={[styles.submitBtn, { marginTop: 30 }, !selectedProductDetails.availability && { backgroundColor: '#9ca3af' }]} 
                          onPress={() => handleAddToCart(selectedProductDetails.id, 1)}
                          disabled={!selectedProductDetails.availability}
                        >
                          <Text style={styles.submitBtnText}>
                            {selectedProductDetails.availability ? 'Add to Shopping Cart' : 'Out of Stock'}
                          </Text>
                        </TouchableOpacity>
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
                    <TouchableOpacity onPress={handleClearCart}>
                      <Text style={{ color: '#ef4444', fontWeight: 'bold' }}>Clear All Items</Text>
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
                          <TouchableOpacity onPress={() => handleRemoveCartItem(item.id)}>
                            <Text style={{ fontSize: 20, color: '#ef4444' }}>🗑️</Text>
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
                        
                        <TouchableOpacity style={[styles.submitBtn, { marginTop: 20 }]} onPress={() => setActiveScreen('checkout')}>
                          <Text style={styles.submitBtnText}>Proceed to Checkout</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                </ScrollView>
              </View>
            )}

            {activeScreen === 'checkout' && (
              // Checkout Screen
              <View style={{ flex: 1 }}>
                <TouchableOpacity style={styles.backButton} onPress={() => setActiveScreen('list')}>
                  <Text style={styles.backButtonText}>&larr; Back to Cart</Text>
                </TouchableOpacity>

                <Text style={styles.mainTabTitle}>Secure Checkout Sheet</Text>
                
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                  <View style={[styles.cartLayout, { flexDirection: isDesktop ? 'row' : 'column' }]}>
                    
                    {/* Left details */}
                    <View style={{ flex: 2 }}>
                      <Text style={styles.detailSectionTitle}>1. Delivery Address</Text>
                      {loadingAddresses ? (
                        <ActivityIndicator size="small" color="#2d6a4f" style={{ marginVertical: 12 }} />
                      ) : !showAddressForm ? (
                        <View>
                          {addresses.map((a) => {
                            const isSel = selectedAddressId === a.id;
                            return (
                              <View 
                                key={a.id} 
                                style={[styles.addressCard, isSel && styles.addressCardActive]}
                              >
                                {isSel && (
                                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                                    <Text style={{ color: '#2d6a4f', fontWeight: 'bold', fontSize: 13 }}>✓ Selected</Text>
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
                                      if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
                                        if (window.confirm('Are you sure you want to delete this address?')) {
                                          handleDeleteAddress(a.id);
                                        }
                                      } else {
                                        handleDeleteAddress(a.id);
                                      }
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
                                ⚠️ No delivery address found. Please add an address to complete your checkout.
                              </Text>
                            </View>
                          )}

                          <TouchableOpacity style={styles.addAddressBtn} onPress={openAddAddressForm}>
                            <Text style={styles.addAddressBtnText}>➕ Add New Address</Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        // Address Addition / Modification Form (Without default checkbox)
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
                              placeholder="10-digit mobile number (e.g. 9876543210)" 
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
                              placeholder="Flat, House no., Building, Company, Apartment" 
                              placeholderTextColor="#9ca3af"
                              value={addrStreet} 
                              onChangeText={setAddrStreet} 
                            />
                          </View>

                          <View style={styles.addressInputGroup}>
                            <Text style={styles.addressInputLabel}>Address Line 2 (Optional)</Text>
                            <TextInput 
                              style={styles.addressInput} 
                              placeholder="Area, Street, Sector, Landmark" 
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

                      <Text style={styles.detailSectionTitle}>2. Items Summary</Text>
                      {cartItems.map((item) => (
                        <View key={item.id} style={styles.checkoutItemRow}>
                          <Text style={{ color: '#374151', flex: 1 }}>{item.product.name} (x{item.quantity})</Text>
                          <Text style={{ color: '#111827', fontWeight: 'bold' }}>₹{(item.product.discountPrice ?? item.product.price) * item.quantity}</Text>
                        </View>
                      ))}
                    </View>

                    {/* Right summary card */}
                    <View style={[styles.totalsCard, { flex: 1, marginLeft: isDesktop ? 20 : 0 }]}>
                      <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#1b4332', marginBottom: 12 }}>Payable Invoice</Text>
                      <View style={styles.totalRow}><Text style={styles.totalLabel}>Invoice Subtotal</Text><Text style={styles.totalVal}>₹{cartTotals.total}</Text></View>
                      <View style={styles.totalRow}><Text style={styles.totalLabel}>Delivery Charge</Text><Text style={[styles.totalVal, { color: '#2d6a4f' }]}>FREE</Text></View>
                      <View style={[styles.totalRow, { borderTopWidth: 1, borderColor: '#e5e7eb', paddingTop: 10, marginTop: 10 }]}><Text style={[styles.totalLabel, { fontWeight: 'bold', color: '#111827' }]}>Amount Payable</Text><Text style={[styles.totalVal, { fontWeight: 'bold', color: '#2d6a4f', fontSize: 16 }]}>₹{cartTotals.total}</Text></View>
                      <Text style={{ color: '#6b7280', fontSize: 11, textAlign: 'center', marginTop: 12 }}>Method: TEST SANDBOX (No charge applied)</Text>
                      
                      {!selectedAddressId && (
                        <Text style={{ color: '#ef4444', fontSize: 12, fontWeight: 'bold', marginTop: 12, textAlign: 'center' }}>
                          ⚠️ Please select a delivery address before placing your order.
                        </Text>
                      )}

                      <TouchableOpacity 
                        style={[
                          styles.submitBtn, 
                          { marginTop: 20 },
                          !selectedAddressId && { backgroundColor: '#9ca3af' }
                        ]} 
                        onPress={handlePlaceOrder}
                        disabled={!selectedAddressId}
                      >
                        <Text style={styles.submitBtnText}>Place Sandbox Order 🚜</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </ScrollView>
              </View>
            )}

            {activeScreen === 'confirmation' && (
              // Order Confirmation Screen
              <View style={styles.centered}>
                <Text style={{ fontSize: 60 }}>🎉</Text>
                <Text style={styles.confirmationTitle}>Order Placed Successfully!</Text>
                <Text style={styles.confirmationSubtitle}>Your sandbox order has been created. Inventory has been updated, and your cart is cleared.</Text>
                
                <TouchableOpacity 
                  style={[styles.submitBtn, { width: 220, marginTop: 30 }]} 
                  onPress={() => { setActiveTab('orders'); setActiveScreen('list'); setSelectedOrderDetails(null); }}
                >
                  <Text style={styles.submitBtnText}>View My Orders</Text>
                </TouchableOpacity>
              </View>
            )}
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
                        <Text style={{ color: '#2d6a4f', fontWeight: 'bold', fontSize: 14 }}>Total paid: ₹{order.totalAmount}</Text>
                        <View style={styles.statusPill}>
                          <Text style={{ color: '#ffffff', fontSize: 11, fontWeight: 'bold' }}>{order.status}</Text>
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
                      <View style={styles.totalRow}><Text style={styles.totalLabel}>Paid Amount</Text><Text style={styles.totalVal}>₹{selectedOrderDetails.totalAmount}</Text></View>
                      <View style={styles.totalRow}><Text style={styles.totalLabel}>Invoice Status</Text><Text style={[styles.totalVal, { color: '#2d6a4f' }]}>{selectedOrderDetails.paymentStatus}</Text></View>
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
                <Text style={styles.profileName}>{userProfile.farmerProfile?.name || 'Farmer'}</Text>
                <Text style={styles.profileText}>📧 Email: {userProfile.email}</Text>
                <Text style={styles.profileText}>📞 Phone: {userProfile.farmerProfile?.phoneNumber || 'Not provided'}</Text>
                <Text style={styles.profileText}>📍 Address: Not provided</Text>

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
                      <View style={{ backgroundColor: '#fef2f2', borderLeftWidth: 4, borderColor: '#dc2626', padding: 12, borderRadius: 4, marginBottom: 8 }}>
                        <Text style={{ color: '#b91c1c', fontWeight: 'bold', fontSize: 13, marginBottom: 2 }}>❌ Seller Application: REJECTED</Text>
                        <Text style={{ color: '#991b1b', fontSize: 12, marginBottom: 6 }}>Reason: {sellerApp.rejectionReason || 'Details do not meet platform guidelines.'}</Text>
                        <TouchableOpacity 
                          style={{ backgroundColor: '#dc2626', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 4, alignSelf: 'flex-start' }}
                          onPress={() => setShowSellerForm(true)}
                        >
                          <Text style={{ color: '#fff', fontSize: 11, fontWeight: 'bold' }}>✏️ Re-apply / Edit Details</Text>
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
          <TouchableOpacity style={styles.tabItem} onPress={() => { setActiveTab('home'); setActiveScreen('list'); setSelectedProductId(null); }}>
            <Text style={[styles.tabText, activeTab === 'home' && styles.tabActive]}>🏠 Home</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.tabItem} onPress={() => { setActiveTab('wishlist'); setActiveScreen('list'); }}>
            <Text style={[styles.tabText, activeTab === 'wishlist' && styles.tabActive]}>❤️ Wishlist</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.tabItem} onPress={() => { setActiveTab('cart'); setActiveScreen('list'); }}>
            <Text style={[styles.tabText, activeTab === 'cart' && styles.tabActive]}>🛒 Cart</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.tabItem} onPress={() => { setActiveTab('orders'); setSelectedOrderDetails(null); }}>
            <Text style={[styles.tabText, activeTab === 'orders' && styles.tabActive]}>📦 Orders</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('profile')}>
            <Text style={[styles.tabText, activeTab === 'profile' && styles.tabActive]}>👤 Profile</Text>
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
    height: 64,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    zIndex: 100,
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
    height: 380,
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
  },
  tabItem: {
    padding: 8,
  },
  tabText: {
    color: '#4b5563',
    fontSize: 13,
  },
  tabActive: {
    color: '#2d6a4f',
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
});
