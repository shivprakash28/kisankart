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
  ActivityIndicator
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

const API_BASE_URL = 'http://localhost:5000/api';

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'home' | 'cart' | 'orders' | 'profile'>('home');
  
  // Navigation Screens
  const [activeScreen, setActiveScreen] = useState<'list' | 'details'>('list');
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [selectedProductDetails, setSelectedProductDetails] = useState<Product | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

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

  // Fetch products when query/filter/token state changes
  useEffect(() => {
    if (token && userProfile && activeScreen === 'list') {
      fetchProducts();
    }
  }, [token, userProfile, searchQuery, selectedCatId, selectedBrand, activeScreen]);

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

  const handleLogout = () => {
    setToken(null);
    setUserProfile(null);
    setAuthError(null);
    setEmail('');
    setPassword('');
    setActiveScreen('list');
    setSelectedProductId(null);
    setSelectedProductDetails(null);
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
      
      {activeTab === 'home' && (
        <View style={styles.container}>
          {activeScreen === 'list' ? (
            // ==========================================
            // SHOP CATALOG SCREEN (LIST VIEW)
            // ==========================================
            <View style={{ flex: 1 }}>
              {/* Header */}
              <View style={styles.header}>
                <View>
                  <Text style={styles.welcomeText}>Namaste,</Text>
                  <Text style={styles.farmerName}>{userProfile.farmerProfile?.name || 'Rajesh Kumar'} 🌾</Text>
                </View>
                <View style={styles.weatherBadge}>
                  <Text style={styles.weatherText}>Satara: 28°C ☀️</Text>
                </View>
              </View>

              {/* Search bar & Filter Trigger */}
              <View style={styles.searchRow}>
                <View style={styles.searchContainer}>
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search seeds, fertilizers, pumps..."
                    placeholderTextColor="#9ca3af"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                  />
                </View>
                <TouchableOpacity style={styles.filterTrigger} onPress={() => setShowFilterPanel(!showFilterPanel)}>
                  <Text style={styles.filterTriggerText}>⚙️ Filter</Text>
                </TouchableOpacity>
              </View>

              {/* Filter Panel Drawer */}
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
                {/* Horizontal Categories Scroll */}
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

                {/* Product listing grid */}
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
                            <Text style={{ fontSize: 10, color: 'var(--primary-glare)', marginTop: 2 }}>{p.brand}</Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                    {products.length === 0 && (
                      <Text style={{ color: '#9ca3af', textAlign: 'center', width: '100%', marginVertical: 30 }}>
                        No agricultural inputs match your filters or search.
                      </Text>
                    )}
                  </View>
                )}
              </ScrollView>
            </View>
          ) : (
            // ==========================================
            // PRODUCT DETAILS DEDICATED SCREEN
            // ==========================================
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
                    <Text style={styles.detailBrand}>{selectedProductDetails.brand}</Text>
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

                    <TouchableOpacity style={[styles.submitBtn, { marginTop: 30 }]} disabled={!selectedProductDetails.availability}>
                      <Text style={styles.submitBtnText}>Add to Cart</Text>
                    </TouchableOpacity>
                  </View>
                </ScrollView>
              )}
            </View>
          )}
        </View>
      )}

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

      {activeTab !== 'home' && activeTab !== 'profile' && (
        <View style={styles.centered}>
          <Text style={styles.farmerName}>{activeTab.toUpperCase()}</Text>
          <Text style={styles.wipText}>Module in development</Text>
          <Text style={styles.wipDesc}>Connecting to KisanKart server endpoint...</Text>
        </View>
      )}

      {/* Mock Navigation Tabs */}
      <View style={styles.tabBar}>
        <TouchableOpacity style={styles.tabItem} onPress={() => { setActiveTab('home'); setActiveScreen('list'); setSelectedProductId(null); }}>
          <Text style={[styles.tabText, activeTab === 'home' && styles.tabActive]}>🏠 Home</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('cart')}>
          <Text style={[styles.tabText, activeTab === 'cart' && styles.tabActive]}>🛒 Cart</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('orders')}>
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
    paddingBottom: 80,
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
  wipText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 8,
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
});
