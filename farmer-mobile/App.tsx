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
  Alert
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

interface Order {
  id: number;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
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

export default function App() {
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

  // Fetch categories on mount
  useEffect(() => {
    fetchCategories();
  }, []);

  // Fetch products and active user status when authenticated
  useEffect(() => {
    if (token && userProfile) {
      if (activeTab === 'home' && activeScreen === 'list') {
        fetchProducts();
      } else if (activeTab === 'cart' && activeScreen === 'list') {
        fetchCart();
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
    try {
      const response = await fetch(`${API_BASE_URL}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({}), // Uses backend default address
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

  // 1. Render Unauthenticated Login/Register Mobile Screen
  if (!token || !userProfile) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="light" />
        <ScrollView contentContainerStyle={styles.authScroll}>
          <View style={styles.authContainer}>
            <Text style={styles.brandTitle}>KisanKart</Text>
            <Text style={styles.brandSubtitle}>
              {isLogin ? 'Farmer App Sign In' : 'Create Farmer Account'}
            </Text>

            {authError && (
              <View style={[
                styles.errorBox, 
                authError.includes('successful') && { borderColor: '#52b788', backgroundColor: 'rgba(82, 183, 136, 0.15)' }
              ]}>
                <Text style={[styles.errorText, authError.includes('successful') && { color: '#52b788' }]}>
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

  // 2. Render Authenticated Farmer Mobile Application
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      
      <View style={styles.container}>
        {/* ==========================================
            HOME TAB SCREEN
            ========================================== */}
        {activeTab === 'home' && (
          <View style={{ flex: 1 }}>
            {activeScreen === 'list' ? (
              // List View Catalog
              <View style={{ flex: 1 }}>
                <View style={styles.header}>
                  <View>
                    <Text style={styles.welcomeText}>Namaste,</Text>
                    <Text style={styles.farmerName}>{userProfile.farmerProfile?.name || 'Rajesh Kumar'} 🌾</Text>
                  </View>
                  <View style={styles.weatherBadge}>
                    <Text style={styles.weatherText}>Satara: 28°C ☀️</Text>
                  </View>
                </View>

                <View style={styles.searchRow}>
                  <View style={styles.searchContainer}>
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search seeds, fertilizers, tools..."
                      placeholderTextColor="#9ca3af"
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>
                  <TouchableOpacity style={styles.filterTrigger} onPress={() => setShowFilterPanel(!showFilterPanel)}>
                    <Text style={styles.filterTriggerText}>⚙️ Filter</Text>
                  </TouchableOpacity>
                </View>

                {showFilterPanel && (
                  <View style={styles.filterPanel}>
                    <Text style={styles.filterTitle}>Filter Options</Text>
                    <View style={styles.priceFilterRow}>
                      <TextInput style={styles.filterInput} placeholder="Min Price" placeholderTextColor="#6b7280" keyboardType="numeric" value={minPrice} onChangeText={setMinPrice} />
                      <Text style={{ color: '#ffffff' }}>to</Text>
                      <TextInput style={styles.filterInput} placeholder="Max Price" placeholderTextColor="#6b7280" keyboardType="numeric" value={maxPrice} onChangeText={setMaxPrice} />
                    </View>
                    <View style={styles.priceFilterRow}>
                      <TextInput style={[styles.filterInput, { flex: 1 }]} placeholder="Filter Brand (e.g. IFFCO, Falcon)" placeholderTextColor="#6b7280" value={selectedBrand} onChangeText={setSelectedBrand} />
                    </View>
                    <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                      <TouchableOpacity style={[styles.submitBtn, { flex: 1, height: 36, marginTop: 0 }]} onPress={() => { setShowFilterPanel(false); fetchProducts(); }}>
                        <Text style={styles.submitBtnText}>Apply</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.submitBtn, { flex: 1, height: 36, marginTop: 0, backgroundColor: '#4b5563' }]} onPress={clearFilters}>
                        <Text style={styles.submitBtnText}>Reset</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {catalogError && (
                  <View style={styles.errorBox}><Text style={styles.errorText}>{catalogError}</Text></View>
                )}

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                  <Text style={styles.sectionTitle}>Shop Categories</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoriesScroll}>
                    <TouchableOpacity 
                      style={[styles.categoryCard, selectedCatId === null && { borderColor: '#52b788', backgroundColor: 'rgba(82, 183, 136, 0.15)' }]} 
                      onPress={() => setSelectedCatId(null)}
                    >
                      <Text style={[styles.categoryText, selectedCatId === null && { color: '#ffffff' }]}>All Catalog</Text>
                    </TouchableOpacity>
                    {categories.map((cat) => (
                      <TouchableOpacity 
                        key={cat.id} 
                        style={[styles.categoryCard, selectedCatId === cat.id && { borderColor: '#52b788', backgroundColor: 'rgba(82, 183, 136, 0.15)' }]} 
                        onPress={() => setSelectedCatId(cat.id)}
                      >
                        <Text style={[styles.categoryText, selectedCatId === cat.id && { color: '#ffffff' }]}>{cat.name}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>

                  <Text style={styles.sectionTitle}>Available Products</Text>
                  {loadingProducts ? (
                    <ActivityIndicator size="large" color="#52b788" style={{ marginTop: 20 }} />
                  ) : (
                    <View style={styles.productGrid}>
                      {products.map((p) => {
                        const image = p.images?.[0]?.imageUrl || 'https://images.unsplash.com/photo-1592841200221-a6898f307baa';
                        return (
                          <TouchableOpacity key={p.id} style={styles.productCard} onPress={() => handleProductSelect(p.id)}>
                            <Image source={{ uri: image }} style={styles.productImage} />
                            <View style={styles.productDetails}>
                              <Text numberOfLines={1} style={styles.productName}>{p.name}</Text>
                              <Text style={styles.productUnit}>{p.unit}</Text>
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
                              <Text style={{ fontSize: 10, color: '#52b788', marginTop: 2 }}>{p.brand}</Text>
                            </View>
                          </TouchableOpacity>
                        );
                      })}
                      {products.length === 0 && (
                        <Text style={{ color: '#9ca3af', textAlign: 'center', width: '100%', marginVertical: 30 }}>
                          No agricultural inputs match search parameters.
                        </Text>
                      )}
                    </View>
                  )}
                </ScrollView>
              </View>
            ) : (
              // Dedicated Product Details Screen
              <View style={{ flex: 1 }}>
                <TouchableOpacity style={styles.backButton} onPress={() => { setActiveScreen('list'); setSelectedProductId(null); setSelectedProductDetails(null); }}>
                  <Text style={styles.backButtonText}>&larr; Back to Shop</Text>
                </TouchableOpacity>

                {loadingDetails || !selectedProductDetails ? (
                  <ActivityIndicator size="large" color="#52b788" style={{ marginTop: 50 }} />
                ) : (
                  <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.scrollContent, { paddingBottom: 100 }]}>
                    <Image 
                      source={{ uri: selectedProductDetails.images?.[0]?.imageUrl || 'https://images.unsplash.com/photo-1592841200221-a6898f307baa' }} 
                      style={styles.detailImage} 
                    />

                    <View style={styles.detailContainer}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={styles.detailBrand}>{selectedProductDetails.brand}</Text>
                        <TouchableOpacity onPress={() => handleWishlistToggle(selectedProductDetails.id)}>
                          <Text style={{ fontSize: 22 }}>
                            {wishlistItems.some(item => item.productId === selectedProductDetails.id) ? '❤️' : '🤍'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                      <Text style={styles.detailName}>{selectedProductDetails.name}</Text>
                      <Text style={styles.detailUnit}>Sold in: {selectedProductDetails.unit}</Text>

                      <View style={styles.detailPriceRow}>
                        {selectedProductDetails.discountPrice ? (
                          <>
                            <Text style={styles.detailPrice}>₹{selectedProductDetails.discountPrice}</Text>
                            <Text style={styles.detailOriginal}>₹{selectedProductDetails.price}</Text>
                          </>
                        ) : (
                          <Text style={styles.detailPrice}>₹{selectedProductDetails.price}</Text>
                        )}
                      </View>

                      <View style={styles.badgeRow}>
                        <View style={[styles.weatherBadge, { backgroundColor: selectedProductDetails.availability ? '#1b4332' : '#f87171', borderColor: selectedProductDetails.availability ? '#40916c' : '#f87171' }]}>
                          <Text style={styles.weatherText}>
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

                      <Text style={styles.detailSectionTitle}>Local Verified Seller</Text>
                      <View style={styles.sellerCard}>
                        <Text style={styles.sellerName}>{selectedProductDetails.seller?.businessName}</Text>
                        <Text style={styles.sellerText}>📞 {selectedProductDetails.seller?.phoneNumber}</Text>
                        <Text style={styles.sellerText}>📍 {selectedProductDetails.seller?.address}</Text>
                      </View>

                      <TouchableOpacity 
                        style={[styles.submitBtn, { marginTop: 30 }, !selectedProductDetails.availability && { backgroundColor: '#4b5563' }]} 
                        onPress={() => handleAddToCart(selectedProductDetails.id, 1)}
                        disabled={!selectedProductDetails.availability}
                      >
                        <Text style={styles.submitBtnText}>
                          {selectedProductDetails.availability ? 'Add to Cart' : 'Out of Stock'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </ScrollView>
                )}
              </View>
            )}
          </View>
        )}

        {/* ==========================================
            WISHLIST TAB SCREEN
            ========================================== */}
        {activeTab === 'wishlist' && (
          <View style={{ flex: 1 }}>
            <Text style={[styles.sectionTitle, { fontSize: 20, marginTop: 16, marginBottom: 16 }]}>My Wishlist</Text>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
              {wishlistItems.map((item) => (
                <View key={item.id} style={styles.wishlistRow}>
                  <Image source={{ uri: item.product.images?.[0]?.imageUrl || 'https://images.unsplash.com/photo-1592841200221-a6898f307baa' }} style={styles.cartRowImage} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text numberOfLines={1} style={styles.cartItemName}>{item.product.name}</Text>
                    <Text style={styles.cartItemSeller}>{item.product.brand}</Text>
                    <Text style={styles.cartItemPrice}>₹{item.product.discountPrice ?? item.product.price}</Text>
                  </View>
                  <View style={{ gap: 8 }}>
                    <TouchableOpacity style={[styles.submitBtn, { height: 32, paddingHorizontal: 12, marginTop: 0 }]} onPress={() => handleAddToCart(item.productId, 1)}>
                      <Text style={[styles.submitBtnText, { fontSize: 12 }]}>Buy Now</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.submitBtn, { height: 32, paddingHorizontal: 12, marginTop: 0, backgroundColor: '#f87171' }]} onPress={() => handleWishlistToggle(item.productId)}>
                      <Text style={[styles.submitBtnText, { fontSize: 12 }]}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
              {wishlistItems.length === 0 && (
                <Text style={{ color: '#9ca3af', textAlign: 'center', marginTop: 50 }}>Your wishlist is empty.</Text>
              )}
            </ScrollView>
          </View>
        )}

        {/* ==========================================
            CART TAB SCREEN
            ========================================== */}
        {activeTab === 'cart' && (
          <View style={{ flex: 1 }}>
            {activeScreen === 'list' && (
              // Cart View List
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, marginBottom: 16 }}>
                  <Text style={[styles.sectionTitle, { fontSize: 20, marginVertical: 0 }]}>Shopping Cart</Text>
                  {cartItems.length > 0 && (
                    <TouchableOpacity onPress={handleClearCart}>
                      <Text style={{ color: '#f87171', fontWeight: 'bold' }}>Clear All</Text>
                    </TouchableOpacity>
                  )}
                </View>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                  {cartItems.map((item) => (
                    <View key={item.id} style={styles.wishlistRow}>
                      <Image source={{ uri: item.product.images?.[0]?.imageUrl || 'https://images.unsplash.com/photo-1592841200221-a6898f307baa' }} style={styles.cartRowImage} />
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text numberOfLines={1} style={styles.cartItemName}>{item.product.name}</Text>
                        <Text style={styles.cartItemSeller}>{item.product.seller?.businessName}</Text>
                        <Text style={styles.cartItemPrice}>₹{item.product.discountPrice ?? item.product.price} / {item.product.unit}</Text>
                        
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 12 }}>
                          <TouchableOpacity style={styles.qtyControl} onPress={() => handleUpdateCartQuantity(item.id, item.quantity - 1)}>
                            <Text style={{ color: '#ffffff', fontWeight: 'bold' }}>-</Text>
                          </TouchableOpacity>
                          <Text style={{ color: '#ffffff', fontWeight: 'bold' }}>{item.quantity}</Text>
                          <TouchableOpacity style={styles.qtyControl} onPress={() => handleUpdateCartQuantity(item.id, item.quantity + 1)}>
                            <Text style={{ color: '#ffffff', fontWeight: 'bold' }}>+</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                      <TouchableOpacity onPress={() => handleRemoveCartItem(item.id)}>
                        <Text style={{ fontSize: 18, color: '#f87171' }}>🗑️</Text>
                      </TouchableOpacity>
                    </View>
                  ))}

                  {cartItems.length > 0 ? (
                    <View style={styles.totalsCard}>
                      <View style={styles.totalRow}><Text style={styles.totalLabel}>Subtotal</Text><Text style={styles.totalVal}>₹{cartTotals.subtotal}</Text></View>
                      <View style={styles.totalRow}><Text style={styles.totalLabel}>Savings</Text><Text style={[styles.totalVal, { color: '#52b788' }]}>-₹{cartTotals.discount}</Text></View>
                      <View style={[styles.totalRow, { borderTopWidth: 1, borderColor: '#374151', paddingTop: 10, marginTop: 10 }]}><Text style={[styles.totalLabel, { fontWeight: 'bold', color: '#ffffff' }]}>Order Total</Text><Text style={[styles.totalVal, { fontWeight: 'bold', color: '#ffffff' }]}>₹{cartTotals.total}</Text></View>
                      
                      <TouchableOpacity style={[styles.submitBtn, { marginTop: 20 }]} onPress={() => setActiveScreen('checkout')}>
                        <Text style={styles.submitBtnText}>Proceed to Checkout</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <Text style={{ color: '#9ca3af', textAlign: 'center', marginTop: 50 }}>Your cart is empty.</Text>
                  )}
                </ScrollView>
              </View>
            )}

            {activeScreen === 'checkout' && (
              // Checkout Screen
              <View style={{ flex: 1 }}>
                <TouchableOpacity style={styles.backButton} onPress={() => setActiveScreen('list')}>
                  <Text style={styles.backButtonText}>&larr; Back to Cart</Text>
                </TouchableOpacity>

                <Text style={[styles.sectionTitle, { fontSize: 20 }]}>Secure Checkout</Text>
                
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                  <Text style={styles.detailSectionTitle}>Delivery Address</Text>
                  {userProfile.addresses && userProfile.addresses.length > 0 ? (
                    <View style={styles.sellerCard}>
                      <Text style={styles.sellerName}>{userProfile.farmerProfile?.name}</Text>
                      <Text style={styles.sellerText}>📍 {userProfile.addresses[0].street}, {userProfile.addresses[0].city}, {userProfile.addresses[0].state} - {userProfile.addresses[0].postalCode}</Text>
                    </View>
                  ) : (
                    <View style={styles.errorBox}>
                      <Text style={styles.errorText}>No address found on profile. Placing order will default address.</Text>
                    </View>
                  )}

                  <Text style={styles.detailSectionTitle}>Order Items Summary</Text>
                  {cartItems.map((item) => (
                    <View key={item.id} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#1f2937' }}>
                      <Text style={{ color: '#9ca3af', flex: 1 }}>{item.product.name} (x{item.quantity})</Text>
                      <Text style={{ color: '#ffffff', fontWeight: '600' }}>₹{(item.product.discountPrice ?? item.product.price) * item.quantity}</Text>
                    </View>
                  ))}

                  <View style={[styles.totalsCard, { marginTop: 30 }]}>
                    <View style={styles.totalRow}><Text style={styles.totalLabel}>Final Subtotal</Text><Text style={styles.totalVal}>₹{cartTotals.total}</Text></View>
                    <View style={styles.totalRow}><Text style={styles.totalLabel}>Delivery Charge</Text><Text style={[styles.totalVal, { color: '#52b788' }]}>FREE</Text></View>
                    <View style={[styles.totalRow, { borderTopWidth: 1, borderColor: '#374151', paddingTop: 10, marginTop: 10 }]}><Text style={[styles.totalLabel, { fontWeight: 'bold', color: '#ffffff' }]}>Amount Payable</Text><Text style={[styles.totalVal, { fontWeight: 'bold', color: '#ffffff' }]}>₹{cartTotals.total}</Text></View>
                    <Text style={{ color: '#9ca3af', fontSize: 11, textAlign: 'center', marginTop: 10 }}>Payment Mode: TEST SANDBOX (No charge applied)</Text>
                    
                    <TouchableOpacity style={[styles.submitBtn, { marginTop: 20 }]} onPress={handlePlaceOrder}>
                      <Text style={styles.submitBtnText}>Place Test Order 🚜</Text>
                    </TouchableOpacity>
                  </View>
                </ScrollView>
              </View>
            )}

            {activeScreen === 'confirmation' && (
              // Order Confirmation Screen
              <View style={styles.centered}>
                <Text style={{ fontSize: 50 }}>🎉</Text>
                <Text style={[styles.farmerName, { fontSize: 24, marginTop: 10 }]}>Order Placed Successfully!</Text>
                <Text style={styles.wipDesc}>Your sandbox order has been created. Inventory has been adjusted, and your cart is cleared.</Text>
                
                <TouchableOpacity style={[styles.submitBtn, { width: 220, marginTop: 30 }]} onPress={() => { setActiveTab('orders'); setActiveScreen('list'); setSelectedOrderDetails(null); }}>
                  <Text style={styles.submitBtnText}>View My Orders</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* ==========================================
            MY ORDERS TAB SCREEN
            ========================================== */}
        {activeTab === 'orders' && (
          <View style={{ flex: 1 }}>
            {!selectedOrderDetails ? (
              // Order History List
              <View style={{ flex: 1 }}>
                <Text style={[styles.sectionTitle, { fontSize: 20, marginTop: 16, marginBottom: 16 }]}>Order History</Text>
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                  {orders.map((order) => (
                    <TouchableOpacity key={order.id} style={styles.orderHistoryCard} onPress={() => fetchOrderById(order.id)}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <Text style={{ color: '#ffffff', fontWeight: 'bold' }}>Order #{order.id}</Text>
                        <Text style={{ color: '#9ca3af', fontSize: 12 }}>{new Date(order.createdAt).toLocaleDateString()}</Text>
                      </View>
                      <Text style={{ color: '#9ca3af', fontSize: 12, marginTop: 4 }}>
                        Items: {order.items.map(i => `${i.product?.name} (x${i.quantity})`).join(', ')}
                      </Text>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
                        <Text style={{ color: '#52b788', fontWeight: 'bold' }}>Total: ₹{order.totalAmount}</Text>
                        <View style={styles.statusPill}>
                          <Text style={{ color: '#ffffff', fontSize: 11, fontWeight: 'bold' }}>{order.status}</Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  ))}
                  {orders.length === 0 && (
                    <Text style={{ color: '#9ca3af', textAlign: 'center', marginTop: 50 }}>You have placed no orders yet.</Text>
                  )}
                </ScrollView>
              </View>
            ) : (
              // Dedicated Order Tracking / Details Screen
              <View style={{ flex: 1 }}>
                <TouchableOpacity style={styles.backButton} onPress={() => setSelectedOrderDetails(null)}>
                  <Text style={styles.backButtonText}>&larr; Back to History</Text>
                </TouchableOpacity>

                {loadingOrderDetails ? (
                  <ActivityIndicator size="large" color="#52b788" style={{ marginTop: 50 }} />
                ) : (
                  <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.scrollContent, { paddingBottom: 100 }]}>
                    <Text style={[styles.sectionTitle, { fontSize: 20, marginVertical: 0 }]}>Order Details #{selectedOrderDetails.id}</Text>
                    <Text style={{ color: '#9ca3af', fontSize: 12 }}>Placed on: {new Date(selectedOrderDetails.createdAt).toLocaleString()}</Text>

                    {/* Timeline tracking panel */}
                    <Text style={styles.detailSectionTitle}>Order Status Tracking</Text>
                    <View style={styles.timelineContainer}>
                      {['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'].map((step, idx) => {
                        const currentIdx = getStatusStep(selectedOrderDetails.status);
                        const isDone = idx <= currentIdx;
                        return (
                          <View key={step} style={styles.timelineRow}>
                            <View style={[styles.timelineDot, isDone && { backgroundColor: '#52b788' }]} />
                            <Text style={[styles.timelineText, isDone && { color: '#ffffff', fontWeight: 'bold' }]}>
                              {step} {idx === currentIdx && '👈'}
                            </Text>
                          </View>
                        );
                      })}
                    </View>

                    <Text style={styles.detailSectionTitle}>Items Ordered</Text>
                    {selectedOrderDetails.items.map((item) => (
                      <View key={item.id} style={styles.wishlistRow}>
                        <Image source={{ uri: item.product.images?.[0]?.imageUrl || 'https://images.unsplash.com/photo-1592841200221-a6898f307baa' }} style={styles.cartRowImage} />
                        <View style={{ flex: 1, marginLeft: 12 }}>
                          <Text numberOfLines={1} style={styles.cartItemName}>{item.product.name}</Text>
                          <Text style={styles.cartItemSeller}>{item.product.seller?.businessName}</Text>
                          <Text style={styles.cartItemPrice}>₹{item.priceAtPurchase} (x{item.quantity})</Text>
                        </View>
                      </View>
                    ))}

                    <View style={[styles.totalsCard, { marginTop: 20 }]}>
                      <View style={styles.totalRow}><Text style={styles.totalLabel}>Grand Total</Text><Text style={styles.totalVal}>₹{selectedOrderDetails.totalAmount}</Text></View>
                      <View style={styles.totalRow}><Text style={styles.totalLabel}>Payment Status</Text><Text style={[styles.totalVal, { color: '#52b788' }]}>{selectedOrderDetails.paymentStatus}</Text></View>
                    </View>
                  </ScrollView>
                )}
              </View>
            )}
          </View>
        )}

        {/* ==========================================
            PROFILE TAB SCREEN
            ========================================== */}
        {activeTab === 'profile' && (
          <View style={styles.centered}>
            <Text style={styles.farmerName}>Account Profile</Text>
            <Text style={styles.wipDesc}>Logged in as: {userProfile.email}</Text>
            <Text style={styles.wipDesc}>Phone: {userProfile.farmerProfile?.phoneNumber}</Text>
            
            <TouchableOpacity style={[styles.submitBtn, { marginTop: 30, backgroundColor: '#f87171', width: 200 }]} onPress={handleLogout}>
              <Text style={styles.submitBtnText}>Logout</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Navigation Tab Bar */}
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0b0f19',
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  scrollContent: {
    paddingBottom: 85,
  },
  authScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  authContainer: {
    backgroundColor: '#111827',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
    padding: 24,
  },
  brandTitle: {
    color: '#ffffff',
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  brandSubtitle: {
    color: '#9ca3af',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 24,
  },
  errorBox: {
    backgroundColor: 'rgba(248, 113, 113, 0.15)',
    borderWidth: 1,
    borderColor: '#f87171',
    padding: 10,
    borderRadius: 8,
    marginBottom: 16,
  },
  errorText: {
    color: '#f87171',
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    color: '#9ca3af',
    fontSize: 13,
    marginBottom: 6,
    fontWeight: '500',
  },
  input: {
    backgroundColor: '#1f2937',
    borderWidth: 1,
    borderColor: '#374151',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 44,
    color: '#ffffff',
    fontSize: 15,
  },
  submitBtn: {
    backgroundColor: '#2d6a4f',
    borderRadius: 8,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
  },
  toggleBtn: {
    alignItems: 'center',
    marginTop: 16,
  },
  toggleBtnText: {
    color: '#52b788',
    fontSize: 13,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 16,
  },
  welcomeText: {
    color: '#9ca3af',
    fontSize: 14,
  },
  farmerName: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  weatherBadge: {
    backgroundColor: '#1b4332',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#40916c',
  },
  weatherText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 10,
  },
  searchContainer: {
    flex: 1,
    backgroundColor: '#1f2937',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 44,
    justifyContent: 'center',
  },
  searchInput: {
    color: '#ffffff',
    fontSize: 14,
  },
  filterTrigger: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#374151',
    borderRadius: 8,
    height: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  filterTriggerText: {
    color: '#52b788',
    fontWeight: '600',
    fontSize: 13,
  },
  filterPanel: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#374151',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  filterTitle: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 14,
    marginBottom: 10,
  },
  priceFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  filterInput: {
    backgroundColor: '#1f2937',
    borderWidth: 1,
    borderColor: '#374151',
    borderRadius: 6,
    height: 36,
    paddingHorizontal: 10,
    color: '#ffffff',
    fontSize: 13,
    flex: 1,
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 12,
    marginTop: 8,
  },
  categoriesScroll: {
    marginBottom: 20,
  },
  categoryCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1f2937',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 10,
  },
  categoryText: {
    color: '#52b788',
    fontWeight: '600',
    fontSize: 12,
  },
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  productCard: {
    backgroundColor: '#111827',
    borderRadius: 12,
    width: '48%',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
    overflow: 'hidden',
  },
  productImage: {
    width: '100%',
    height: 110,
    backgroundColor: '#1f2937',
  },
  productDetails: {
    padding: 8,
  },
  productName: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  productUnit: {
    color: '#9ca3af',
    fontSize: 10,
    marginTop: 2,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  productPrice: {
    color: '#52b788',
    fontSize: 14,
    fontWeight: 'bold',
  },
  originalPrice: {
    color: '#6b7280',
    fontSize: 10,
    textDecorationLine: 'line-through',
    marginLeft: 6,
  },
  tabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 60,
    backgroundColor: '#111827',
    borderTopWidth: 1,
    borderTopColor: '#1f2937',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  tabItem: {
    padding: 8,
  },
  tabText: {
    color: '#9ca3af',
    fontSize: 13,
  },
  tabActive: {
    color: '#52b788',
    fontWeight: 'bold',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  wipDesc: {
    color: '#9ca3af',
    fontSize: 13,
    marginTop: 6,
    textAlign: 'center',
  },
  backButton: {
    marginTop: 16,
    marginBottom: 16,
    alignSelf: 'flex-start',
  },
  backButtonText: {
    color: '#52b788',
    fontWeight: '600',
    fontSize: 14,
  },
  detailImage: {
    width: '100%',
    height: 220,
    borderRadius: 12,
    backgroundColor: '#1f2937',
  },
  detailContainer: {
    marginTop: 16,
  },
  detailBrand: {
    color: '#52b788',
    fontSize: 12,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  detailName: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 4,
  },
  detailUnit: {
    color: '#9ca3af',
    fontSize: 12,
    marginTop: 4,
  },
  detailPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 12,
  },
  detailPrice: {
    color: '#52b788',
    fontSize: 24,
    fontWeight: 'bold',
  },
  detailOriginal: {
    color: '#6b7280',
    fontSize: 16,
    textDecorationLine: 'line-through',
    marginLeft: 10,
  },
  badgeRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  detailSectionTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#1f2937',
    paddingBottom: 6,
  },
  detailText: {
    color: '#9ca3af',
    fontSize: 13,
    lineHeight: 18,
  },
  sellerCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1f2937',
    borderRadius: 8,
    padding: 12,
    marginTop: 6,
  },
  sellerName: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 14,
    marginBottom: 6,
  },
  sellerText: {
    color: '#9ca3af',
    fontSize: 12,
    marginTop: 2,
  },
  wishlistRow: {
    flexDirection: 'row',
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1f2937',
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
    alignItems: 'center',
  },
  cartRowImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#1f2937',
  },
  cartItemName: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 13,
  },
  cartItemSeller: {
    color: '#9ca3af',
    fontSize: 11,
    marginTop: 2,
  },
  cartItemPrice: {
    color: '#52b788',
    fontWeight: 'bold',
    fontSize: 13,
    marginTop: 2,
  },
  qtyControl: {
    backgroundColor: '#1f2937',
    borderWidth: 1,
    borderColor: '#374151',
    width: 26,
    height: 26,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  totalsCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1f2937',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 4,
  },
  totalLabel: {
    color: '#9ca3af',
    fontSize: 13,
  },
  totalVal: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  orderHistoryCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1f2937',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  statusPill: {
    backgroundColor: '#2d6a4f',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  timelineContainer: {
    backgroundColor: '#111827',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#4b5563',
    marginRight: 12,
  },
  timelineText: {
    color: '#9ca3af',
    fontSize: 13,
  },
});
