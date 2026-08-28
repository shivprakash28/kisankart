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

interface ProductMock {
  id: number;
  name: string;
  price: number;
  originalPrice: number;
  unit: string;
  rating: number;
  image: string;
}

const API_BASE_URL = 'http://localhost:5000/api';

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'home' | 'cart' | 'orders' | 'profile'>('home');
  const [searchQuery, setSearchQuery] = useState('');

  // Authentication State
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const products: ProductMock[] = [
    {
      id: 1,
      name: 'Pusa Ruby Hybrid Tomato Seeds',
      price: 199,
      originalPrice: 250,
      unit: 'Packet (100g)',
      rating: 5.0,
      image: 'https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&q=80&w=200',
    },
    {
      id: 2,
      name: 'Premium Organic Vermicompost',
      price: 399,
      originalPrice: 499,
      unit: 'Bag (25kg)',
      rating: 4.8,
      image: 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?auto=format&fit=crop&q=80&w=200',
    },
    {
      id: 3,
      name: '2-in-1 Knapsack Sprayer',
      price: 2850,
      originalPrice: 3200,
      unit: 'Unit',
      rating: 4.5,
      image: 'https://images.unsplash.com/photo-1599824434842-89cd4f052528?auto=format&fit=crop&q=80&w=200',
    },
  ];

  // Verify and fetch profile on load
  const fetchProfile = async (authToken: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
      });
      if (response.status === 401) {
        handleLogout();
        return;
      }
      const json = await response.json();
      if (json.status === 'success') {
        setUserProfile(json.data.user);
      } else {
        handleLogout();
      }
    } catch (err) {
      console.error('Failed to connect to backend server:', err);
      setAuthError('Backend server is offline. Please run the backend service on port 5000.');
    }
  };

  const handleLogout = () => {
    setToken(null);
    setUserProfile(null);
    setAuthError(null);
    setEmail('');
    setPassword('');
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
        headers: {
          'Content-Type': 'application/json',
        },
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
        // Toggle to login form after successful registration
        setIsLogin(true);
        setPassword('');
        setAuthError('Registration successful! Please login with your new account.');
      }
    } catch (err) {
      console.error('Auth request failed:', err);
      setAuthError('Backend connection error: The server is offline or unreachable. Ensure the backend server runs on port 5000.');
    } finally {
      setAuthLoading(false);
    }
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

          {/* Search bar */}
          <View style={styles.searchContainer}>
            <TextInput
              style={styles.searchInput}
              placeholder="Search seeds, fertilizers, tools..."
              placeholderTextColor="#9ca3af"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {/* Quick Banner */}
            <View style={styles.promoBanner}>
              <Text style={styles.promoTitle}>Kisan Super Deals</Text>
              <Text style={styles.promoSubtitle}>Get up to 20% off on Hybrid Vegetable Seeds</Text>
            </View>

            {/* Categories */}
            <Text style={styles.sectionTitle}>Shop Categories</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoriesScroll}>
              {['Seeds', 'Fertilizers', 'Pesticides', 'Tools', 'Irrigation'].map((cat, idx) => (
                <TouchableOpacity key={idx} style={styles.categoryCard}>
                  <Text style={styles.categoryText}>{cat}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Featured Products */}
            <Text style={styles.sectionTitle}>Recommended Inputs</Text>
            <View style={styles.productGrid}>
              {products.map((p) => (
                <View key={p.id} style={styles.productCard}>
                  <Image source={{ uri: p.image }} style={styles.productImage} />
                  <View style={styles.productDetails}>
                    <Text numberOfLines={1} style={styles.productName}>{p.name}</Text>
                    <Text style={styles.productUnit}>{p.unit}</Text>
                    <View style={styles.priceRow}>
                      <Text style={styles.productPrice}>₹{p.price}</Text>
                      <Text style={styles.originalPrice}>₹{p.originalPrice}</Text>
                    </View>
                    <TouchableOpacity style={styles.addButton}>
                      <Text style={styles.addButtonText}>Add to Cart</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      )}

      {activeTab === 'profile' && (
        <View style={styles.centered}>
          <Text style={styles.farmerName}>Account Profile</Text>
          <Text style={styles.wipDesc}>Logged in as: {userProfile.email}</Text>
          <Text style={styles.wipDesc}>Phone: {userProfile.farmerProfile?.phoneNumber}</Text>
          
          <TouchableOpacity style={[styles.submitBtn, { marginTop: 30, backgroundColor: '#f87171' }]} onPress={handleLogout}>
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
        <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('home')}>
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
  searchContainer: {
    backgroundColor: '#1f2937',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 48,
    justifyContent: 'center',
    marginBottom: 16,
  },
  searchInput: {
    color: '#ffffff',
    fontSize: 15,
  },
  promoBanner: {
    backgroundColor: '#2d6a4f',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  promoTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  promoSubtitle: {
    color: '#d8f3dc',
    fontSize: 13,
    marginTop: 4,
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  categoriesScroll: {
    marginBottom: 20,
  },
  categoryCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1f2937',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    marginRight: 10,
  },
  categoryText: {
    color: '#52b788',
    fontWeight: '600',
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
    height: 120,
    backgroundColor: '#1f2937',
  },
  productDetails: {
    padding: 10,
  },
  productName: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
  productUnit: {
    color: '#9ca3af',
    fontSize: 11,
    marginTop: 2,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 10,
  },
  productPrice: {
    color: '#52b788',
    fontSize: 15,
    fontWeight: 'bold',
  },
  originalPrice: {
    color: '#6b7280',
    fontSize: 11,
    textDecorationLine: 'line-through',
    marginLeft: 6,
  },
  addButton: {
    backgroundColor: '#2d6a4f',
    borderRadius: 6,
    paddingVertical: 6,
    alignItems: 'center',
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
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
});
