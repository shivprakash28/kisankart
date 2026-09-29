import { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  BarChart2,
  Package, 
  ShoppingBag, 
  CheckCircle,
  LogOut,
  Mail,
  Lock,
  Store,
  Phone,
  MapPin,
  Loader,
  Edit,
  Trash2,
  RefreshCw,
  Plus,
  Settings,
  MoreVertical,
  Boxes,
  X
} from 'lucide-react';
import { SalesAnalyticsDashboard } from './components/SalesAnalyticsDashboard';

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
  subcategoryId: number;
  subcategory?: { name: string; category?: { name: string } };
  images?: { id?: number; imageUrl: string; isPrimary?: boolean }[];
  inventory?: { stock: number };
  stockSold?: number;
  stockRemaining?: number;
  initialStock?: number;
}

interface StoreData {
  id: number;
  userId: number;
  businessName: string;
  email: string;
  phoneNumber: string;
  businessType: string | null;
  gstin: string | null;
  pan: string | null;
  address: string;
  street: string | null;
  city: string | null;
  district: string | null;
  state: string | null;
  postalCode: string | null;
  description: string | null;
  verificationStatus: string;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
}

interface InventoryItem {
  id: number;
  productId: number;
  stock: number;
  product: {
    name: string;
    brand: string;
    price: number;
    unit: string;
    status: string;
    availability: boolean;
    subcategory: { name: string };
  };
}

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem('seller_token'));
  const [userProfile, setUserProfile] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Catalog states
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [dashboardStats, setDashboardStats] = useState<any>({
    totalProducts: 0,
    activeProducts: 0,
    totalInventory: 0,
    lowStockProducts: 0,
    totalOrders: 0,
    pendingOrders: 0,
  });

  // Add/Edit Product Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [showSellerSettingsDropdown, setShowSellerSettingsDropdown] = useState(false);

  // Products Table Three-dot Action Menu and Stock Details Modal state
  const [activeProductMenuId, setActiveProductMenuId] = useState<number | null>(null);
  const [stockDetailsProduct, setStockDetailsProduct] = useState<Product | null>(null);
  const [loadingStockDetails, setLoadingStockDetails] = useState(false);

  // Click outside listener for settings dropdown in sidebar and product three-dot menu
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.sidebar-item')) {
        setShowSellerSettingsDropdown(false);
      }
      if (!target.closest('.product-menu-container')) {
        setActiveProductMenuId(null);
      }
    };
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, []);

  const handleOpenStockDetails = async (product: Product) => {
    setActiveProductMenuId(null);
    setStockDetailsProduct(product);
    setLoadingStockDetails(true);
    try {
      const res = await fetch(`${API_BASE_URL}/seller/products/${product.id}/stock`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      if (res.ok && json.status === 'success') {
        setStockDetailsProduct(prev => prev ? {
          ...prev,
          stockSold: json.data.stockSold,
          stockRemaining: json.data.stockRemaining,
          initialStock: json.data.initialStock,
          unit: json.data.unit || prev.unit,
        } : null);
      }
    } catch (err) {
      console.error('Failed to load fresh stock details:', err);
    } finally {
      setLoadingStockDetails(false);
    }
  };
  const [uploadedImages, setUploadedImages] = useState<{ id?: number; data?: string; imageUrl?: string; isPrimary: boolean }[]>([]);
  const [prodName, setProdName] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodBrand, setProdBrand] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodDiscount, setProdDiscount] = useState('');
  const [prodUnit, setProdUnit] = useState('Packet');
  const [prodStock, setProdStock] = useState('50');
  const [prodSpecs, setProdSpecs] = useState('');
  const [selectedCatId, setSelectedCatId] = useState('');
  const [selectedSubId, setSelectedSubId] = useState('');
  const [customSubcategory, setCustomSubcategory] = useState('');

  // Store Tab state
  const [storeData, setStoreData] = useState<StoreData | null>(null);
  const [loadingStore, setLoadingStore] = useState(false);
  const [storeError, setStoreError] = useState<string | null>(null);
  const [isEditStoreModalOpen, setIsEditStoreModalOpen] = useState(false);
  const [editStoreForm, setEditStoreForm] = useState({
    businessName: '',
    phoneNumber: '',
    businessType: 'Individual',
    gstin: '',
    address: '',
    street: '',
    city: '',
    district: '',
    state: '',
    postalCode: '',
    description: '',
  });
  const [editStoreError, setEditStoreError] = useState<string | null>(null);
  const [savingStore, setSavingStore] = useState(false);
  const [storeSuccessMessage, setStoreSuccessMessage] = useState<string | null>(null);

  const fetchStore = async () => {
    if (!token) return;
    setLoadingStore(true);
    setStoreError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/seller/store`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      if (res.ok && json.status === 'success') {
        setStoreData(json.data.store);
      } else {
        setStoreError(json.message || 'Failed to load store information');
      }
    } catch (err: any) {
      console.error('Fetch store error:', err);
      setStoreError('Network error while loading store profile');
    } finally {
      setLoadingStore(false);
    }
  };

  useEffect(() => {
    if (token && activeTab === 'store') {
      fetchStore();
    }
  }, [token, activeTab]);

  const handleOpenEditStore = () => {
    if (!storeData) return;
    setEditStoreForm({
      businessName: storeData.businessName || '',
      phoneNumber: storeData.phoneNumber || '',
      businessType: storeData.businessType || 'Individual',
      gstin: storeData.gstin || '',
      address: storeData.address || '',
      street: storeData.street || '',
      city: storeData.city || '',
      district: storeData.district || '',
      state: storeData.state || '',
      postalCode: storeData.postalCode || '',
      description: storeData.description || '',
    });
    setEditStoreError(null);
    setIsEditStoreModalOpen(true);
  };

  const handleSaveStore = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditStoreError(null);

    if (!editStoreForm.businessName.trim()) {
      setEditStoreError('Business Name cannot be empty.');
      return;
    }
    if (!editStoreForm.phoneNumber.trim() || !/^\d{10}$/.test(editStoreForm.phoneNumber.trim())) {
      setEditStoreError('Phone number must be exactly 10 digits.');
      return;
    }
    if (!editStoreForm.address.trim()) {
      setEditStoreError('Address cannot be empty.');
      return;
    }
    if (editStoreForm.postalCode.trim() && !/^\d{6}$/.test(editStoreForm.postalCode.trim())) {
      setEditStoreError('PIN Code must be exactly 6 digits.');
      return;
    }
    if (editStoreForm.gstin.trim() && editStoreForm.gstin.trim().length !== 15) {
      setEditStoreError('GSTIN must be exactly 15 characters if provided.');
      return;
    }

    setSavingStore(true);
    try {
      const res = await fetch(`${API_BASE_URL}/seller/store`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(editStoreForm)
      });
      const json = await res.json();
      if (res.ok && json.status === 'success') {
        setStoreData(json.data.store);
        setUserProfile((prev: any) => prev ? {
          ...prev,
          sellerProfile: {
            ...prev.sellerProfile,
            businessName: json.data.store.businessName,
            phoneNumber: json.data.store.phoneNumber,
            address: json.data.store.address,
            city: json.data.store.city,
            state: json.data.store.state,
          }
        } : prev);
        setIsEditStoreModalOpen(false);
        setStoreSuccessMessage('Store profile updated successfully!');
        setTimeout(() => setStoreSuccessMessage(null), 4000);
      } else {
        setEditStoreError(json.message || 'Failed to update store');
      }
    } catch (err: any) {
      console.error('Save store error:', err);
      setEditStoreError('Network error while saving store');
    } finally {
      setSavingStore(false);
    }
  };

  // Inventory Quick Edit state
  const [updatingStockId, setUpdatingStockId] = useState<number | null>(null);
  const [stockEditValue, setStockEditValue] = useState('');

  // Auth Form states
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [address, setAddress] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Forgot Password state
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [forgotStep, setForgotStep] = useState<'request' | 'reset' | 'success'>('request');
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [forgotDevCode, setForgotDevCode] = useState<string | null>(null);
  const [forgotCooldown, setForgotCooldown] = useState(0);

  // Registration OTP Verification state
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [otpEmail, setOtpEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpDevCode, setOtpDevCode] = useState<string | null>(null);
  const [otpCooldown, setOtpCooldown] = useState(0);

  useEffect(() => {
    let timer: any;
    if (forgotCooldown > 0) {
      timer = setInterval(() => {
        setForgotCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [forgotCooldown]);

  useEffect(() => {
    let timer: any;
    if (otpCooldown > 0) {
      timer = setInterval(() => {
        setOtpCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [otpCooldown]);

  // Fetch initial profile
  useEffect(() => {
    if (token) {
      fetchProfile();
    }
  }, [token]);

  // Fetch catalog info when authenticated
  useEffect(() => {
    if (token && userProfile) {
      fetchCatalog();
    }
  }, [token, userProfile, activeTab]);

  const fetchProfile = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.status === 401) {
        handleLogout();
        return;
      }
      const json = await response.json();
      if (json.status === 'success') {
        const u = json.data.user;
        if (u.role !== 'SELLER' && !u.sellerProfile) {
          handleLogout();
          return;
        }
        setUserProfile(u);
      } else {
        handleLogout();
      }
    } catch (err) {
      console.error('Profile fetch failed:', err);
      setAuthError('Connection error: REST API is offline.');
    }
  };

  const fetchCatalog = async () => {
    setLoadingCatalog(true);
    setCatalogError(null);
    try {
      // 1. Fetch categories (always needed for selectors)
      const catRes = await fetch(`${API_BASE_URL}/categories`);
      const catJson = await catRes.json();
      if (catJson.status === 'success') {
        setCategories(catJson.data.categories);
      }

      // 2. Fetch products owned by this seller
      const prodRes = await fetch(`${API_BASE_URL}/seller/products`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const prodJson = await prodRes.json();
      if (prodJson.status === 'success') {
        setProducts(prodJson.data.products);
      }

      // 3. Fetch inventory details
      const invRes = await fetch(`${API_BASE_URL}/inventory`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const invJson = await invRes.json();
      if (invJson.status === 'success') {
        setInventory(invJson.data.inventory);
      }

      // 4. Fetch seller orders
      const ordRes = await fetch(`${API_BASE_URL}/seller/orders`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const ordJson = await ordRes.json();
      if (ordJson.status === 'success') {
        setOrders(ordJson.data.orders);
      }

      // 5. Fetch seller dashboard statistics
      const dashRes = await fetch(`${API_BASE_URL}/seller/dashboard`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const dashJson = await dashRes.json();
      if (dashJson.status === 'success') {
        setDashboardStats(dashJson.data.statistics);
      }
    } catch (err) {
      console.error('Failed to load catalog:', err);
      setCatalogError('Could not fetch products/inventory. The backend server might be offline.');
    } finally {
      setLoadingCatalog(false);
    }
  };

  const handleUpdateStatus = async (orderId: number, status: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/seller/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status }),
      });
      if (response.ok) {
        alert('Order status updated successfully.');
        fetchCatalog();
      } else {
        const json = await response.json();
        alert(json.message || 'Failed to update order status');
      }
    } catch (err) {
      console.error('Update status failed:', err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('seller_token');
    setToken(null);
    setUserProfile(null);
    setAuthError(null);
    setProducts([]);
    setInventory([]);
    setOrders([]);
    setDashboardStats({
      totalProducts: 0,
      activeProducts: 0,
      totalInventory: 0,
      lowStockProducts: 0,
      totalOrders: 0,
      pendingOrders: 0,
    });
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);

    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/register';
      const body = isLogin 
        ? { email, password }
        : { email, password, role: 'SELLER', name: businessName, businessName, phoneNumber, address };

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
        if (json.data.user.role !== 'SELLER' && !json.data.user.sellerProfile) {
          setAuthError('Unauthorized: Access restricted to registered Sellers/Applicants.');
          setAuthLoading(false);
          return;
        }
        localStorage.setItem('seller_token', json.data.token);
        setToken(json.data.token);
        setUserProfile(json.data.user);
      } else {
        const receivedDevOtp = json.devOtp || json.data?.devOtp || null;
        setOtpEmail(email);
        setOtpCode('');
        setOtpDevCode(receivedDevOtp);
        setOtpCooldown(60);
        setIsVerifyingOtp(true);
        setAuthError('Verification OTP sent! Please enter the 6-digit code to activate your account.');
      }
    } catch (err) {
      console.error('Auth request failed:', err);
      setAuthError('Backend connection error: The server is offline.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleVerifyOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode || otpCode.trim().length !== 6) {
      setAuthError('Please enter the 6-digit verification code.');
      return;
    }

    setAuthError(null);
    setAuthLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: otpEmail.trim(),
          code: otpCode.trim(),
        }),
      });

      const json = await response.json();

      if (!response.ok) {
        setAuthError(json.message || 'Verification failed. Please check the OTP and try again.');
        setAuthLoading(false);
        return;
      }

      setIsVerifyingOtp(false);
      setIsLogin(true);
      setEmail(otpEmail);
      setPassword('');
      setOtpCode('');
      setOtpDevCode(null);
      setAuthError('Email verified successfully! Please sign in with your credentials.');
    } catch (err) {
      console.error('Verify OTP error:', err);
      setAuthError('Backend connection error: server is offline.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!otpEmail) return;
    setAuthError(null);
    setAuthLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/resend-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: otpEmail.trim() }),
      });

      const json = await response.json();

      if (!response.ok) {
        setAuthError(json.message || 'Failed to resend OTP.');
        setAuthLoading(false);
        return;
      }

      const receivedDevOtp = json.devOtp || json.data?.devOtp || null;
      setOtpDevCode(receivedDevOtp);
      setOtpCooldown(60);
      setAuthError('New verification OTP sent! Please check your email or console.');
    } catch (err) {
      console.error('Resend OTP error:', err);
      setAuthError('Backend connection error: server is offline.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleForgotPasswordRequest = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!forgotEmail || !forgotEmail.includes('@')) {
      setAuthError('Please enter a valid registered seller email.');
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
        setAuthError(json.message || 'Failed to request password reset.');
        setAuthLoading(false);
        return;
      }
      setForgotDevCode(json.devCode || null);
      setForgotCooldown(60);
      setForgotStep('reset');
      setAuthError('Reset code generated! Please check below or in backend console.');
    } catch (err) {
      console.error('Forgot password error:', err);
      setAuthError('Backend connection error: server is offline.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetCode || resetCode.trim().length !== 6) {
      setAuthError('Please enter the 6-digit reset code.');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setAuthError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setAuthError('Passwords do not match.');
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
          newPassword,
        }),
      });
      const json = await response.json();
      if (!response.ok) {
        setAuthError(json.message || 'Failed to reset password.');
        setAuthLoading(false);
        return;
      }
      setForgotStep('success');
      setAuthError(null);
    } catch (err) {
      console.error('Reset password error:', err);
      setAuthError('Backend connection error: server is offline.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Image Upload handler
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.size > 5 * 1024 * 1024) {
        alert(`File ${file.name} is larger than 5MB and was skipped.`);
        continue;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setUploadedImages(prev => {
          const makePrimary = prev.length === 0;
          return [...prev, { data: base64String, isPrimary: makePrimary }];
        });
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const removeUploadedImage = (index: number) => {
    setUploadedImages(prev => {
      const updated = prev.filter((_, idx) => idx !== index);
      if (prev[index]?.isPrimary && updated.length > 0 && !updated.some(img => img.isPrimary)) {
        updated[0].isPrimary = true;
      }
      return updated;
    });
  };

  const setPrimaryImage = (index: number) => {
    setUploadedImages(prev => prev.map((img, idx) => ({
      ...img,
      isPrimary: idx === index
    })));
  };

  const getProductImage = (p: Product) => {
    if (p.images && p.images.length > 0) {
      const primaryImg = p.images.find(img => img.isPrimary) || p.images[0];
      const url = primaryImg.imageUrl;
      if (url.startsWith('http') || url.startsWith('/uploads')) {
        return url.startsWith('http') ? url : `${API_BASE_URL.replace('/api', '')}${url}`;
      }
    }
    return 'https://images.unsplash.com/photo-1464226184884-fa280b87c3a9?w=600&auto=format&fit=crop&q=80';
  };

  // Add/Edit Product Submission
  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);

    const mrpVal = parseFloat(prodPrice);
    const sellingVal = parseFloat(prodDiscount);

    if (isNaN(mrpVal) || mrpVal <= 0) {
      setModalError('Original MRP must be greater than 0');
      return;
    }
    if (isNaN(sellingVal) || sellingVal <= 0) {
      setModalError('Selling Price must be greater than 0');
      return;
    }
    if (sellingVal > mrpVal) {
      setModalError('Selling Price cannot be greater than Original MRP');
      return;
    }

    const body: any = {
      name: prodName,
      description: prodDesc,
      brand: prodBrand,
      price: mrpVal,
      discountPrice: sellingVal,
      unit: prodUnit,
      specifications: prodSpecs || undefined,
      images: uploadedImages,
    };

    try {
      let response;
      if (editingProduct) {
        response = await fetch(`${API_BASE_URL}/seller/products/${editingProduct.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(body),
        });
      } else {
        if (isOtherCategory) {
          if (!customSubcategory.trim()) {
            setModalError('Please enter a subcategory name');
            return;
          }
          body.customSubcategory = customSubcategory.trim();
          if (selectedCategory && selectedCategory.name.toLowerCase() === 'other') {
            body.categoryId = selectedCategory.id;
          }
        } else {
          if (!selectedSubId) {
            setModalError('Please select a subcategory');
            return;
          }
          body.subcategoryId = parseInt(selectedSubId);
        }
        body.stock = parseInt(prodStock);
        response = await fetch(`${API_BASE_URL}/seller/products`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(body),
        });
      }

      const json = await response.json();

      if (!response.ok) {
        setModalError(json.message || 'Operation failed');
        return;
      }

      setIsModalOpen(false);
      resetProductForm();
      fetchCatalog();
    } catch (err) {
      console.error('Product save failed:', err);
      setModalError('Network error. Failed to save product details.');
    }
  };

  const resetProductForm = () => {
    setEditingProduct(null);
    setModalError(null);
    setProdName('');
    setProdDesc('');
    setProdBrand('');
    setProdPrice('');
    setProdDiscount('');
    setProdUnit('Packet');
    setProdStock('50');
    setProdSpecs('');
    setSelectedCatId('');
    setSelectedSubId('');
    setCustomSubcategory('');
    setUploadedImages([]);
  };

  // Close modal on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsModalOpen(false);
        resetProductForm();
      }
    };
    if (isModalOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isModalOpen]);

  const handleOutsideClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      const hasData = prodName.trim() || prodBrand.trim() || prodDesc.trim() || prodPrice || prodDiscount || uploadedImages.length > 0;
      if (!hasData) {
        setIsModalOpen(false);
        resetProductForm();
      }
    }
  };

  const handleEditClick = (p: Product) => {
    setEditingProduct(p);
    setProdName(p.name);
    setProdDesc(p.description);
    setProdBrand(p.brand);
    setProdPrice(p.price.toString());
    setProdDiscount(p.discountPrice ? p.discountPrice.toString() : p.price.toString());
    setProdUnit(p.unit);
    setProdSpecs(p.specifications || '');
    if (p.images && p.images.length > 0) {
      setUploadedImages(p.images.map((img: any) => ({
        id: img.id,
        imageUrl: img.imageUrl,
        isPrimary: img.isPrimary
      })));
    } else {
      setUploadedImages([]);
    }
    setIsModalOpen(true);
  };

  const handleDeleteProduct = async (id: number) => {
    if (!confirm('Are you sure you want to delete this product?')) return;
    try {
      const response = await fetch(`${API_BASE_URL}/seller/products/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.ok) {
        fetchCatalog();
      } else {
        const json = await response.json();
        alert(json.message || 'Deletion failed.');
      }
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  // Inventory Quick Update Stock
  const handleStockUpdate = async (productId: number) => {
    const stockVal = parseInt(stockEditValue);
    if (isNaN(stockVal) || stockVal < 0) {
      alert('Stock count must be a non-negative integer.');
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/inventory/${productId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ stock: stockVal }),
      });

      if (response.ok) {
        setUpdatingStockId(null);
        setStockEditValue('');
        fetchCatalog();
      } else {
        const json = await response.json();
        alert(json.message || 'Stock update failed');
      }
    } catch (err) {
      console.error('Stock update error:', err);
    }
  };

  // Helper to find subcategories for selected category
  const selectedCategory = categories.find(c => c.id.toString() === selectedCatId.toString());
  const isOtherCategory = selectedCatId === 'other' || selectedCatId === '-1' || (selectedCategory && selectedCategory.name.toLowerCase() === 'other');
  const activeSubcategories = selectedCategory?.subcategories || [];

  // 1. Render Unauthenticated Login/Register Screen
  if (!token || !userProfile) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', justifyContent: 'center', alignItems: 'center', padding: '1rem' }}>
        <div className="glass-card" style={{ width: '100%', maxWidth: '440px', padding: '2.5rem 2rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>KisanKart</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
              {isForgotPassword 
                ? 'Seller Account Recovery' 
                : isVerifyingOtp
                ? 'Seller Email Verification'
                : (isLogin ? 'Seller Portal Sign In' : 'Register a New Seller Account')}
            </p>
          </div>

          {authError && (
            <div style={{ 
              backgroundColor: (authError.includes('successful') || authError.includes('generated')) ? 'rgba(52, 211, 153, 0.15)' : 'rgba(248, 113, 113, 0.15)',
              border: `1px solid ${(authError.includes('successful') || authError.includes('generated')) ? 'var(--text-success)' : 'var(--text-danger)'}`,
              color: (authError.includes('successful') || authError.includes('generated')) ? 'var(--text-success)' : 'var(--text-danger)',
              padding: '0.75rem 1rem', 
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.85rem',
              marginBottom: '1.25rem',
              lineHeight: 1.4
            }}>
              {authError}
            </div>
          )}

          {isForgotPassword ? (
            <div>
              {forgotStep === 'request' && (
                <form onSubmit={handleForgotPasswordRequest}>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.25rem', lineHeight: 1.4, textAlign: 'center' }}>
                    Enter your registered seller email address to receive a secure 6-digit password reset code.
                  </p>
                  <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                    <label className="form-label">Registered Seller Email</label>
                    <div style={{ position: 'relative' }}>
                      <Mail size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
                      <input 
                        type="email" 
                        className="form-control" 
                        style={{ paddingLeft: '2.5rem' }} 
                        placeholder="seller@business.com" 
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    className="btn btn-primary" 
                    style={{ width: '100%', justifyContent: 'center', height: '44px' }}
                    disabled={authLoading}
                  >
                    {authLoading ? <Loader className="animate-spin" size={18} /> : 'Send Reset Code'}
                  </button>
                </form>
              )}

              {forgotStep === 'reset' && (
                <form onSubmit={handleResetPasswordSubmit}>
                  {forgotDevCode && (
                    <div style={{
                      backgroundColor: 'rgba(52, 211, 153, 0.12)',
                      border: '1px solid rgba(52, 211, 153, 0.4)',
                      color: 'var(--text-success)',
                      padding: '0.6rem 0.8rem',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.85rem',
                      marginBottom: '1.2rem',
                      textAlign: 'center'
                    }}>
                      💡 Dev Mode Code: <strong>{forgotDevCode}</strong>
                    </div>
                  )}

                  <div className="form-group" style={{ marginBottom: '1rem' }}>
                    <label className="form-label">6-Digit Reset Code</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      placeholder="e.g. 123456" 
                      maxLength={6}
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                      required
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: '1rem' }}>
                    <label className="form-label">New Password</label>
                    <div style={{ position: 'relative' }}>
                      <Lock size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
                      <input 
                        type="password" 
                        className="form-control" 
                        style={{ paddingLeft: '2.5rem' }} 
                        placeholder="Minimum 6 characters" 
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                    <label className="form-label">Confirm New Password</label>
                    <div style={{ position: 'relative' }}>
                      <Lock size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
                      <input 
                        type="password" 
                        className="form-control" 
                        style={{ paddingLeft: '2.5rem' }} 
                        placeholder="Re-enter new password" 
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    className="btn btn-primary" 
                    style={{ width: '100%', justifyContent: 'center', height: '44px' }}
                    disabled={authLoading}
                  >
                    {authLoading ? <Loader className="animate-spin" size={18} /> : 'Reset Password'}
                  </button>

                  <div style={{ textAlign: 'center', marginTop: '1rem' }}>
                    <button
                      type="button"
                      style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.82rem', cursor: 'pointer' }}
                      onClick={handleForgotPasswordRequest}
                      disabled={forgotCooldown > 0 || authLoading}
                    >
                      {forgotCooldown > 0 ? `Resend Code in ${forgotCooldown}s` : 'Resend Code'}
                    </button>
                  </div>
                </form>
              )}

              {forgotStep === 'success' && (
                <div style={{ textAlign: 'center', padding: '1rem 0' }}>
                  <CheckCircle size={44} style={{ color: 'var(--text-success)', margin: '0 auto 0.75rem auto' }} />
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                    Password Reset Successful!
                  </h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                    You can now sign in to your seller portal account with your new password.
                  </p>
                  <button 
                    type="button" 
                    className="btn btn-primary" 
                    style={{ width: '100%', justifyContent: 'center', height: '42px' }}
                    onClick={() => {
                      setIsForgotPassword(false);
                      setIsLogin(true);
                      setPassword('');
                      setAuthError(null);
                    }}
                  >
                    Proceed to Sign In
                  </button>
                </div>
              )}

              <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
                <a 
                  href="#" 
                  style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textDecoration: 'none' }}
                  onClick={(e) => {
                    e.preventDefault();
                    setIsForgotPassword(false);
                    setAuthError(null);
                  }}
                >
                  &larr; Back to Sign In
                </a>
              </div>
            </div>
          ) : isVerifyingOtp ? (
            <div>
              <form onSubmit={handleVerifyOtpSubmit}>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.25rem', lineHeight: 1.4, textAlign: 'center' }}>
                  Please enter the 6-digit verification code sent to <strong>{otpEmail}</strong> to activate your seller account.
                </p>

                {otpDevCode && (
                  <div style={{
                    backgroundColor: 'rgba(52, 211, 153, 0.12)',
                    border: '1px solid rgba(52, 211, 153, 0.4)',
                    color: 'var(--text-success)',
                    padding: '0.6rem 0.8rem',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.85rem',
                    marginBottom: '1.2rem',
                    textAlign: 'center'
                  }}>
                    💡 Dev Mode OTP: <strong>{otpDevCode}</strong>
                  </div>
                )}

                <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                  <label className="form-label">6-Digit Verification Code</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="e.g. 123456" 
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                    required
                    autoFocus
                  />
                </div>

                <button 
                  type="submit" 
                  className="btn btn-primary" 
                  style={{ width: '100%', justifyContent: 'center', height: '44px' }}
                  disabled={authLoading}
                >
                  {authLoading ? <Loader className="animate-spin" size={18} /> : 'Verify OTP'}
                </button>

                <div style={{ textAlign: 'center', marginTop: '1rem' }}>
                  <button
                    type="button"
                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.82rem', cursor: 'pointer' }}
                    onClick={handleResendOtp}
                    disabled={otpCooldown > 0 || authLoading}
                  >
                    {otpCooldown > 0 ? `Resend OTP in ${otpCooldown}s` : 'Resend OTP'}
                  </button>
                </div>
              </form>

              <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
                <a 
                  href="#" 
                  style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textDecoration: 'none' }}
                  onClick={(e) => {
                    e.preventDefault();
                    setIsVerifyingOtp(false);
                    setAuthError(null);
                  }}
                >
                  &larr; Back to Registration
                </a>
              </div>
            </div>
          ) : (
            <>
              <form onSubmit={handleAuthSubmit}>
                {!isLogin && (
                  <>
                    <div className="form-group">
                      <label className="form-label">Business Name</label>
                      <div style={{ position: 'relative' }}>
                        <Store size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
                        <input 
                          type="text" 
                          className="form-control" 
                          style={{ paddingLeft: '2.5rem' }} 
                          placeholder="e.g. GreenEarth Organics" 
                          value={businessName}
                          onChange={(e) => setBusinessName(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Phone Number</label>
                      <div style={{ position: 'relative' }}>
                        <Phone size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
                        <input 
                          type="tel" 
                          className="form-control" 
                          style={{ paddingLeft: '2.5rem' }} 
                          placeholder="e.g. 9876543210" 
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Business Address</label>
                      <div style={{ position: 'relative' }}>
                        <MapPin size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
                        <input 
                          type="text" 
                          className="form-control" 
                          style={{ paddingLeft: '2.5rem' }} 
                          placeholder="e.g. 45, Market Yard, Pune" 
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          required
                        />
                      </div>
                    </div>
                  </>
                )}

                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <div style={{ position: 'relative' }}>
                    <Mail size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
                    <input 
                      type="email" 
                      className="form-control" 
                      style={{ paddingLeft: '2.5rem' }} 
                      placeholder="name@business.com" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: isLogin ? '1rem' : '1.75rem' }}>
                  <label className="form-label">Password</label>
                  <div style={{ position: 'relative' }}>
                    <Lock size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
                    <input 
                      type="password" 
                      className="form-control" 
                      style={{ paddingLeft: '2.5rem' }} 
                      placeholder="••••••••" 
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                  {isLogin && (
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.4rem' }}>
                      <a 
                        href="#" 
                        style={{ fontSize: '0.8rem', color: 'var(--brand-primary, #10b981)', textDecoration: 'none', fontWeight: 500 }}
                        onClick={(e) => {
                          e.preventDefault();
                          setIsForgotPassword(true);
                          setForgotEmail(email || '');
                          setForgotStep('request');
                          setResetCode('');
                          setNewPassword('');
                          setConfirmNewPassword('');
                          setForgotDevCode(null);
                          setAuthError(null);
                        }}
                      >
                        Forgot Password?
                      </a>
                    </div>
                  )}
                </div>

                <button 
                  type="submit" 
                  className="btn btn-primary" 
                  style={{ width: '100%', justifyContent: 'center', height: '44px' }}
                  disabled={authLoading}
                >
                  {authLoading ? (
                    <Loader className="animate-spin" size={18} />
                  ) : (
                    isLogin ? 'Sign In' : 'Create Seller Account'
                  )}
                </button>
              </form>

              <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  {isLogin ? "Don't have a seller account? " : "Already have a seller account? "}
                </span>
                <a 
                  href="#" 
                  style={{ fontSize: '0.85rem', fontWeight: 500 }}
                  onClick={(e) => {
                    e.preventDefault();
                    setIsLogin(!isLogin);
                    setIsVerifyingOtp(false);
                    setAuthError(null);
                  }}
                >
                  {isLogin ? 'Register Here' : 'Sign In Here'}
                </a>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // 2. Render Onboarding Status screen if PENDING or REJECTED
  const verificationStatus = userProfile.sellerProfile?.verificationStatus;

  if (userProfile.role !== 'SELLER' || verificationStatus !== 'APPROVED') {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', justifyContent: 'center', alignItems: 'center', backgroundColor: '#f3f4f6', padding: '1.5rem' }}>
        <div className="glass-card" style={{ width: '100%', maxWidth: '600px', padding: '3rem 2rem', textAlign: 'center' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary-dark)', marginBottom: '1.5rem' }}>KisanKart Seller Center</h1>
          
          {verificationStatus === 'PENDING' ? (
            <div style={{ padding: '2rem', borderRadius: '8px', backgroundColor: '#fffbeb', border: '1px solid #fef3c7', display: 'inline-block', width: '100%', boxSizing: 'border-box' }}>
              <h2 style={{ color: '#d97706', fontSize: '1.5rem', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                ⏳ Application Status: PENDING
              </h2>
              <p style={{ color: '#78350f', fontSize: '1rem', lineHeight: 1.6 }}>
                Your seller application has been submitted successfully and is currently waiting for administrator approval.
              </p>
              <p style={{ color: '#b45309', fontSize: '0.9rem', marginTop: '1rem', fontWeight: 500 }}>
                Please check back later or contact support if you have any questions.
              </p>
            </div>
          ) : verificationStatus === 'REJECTED' ? (
            <div style={{ padding: '2rem', borderRadius: '8px', backgroundColor: '#fef2f2', border: '1px solid #fee2e2', display: 'inline-block', width: '100%', boxSizing: 'border-box' }}>
              <h2 style={{ color: '#dc2626', fontSize: '1.5rem', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                ❌ Application Status: REJECTED
              </h2>
              <p style={{ color: '#991b1b', fontSize: '1rem', lineHeight: 1.6, marginBottom: '1rem' }}>
                Unfortunately, your application to become a seller has been rejected.
              </p>
              <div style={{ backgroundColor: '#fff', borderLeft: '4px solid #dc2626', padding: '1rem', borderRadius: '4px', textAlign: 'left', marginBottom: '1.5rem' }}>
                <span style={{ fontWeight: 'bold', display: 'block', marginBottom: '0.25rem', color: '#111827' }}>Reason for rejection:</span>
                <span style={{ color: '#4b5563' }}>{userProfile.sellerProfile?.rejectionReason || 'Details do not match platform guidelines.'}</span>
              </div>
              <p style={{ color: '#4b5563', fontSize: '0.9rem', marginBottom: '1rem' }}>
                Please update your profile details and re-apply through the KisanKart Farmer app profile page.
              </p>
            </div>
          ) : (
            <div style={{ padding: '2rem', borderRadius: '8px', backgroundColor: '#f3f4f6', border: '1px solid #e5e7eb', display: 'inline-block', width: '100%', boxSizing: 'border-box' }}>
              <h2 style={{ color: '#374151', fontSize: '1.5rem', marginBottom: '0.75rem' }}>
                🚫 Access Denied
              </h2>
              <p style={{ color: '#6b7280', fontSize: '1rem' }}>
                You have not registered as a seller yet. Please register using the KisanKart Farmer mobile/web application.
              </p>
            </div>
          )}

          <div style={{ marginTop: '2rem' }}>
            <button className="btn btn-secondary" style={{ display: 'inline-flex', margin: '0 auto' }} onClick={handleLogout}>
              <LogOut size={16} style={{ marginRight: '0.5rem' }} /> Log Out Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. Render Authenticated Dashboard Screen
  return (
    <div className="portal-layout">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          KisanKart <span style={{ fontSize: '0.9rem', color: 'var(--primary-accent)' }}>Seller</span>
        </div>
        <ul className="sidebar-menu">
          <li className={`sidebar-item ${activeTab === 'dashboard' ? 'active' : ''}`}>
            <a href="#dashboard" onClick={() => setActiveTab('dashboard')}>
              <LayoutDashboard size={20} /> Dashboard
            </a>
          </li>
          <li className={`sidebar-item ${activeTab === 'analytics' ? 'active' : ''}`}>
            <a href="#analytics" onClick={() => setActiveTab('analytics')}>
              <BarChart2 size={20} /> Analytics
            </a>
          </li>
          <li className={`sidebar-item ${activeTab === 'products' ? 'active' : ''}`}>
            <a href="#products" onClick={() => { setActiveTab('products'); resetProductForm(); }}>
              <Package size={20} /> Products
            </a>
          </li>
          <li className={`sidebar-item ${activeTab === 'orders' ? 'active' : ''}`}>
            <a href="#orders" onClick={() => setActiveTab('orders')}>
              <ShoppingBag size={20} /> Orders
            </a>
          </li>
          <li className={`sidebar-item ${activeTab === 'inventory' ? 'active' : ''}`}>
            <a href="#inventory" onClick={() => setActiveTab('inventory')}>
              <ShoppingBag size={20} /> Inventory
            </a>
          </li>
          <li className={`sidebar-item ${activeTab === 'store' ? 'active' : ''}`}>
            <a href="#store" onClick={() => setActiveTab('store')}>
              <Store size={20} /> Store
            </a>
          </li>
          <li className="sidebar-item" style={{ position: 'relative' }}>
            <a 
              href="#settings" 
              onClick={(e) => { e.preventDefault(); setShowSellerSettingsDropdown(!showSellerSettingsDropdown); }} 
              style={{ justifyContent: 'space-between' }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}><Settings size={20} /> Settings</span>
              <span style={{ fontWeight: 'bold' }}>⋮</span>
            </a>
            
            {showSellerSettingsDropdown && (
              <div 
                className="action-dropdown"
                style={{
                  position: 'absolute',
                  left: '10px',
                  bottom: '100%',
                  backgroundColor: '#1f2937',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '4px',
                  boxShadow: '0 -4px 12px rgba(0,0,0,0.5)',
                  zIndex: 100,
                  minWidth: '180px',
                  display: 'flex',
                  flexDirection: 'column',
                  padding: '4px 0'
                }}
              >
                <button 
                  style={{
                    padding: '8px 12px',
                    background: 'none',
                    border: 'none',
                    color: '#f3f4f6',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: '0.85rem'
                  }}
                  onClick={() => {
                    setShowSellerSettingsDropdown(false);
                    alert(`Shop Details:\n\nBusiness: ${userProfile?.sellerProfile?.businessName}\nEmail: ${userProfile?.email}\nPhone: ${userProfile?.sellerProfile?.phoneNumber}\nAddress: ${userProfile?.sellerProfile?.address}`);
                  }}
                >
                  📄 Shop Info Summary
                </button>
                <button 
                  style={{
                    padding: '8px 12px',
                    background: 'none',
                    border: 'none',
                    color: '#f87171',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    borderTop: '1px solid rgba(255, 255, 255, 0.05)'
                  }}
                  onClick={async () => {
                    setShowSellerSettingsDropdown(false);
                    if (!confirm('Are you sure you want to deactivate your seller account?\n\nYou will be logged out and cannot sell anymore.')) return;
                    if (!confirm('CONFIRM DEACTIVATION:\n\nProceed to disable active seller access?')) return;
                    
                    try {
                      const res = await fetch(`${API_BASE_URL}/auth/deactivate`, {
                        method: 'POST',
                        headers: { 'Authorization': `Bearer ${token}` }
                      });
                      if (res.ok) {
                        alert('Seller account deactivated successfully.');
                        handleLogout();
                      } else {
                        alert('Deactivation failed.');
                      }
                    } catch (err) {
                      console.error(err);
                      alert('Network error.');
                    }
                  }}
                >
                  ⚠️ Deactivate Shop
                </button>
                <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', margin: '4px 0', padding: '6px 12px 2px 12px', fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Account
                </div>
                <button 
                  style={{
                    padding: '8px 12px',
                    background: 'none',
                    border: 'none',
                    color: '#f87171',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                  onClick={() => {
                    setShowSellerSettingsDropdown(false);
                    handleLogout();
                  }}
                >
                  <LogOut size={14} /> Logout
                </button>
              </div>
            )}
          </li>
        </ul>
      </aside>

      {/* Main Panel */}
      <main className="main-content">
        <header className="header">
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700 }}>
              {userProfile.sellerProfile?.businessName || 'Not provided'}
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Welcome, {userProfile.email} | Address: {userProfile.sellerProfile?.address || 'Not provided'}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span className="badge badge-success" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <CheckCircle size={12} /> Approved Seller
            </span>
          </div>
        </header>

        {catalogError && (
          <div style={{ backgroundColor: 'rgba(248, 113, 113, 0.15)', border: '1px solid var(--text-danger)', color: 'var(--text-danger)', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem' }}>
            {catalogError}
          </div>
        )}

        {/* Analytics Tab */}
        {activeTab === 'analytics' && (
          <div>
            <SalesAnalyticsDashboard
              token={token}
              userProfile={userProfile}
              apiBaseUrl={API_BASE_URL}
              onAddProductClick={() => { setActiveTab('products'); resetProductForm(); setIsModalOpen(true); }}
            />
          </div>
        )}

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Business Analytics & Overview</h2>
              <button className="btn btn-primary" onClick={() => { setActiveTab('products'); resetProductForm(); setIsModalOpen(true); }}>
                <Plus size={18} /> Add Product
              </button>
            </div>
            {/* Quick Stats Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
              <div className="glass-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                  <span>My Products</span>
                  <Package size={20} style={{ color: 'var(--primary-accent)' }} />
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 700, margin: '0.5rem 0' }}>
                  {dashboardStats.totalProducts}
                </div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-success)' }}>
                  Active Catalog Items: {dashboardStats.activeProducts}
                </span>
              </div>

              <div className="glass-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                  <span>Inventory Stock</span>
                  <ShoppingBag size={20} style={{ color: 'var(--text-warning)' }} />
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 700, margin: '0.5rem 0' }}>
                  {dashboardStats.totalInventory} units
                </div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-danger)' }}>
                  Low Stock alerts: {dashboardStats.lowStockProducts}
                </span>
              </div>

              <div className="glass-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                  <span>Customer Orders</span>
                  <ShoppingBag size={20} style={{ color: 'var(--primary-accent)' }} />
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 700, margin: '0.5rem 0' }}>
                  {dashboardStats.totalOrders}
                </div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-warning)' }}>
                  Pending Orders: {dashboardStats.pendingOrders}
                </span>
              </div>
            </div>

            {/* Complete Product Sales Analytics Dashboard */}
            <SalesAnalyticsDashboard
              token={token}
              userProfile={userProfile}
              apiBaseUrl={API_BASE_URL}
              onAddProductClick={() => { setActiveTab('products'); resetProductForm(); setIsModalOpen(true); }}
            />

            {/* Quick overview of inventory */}
            <div className="glass-card" style={{ marginTop: '2rem' }}>
              <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Catalog Inventory Overview</h2>
              {loadingCatalog ? (
                <div style={{ textAlign: 'center', padding: '2rem' }}><Loader className="animate-spin" size={24} style={{ margin: '0 auto', color: 'var(--primary-accent)' }} /></div>
              ) : (
                <div className="table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>Product Name</th>
                        <th>Brand</th>
                        <th>Price</th>
                        <th>Current Stock</th>
                        <th>Availability</th>
                      </tr>
                    </thead>
                    <tbody>
                      {inventory.map((item) => (
                        <tr key={item.id}>
                          <td style={{ fontWeight: 500 }}>{item.product?.name}</td>
                          <td>{item.product?.brand}</td>
                          <td>₹{item.product?.price} / {item.product?.unit}</td>
                          <td>{item.stock} units</td>
                          <td>
                            <span className={`badge ${item.stock > 0 ? 'badge-success' : 'badge-danger'}`}>
                              {item.stock > 0 ? 'In Stock' : 'Out of Stock'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Products Management Tab */}
        {activeTab === 'products' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: '1.25rem' }}>Managed Products</h2>
              <button className="btn btn-primary" onClick={() => { resetProductForm(); setIsModalOpen(true); }}>
                <Plus size={18} /> Add Product
              </button>
            </div>

            {/* Modal removed to root portal level */}

            {/* Products Table */}
            <div className="glass-card">
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Image</th>
                      <th>Product Name</th>
                      <th>Brand</th>
                      <th>Category Path</th>
                      <th>Original MRP</th>
                      <th>Selling Price</th>
                      <th>Discount</th>
                      <th>Stock</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map(p => {
                      const mrp = p.price;
                      const sellPrice = p.discountPrice || p.price;
                      const discAmount = mrp - sellPrice;
                      const discPercent = mrp > 0 ? Math.round((discAmount / mrp) * 100) : 0;
                      return (
                        <tr key={p.id}>
                          <td>
                            <img 
                              src={getProductImage(p)} 
                              alt={p.name} 
                              style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px', border: '1px solid var(--border-color)' }}
                            />
                          </td>
                          <td style={{ fontWeight: 500 }}>{p.name}</td>
                          <td>{p.brand}</td>
                          <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                            {p.subcategory?.category?.name} &rarr; {p.subcategory?.name}
                          </td>
                          <td>₹{mrp.toFixed(2)}</td>
                          <td>₹{sellPrice.toFixed(2)}</td>
                          <td style={{ color: 'var(--text-success)', fontWeight: 500 }}>
                            {discPercent > 0 ? `${discPercent}% OFF` : '0%'}
                          </td>
                          <td>{p.inventory?.stock ?? 0} {p.unit}</td>
                          <td>
                            <span className={`badge ${p.status === 'ACTIVE' ? 'badge-success' : 'badge-warning'}`}>
                              {p.status}
                            </span>
                          </td>
                          <td style={{ position: 'relative' }}>
                            <div className="product-menu-container" style={{ position: 'relative', display: 'inline-block' }}>
                              <button 
                                className="btn btn-secondary" 
                                style={{ padding: '0.4rem 0.6rem', fontSize: '0.9rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveProductMenuId(activeProductMenuId === p.id ? null : p.id);
                                }}
                                title="Actions"
                              >
                                <MoreVertical size={16} />
                              </button>

                              {activeProductMenuId === p.id && (
                                <div 
                                  className="action-dropdown"
                                  style={{
                                    position: 'absolute',
                                    right: 0,
                                    top: '100%',
                                    marginTop: '4px',
                                    backgroundColor: '#1f2937',
                                    border: '1px solid rgba(255, 255, 255, 0.1)',
                                    borderRadius: '6px',
                                    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.55)',
                                    zIndex: 50,
                                    minWidth: '160px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    padding: '4px 0',
                                  }}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button 
                                    style={{
                                      padding: '8px 14px',
                                      background: 'none',
                                      border: 'none',
                                      color: '#f3f4f6',
                                      textAlign: 'left',
                                      cursor: 'pointer',
                                      fontSize: '0.85rem',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '0.5rem'
                                    }}
                                    onClick={() => {
                                      setActiveProductMenuId(null);
                                      handleEditClick(p);
                                    }}
                                  >
                                    <Edit size={14} style={{ color: 'var(--primary-accent)' }} /> Edit
                                  </button>

                                  <button 
                                    style={{
                                      padding: '8px 14px',
                                      background: 'none',
                                      border: 'none',
                                      color: '#f3f4f6',
                                      textAlign: 'left',
                                      cursor: 'pointer',
                                      fontSize: '0.85rem',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '0.5rem'
                                    }}
                                    onClick={() => {
                                      setActiveProductMenuId(null);
                                      handleOpenStockDetails(p);
                                    }}
                                  >
                                    <Boxes size={14} style={{ color: 'var(--text-warning)' }} /> Stock Details
                                  </button>

                                  <button 
                                    style={{
                                      padding: '8px 14px',
                                      background: 'none',
                                      border: 'none',
                                      color: '#f87171',
                                      textAlign: 'left',
                                      cursor: 'pointer',
                                      fontSize: '0.85rem',
                                      borderTop: '1px solid rgba(255, 255, 255, 0.06)',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '0.5rem'
                                    }}
                                    onClick={() => {
                                      setActiveProductMenuId(null);
                                      handleDeleteProduct(p.id);
                                    }}
                                  >
                                    <Trash2 size={14} /> Delete
                                  </button>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Inventory Management Tab */}
        {activeTab === 'inventory' && (
          <div>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Manage Stock Quantity</h2>
            <div className="glass-card">
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Product Name</th>
                      <th>Brand</th>
                      <th>Unit</th>
                      <th>Stock Quantity</th>
                      <th>Quick Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inventory.map(item => (
                      <tr key={item.id}>
                        <td style={{ fontWeight: 500 }}>{item.product?.name}</td>
                        <td>{item.product?.brand}</td>
                        <td>{item.product?.unit}</td>
                        <td>
                          {updatingStockId === item.productId ? (
                            <input 
                              type="number" 
                              className="form-control" 
                              style={{ width: '100px', display: 'inline' }} 
                              value={stockEditValue} 
                              onChange={(e) => setStockEditValue(e.target.value)} 
                            />
                          ) : (
                            <span style={{ fontWeight: 'bold', color: item.stock <= 5 ? 'var(--text-danger)' : 'inherit' }}>
                              {item.stock} units
                            </span>
                          )}
                        </td>
                        <td>
                          {updatingStockId === item.productId ? (
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                              <button className="btn btn-primary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={() => handleStockUpdate(item.productId)}>
                                Save
                              </button>
                              <button className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={() => setUpdatingStockId(null)}>
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', display: 'flex', gap: '0.25rem' }} onClick={() => { setUpdatingStockId(item.productId); setStockEditValue(item.stock.toString()); }}>
                              <RefreshCw size={12} /> Adjust Stock
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <div>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Customer Orders</h2>
            <div className="glass-card">
              <div className="table-container">
                <table style={{ minWidth: '980px' }}>
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Date</th>
                      <th>Customer Details</th>
                      <th>Product Name</th>
                      <th>Ordered Items</th>
                      <th>Total Amount</th>
                      <th>Payment Method</th>
                      <th>Payment Status</th>
                      <th>Current Status</th>
                      <th>Update Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map(order => {
                      const paymentMethod = order.paymentMethod || (order.payments?.some((p: any) => p.razorpayOrderId?.startsWith('cod_')) ? 'Cash on Delivery' : 'Razorpay (UPI)');
                      const paymentStatus = order.paymentStatus || order.payments?.[0]?.status || (paymentMethod === 'Cash on Delivery' ? 'PENDING' : 'PAID');
                      const isPaid = paymentStatus === 'PAID';
                      const isCod = paymentMethod.toLowerCase().includes('cash');

                      return (
                        <tr key={order.id}>
                          <td style={{ fontWeight: 500, whiteSpace: 'nowrap' }}>Order #{order.id}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>{new Date(order.createdAt).toLocaleDateString()}</td>
                          <td>
                            <div><strong>Name:</strong> {order.user?.farmerProfile?.name || 'N/A'}</div>
                            <div><strong>Phone:</strong> {order.user?.farmerProfile?.phoneNumber || 'N/A'}</div>
                            <div>
                              <strong>Address:</strong> {order.user?.addresses?.[0] 
                                ? `${order.user.addresses[0].street}, ${order.user.addresses[0].city}` 
                                : 'Default Profile Address'}
                            </div>
                          </td>
                          <td>
                            {order.items.map((item: any) => (
                              <div key={item.id} style={{ fontSize: '0.85rem' }}>
                                {item.product?.name || item.product.name}
                              </div>
                            ))}
                          </td>
                          <td>
                            {order.items.map((item: any) => (
                              <div key={item.id} style={{ fontSize: '0.85rem' }}>
                                - {item.product.name} (x{item.quantity})
                              </div>
                            ))}
                          </td>
                          <td style={{ fontWeight: 'bold', color: 'var(--primary-accent)', whiteSpace: 'nowrap' }}>
                            ₹{order.items.reduce((sum: number, item: any) => sum + (item.priceAtPurchase * item.quantity), 0)}
                          </td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 500 }}>
                              <span style={{ fontSize: '1rem' }}>{isCod ? '💵' : '💳'}</span>
                              <span>{paymentMethod}</span>
                            </span>
                          </td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <span className={`badge ${isPaid ? 'badge-success' : paymentStatus === 'PENDING' ? 'badge-warning' : 'badge-danger'}`}>
                              {paymentStatus}
                            </span>
                          </td>
                          <td>
                            <span className="badge badge-success">{order.status}</span>
                          </td>
                          <td>
                            <select 
                              className="form-control" 
                              style={{ padding: '0.25rem 0.5rem', width: '130px', fontSize: '0.85rem' }}
                              value={order.status}
                              onChange={(e) => handleUpdateStatus(order.id, e.target.value)}
                            >
                              <option value="PENDING">PENDING</option>
                              <option value="CONFIRMED">CONFIRMED</option>
                              <option value="PROCESSING">PROCESSING</option>
                              <option value="SHIPPED">SHIPPED</option>
                              <option value="DELIVERED">DELIVERED</option>
                              <option value="CANCELLED">CANCELLED</option>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                    {orders.length === 0 && (
                      <tr>
                        <td colSpan={10} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
                          No customer orders recorded for your products.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Store Profile Tab */}
        {activeTab === 'store' && (
          <div>
            {/* Header: Store Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>My Store</h2>
                  {(() => {
                    const status = storeData?.verificationStatus || userProfile.sellerProfile?.verificationStatus;
                    if (status === 'APPROVED') {
                      return (
                        <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}>
                          <CheckCircle size={13} /> Approved Seller
                        </span>
                      );
                    } else if (status === 'REJECTED') {
                      return (
                        <span className="badge badge-danger" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}>
                          ✕ Rejected
                        </span>
                      );
                    }
                    return (
                      <span className="badge badge-warning" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}>
                        ⏳ Pending Verification
                      </span>
                    );
                  })()}
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', margin: 0 }}>
                  {storeData?.businessName || userProfile.sellerProfile?.businessName || 'Business Profile'}
                </p>
              </div>

              <button 
                className="btn btn-primary" 
                onClick={handleOpenEditStore}
                disabled={loadingStore}
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <Edit size={16} /> Edit Store
              </button>
            </div>

            {/* Success Banner */}
            {storeSuccessMessage && (
              <div style={{ backgroundColor: 'rgba(52, 211, 153, 0.15)', border: '1px solid var(--text-success)', color: 'var(--text-success)', padding: '0.75rem 1rem', borderRadius: '8px', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CheckCircle size={18} /> {storeSuccessMessage}
              </div>
            )}

            {/* Loading / Error States */}
            {loadingStore && !storeData ? (
              <div style={{ textAlign: 'center', padding: '3rem' }}>
                <Loader className="animate-spin" size={32} style={{ margin: '0 auto', color: 'var(--primary-accent)' }} />
                <p style={{ color: 'var(--text-secondary)', marginTop: '0.75rem' }}>Loading store information...</p>
              </div>
            ) : storeError ? (
              <div style={{ backgroundColor: 'rgba(248, 113, 113, 0.15)', border: '1px solid var(--text-danger)', color: 'var(--text-danger)', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem' }}>
                {storeError}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {/* 1. Store Overview Card */}
                <div className="glass-card">
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Store size={18} style={{ color: 'var(--primary-accent)' }} /> Store Overview
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                    <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.03)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '1rem' }}>
                      <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                        Verification Status
                      </div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 600, color: storeData?.verificationStatus === 'APPROVED' ? 'var(--text-success)' : storeData?.verificationStatus === 'REJECTED' ? 'var(--text-danger)' : 'var(--text-warning)' }}>
                        {storeData?.verificationStatus || 'PENDING'}
                      </div>
                    </div>

                    <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.03)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '1rem' }}>
                      <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                        Member Since
                      </div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {storeData?.createdAt ? new Date(storeData.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A'}
                      </div>
                    </div>

                    <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.03)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '1rem' }}>
                      <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                        Contact Phone
                      </div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {storeData?.phoneNumber ? `+91 ${storeData.phoneNumber}` : 'N/A'}
                      </div>
                    </div>

                    <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.03)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '1rem' }}>
                      <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                        Business Type
                      </div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--primary-accent)' }}>
                        {storeData?.businessType || 'Individual'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. Business Information Card */}
                <div className="glass-card">
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1rem' }}>
                    Business Information
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.2rem' }}>Business Name</span>
                      <span style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>{storeData?.businessName || '—'}</span>
                    </div>

                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.2rem' }}>Owner / Full Name</span>
                      <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                        {storeData?.email ? `Authorized Account Holder (${storeData.email})` : 'Authorized Seller'}
                      </span>
                    </div>

                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.2rem' }}>Registered Email</span>
                      <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)' }}>{storeData?.email || '—'}</span>
                    </div>

                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.2rem' }}>Phone Number</span>
                      <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)' }}>{storeData?.phoneNumber || '—'}</span>
                    </div>

                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.2rem' }}>Business Type</span>
                      <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)' }}>{storeData?.businessType || 'Individual'}</span>
                    </div>

                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.2rem' }}>GSTIN</span>
                      <span style={{ fontSize: '1rem', fontWeight: 500, color: storeData?.gstin ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                        {storeData?.gstin || 'Not provided'}
                      </span>
                    </div>

                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.2rem' }}>Seller Verification Status</span>
                      <span style={{ fontSize: '0.95rem', fontWeight: 600, color: storeData?.verificationStatus === 'APPROVED' ? 'var(--text-success)' : storeData?.verificationStatus === 'REJECTED' ? 'var(--text-danger)' : 'var(--text-warning)' }}>
                        {storeData?.verificationStatus || 'PENDING'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 3. Store Address Card */}
                <div className="glass-card">
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <MapPin size={18} style={{ color: 'var(--primary-accent)' }} /> Store Address
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.2rem' }}>Address Line</span>
                      <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)' }}>{storeData?.address || '—'}</span>
                    </div>

                    {storeData?.street && (
                      <div>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.2rem' }}>Street / Landmark</span>
                        <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)' }}>{storeData.street}</span>
                      </div>
                    )}

                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.2rem' }}>City</span>
                      <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)' }}>{storeData?.city || 'Not provided'}</span>
                    </div>

                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.2rem' }}>District</span>
                      <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)' }}>{storeData?.district || 'Not provided'}</span>
                    </div>

                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.2rem' }}>State</span>
                      <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)' }}>{storeData?.state || 'Not provided'}</span>
                    </div>

                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.2rem' }}>PIN / Postal Code</span>
                      <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)' }}>{storeData?.postalCode || 'Not provided'}</span>
                    </div>
                  </div>
                </div>

                {/* 4. Business Description Card */}
                <div className="glass-card">
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.75rem' }}>
                    Business Description
                  </h3>
                  <p style={{ color: storeData?.description ? 'var(--text-primary)' : 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.6', margin: 0, whiteSpace: 'pre-wrap' }}>
                    {storeData?.description || 'No business description provided yet. Click "Edit Store" to add details about your shop, products, and farming supplies.'}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Centered Add/Edit Product Overlay Modal */}
      {isModalOpen && (
        <div 
          onClick={handleOutsideClick}
          style={{ 
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
            backgroundColor: 'rgba(0,0,0,0.65)', display: 'flex', 
            justifyContent: 'center', alignItems: 'center', zIndex: 1100,
            padding: '1rem', backdropFilter: 'blur(3px)'
          }}
        >
          <div className="glass-card" style={{ width: '100%', maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto', padding: '2rem', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                {editingProduct ? 'Edit Product Parameters' : 'Add New Agriculture Product'}
              </h3>
              <button 
                type="button" 
                style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '1.5rem', cursor: 'pointer', outline: 'none' }}
                onClick={() => { setIsModalOpen(false); resetProductForm(); }}
              >
                &times;
              </button>
            </div>

            {modalError && (
              <div style={{ 
                padding: '0.75rem 1rem', 
                backgroundColor: 'rgba(239, 68, 68, 0.08)', 
                border: '1px solid rgba(239, 68, 68, 0.25)', 
                color: '#ef4444', 
                borderRadius: '6px', 
                marginBottom: '1.25rem', 
                fontSize: '0.85rem',
                fontWeight: 500
              }}>
                ⚠️ {modalError}
              </div>
            )}

            <form onSubmit={handleProductSubmit}>
              {!editingProduct && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Category *</label>
                    <select 
                      className="form-control" 
                      value={selectedCatId} 
                      onChange={(e) => { 
                        setSelectedCatId(e.target.value); 
                        setSelectedSubId(''); 
                        setCustomSubcategory(''); 
                      }} 
                      required
                    >
                      <option value="">Select Category</option>
                      {categories.filter(c => c.name.toLowerCase() !== 'other').map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                      {categories.find(c => c.name.toLowerCase() === 'other') ? (
                        <option value={categories.find(c => c.name.toLowerCase() === 'other')!.id}>Other</option>
                      ) : (
                        <option value="other">Other</option>
                      )}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Subcategory *</label>
                    {isOtherCategory ? (
                      <input 
                        type="text" 
                        className="form-control" 
                        value={customSubcategory} 
                        onChange={(e) => setCustomSubcategory(e.target.value)} 
                        placeholder="Enter subcategory name" 
                        required 
                      />
                    ) : (
                      <select 
                        className="form-control" 
                        value={selectedSubId} 
                        onChange={(e) => setSelectedSubId(e.target.value)} 
                        required 
                        disabled={!selectedCatId}
                      >
                        <option value="">Select Subcategory</option>
                        {activeSubcategories.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                    )}
                  </div>
                </div>
              )}

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Product Name *</label>
                <input type="text" className="form-control" value={prodName} onChange={e => setProdName(e.target.value)} placeholder="e.g. Hybrid Cabbage Seeds" required />
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Description *</label>
                <textarea className="form-control" style={{ minHeight: '80px' }} value={prodDesc} onChange={e => setProdDesc(e.target.value)} placeholder="Product crop specifications..." required />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Brand / Manufacturer *</label>
                  <input type="text" className="form-control" value={prodBrand} onChange={e => setProdBrand(e.target.value)} placeholder="e.g. Mahyco" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Unit *</label>
                  <select className="form-control" value={prodUnit} onChange={e => setProdUnit(e.target.value)} required>
                    <option value="Packet">Packet</option>
                    <option value="Bag">Bag</option>
                    <option value="Bottle">Bottle</option>
                    <option value="Kg">Kg</option>
                    <option value="Quintal">Quintal</option>
                    <option value="Piece">Piece</option>
                    <option value="Kit">Kit</option>
                    <option value="Roll">Roll</option>
                    <option value="Litre">Litre</option>
                    <option value="Unit">Unit</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: editingProduct ? '1fr 1fr' : '1fr 1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Original MRP (₹) *</label>
                  <input type="number" step="0.01" className="form-control" value={prodPrice} onChange={e => setProdPrice(e.target.value)} placeholder="MRP" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Selling Price (₹) *</label>
                  <input type="number" step="0.01" className="form-control" value={prodDiscount} onChange={e => setProdDiscount(e.target.value)} placeholder="Price" required />
                </div>
                {!editingProduct && (
                  <div className="form-group">
                    <label className="form-label">Stock Quantity *</label>
                    <input type="number" className="form-control" value={prodStock} onChange={e => setProdStock(e.target.value)} placeholder="Initial stock" required />
                  </div>
                )}
              </div>

              {/* Dynamic Discount Display */}
              {(() => {
                const mrp = parseFloat(prodPrice);
                const sellPrice = parseFloat(prodDiscount);
                if (!isNaN(mrp) && !isNaN(sellPrice) && mrp > 0 && sellPrice > 0) {
                  const amt = mrp - sellPrice;
                  const pct = Math.round((amt / mrp) * 100);
                  if (sellPrice <= mrp) {
                    return (
                      <div style={{ 
                        fontSize: '0.85rem', 
                        color: 'var(--primary-accent)', 
                        fontWeight: 600, 
                        marginBottom: '1rem',
                        backgroundColor: 'rgba(45, 106, 79, 0.08)',
                        padding: '0.5rem 0.75rem',
                        borderRadius: '4px',
                        display: 'inline-block'
                      }}>
                        🏷️ ₹{amt.toFixed(2)} OFF ({pct}% OFF)
                      </div>
                    );
                  }
                }
                return null;
              })()}

              {/* Image Upload Area */}
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Product Images {editingProduct ? '' : '*'}</label>
                <input 
                  type="file" 
                  accept=".jpg,.jpeg,.png,.webp" 
                  className="form-control" 
                  multiple
                  onChange={handleImageChange} 
                  required={!editingProduct && uploadedImages.length === 0}
                />
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                  Select one or more images from your computer (JPG, JPEG, PNG, WEBP). Max size 5MB. First image selected becomes primary by default.
                </p>

                {uploadedImages.length > 0 && (
                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
                    {uploadedImages.map((img, index) => {
                      const srcUrl = img.data || (img.imageUrl?.startsWith('http') ? img.imageUrl : `${API_BASE_URL.replace('/api', '')}${img.imageUrl}`);
                      return (
                        <div key={index} style={{ position: 'relative', border: img.isPrimary ? '2px solid #52b788' : '1px solid var(--border-color)', borderRadius: '6px', padding: '4px', backgroundColor: img.isPrimary ? 'rgba(82, 183, 136, 0.15)' : 'transparent', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                          <img 
                            src={srcUrl} 
                            alt={`Preview ${index}`} 
                            style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '4px' }}
                          />
                          <div style={{ display: 'flex', gap: '4px', marginTop: '6px', width: '100%', justifyContent: 'space-between' }}>
                            <button
                              type="button"
                              onClick={() => setPrimaryImage(index)}
                              style={{
                                fontSize: '9px',
                                padding: '2px 4px',
                                cursor: 'pointer',
                                border: 'none',
                                borderRadius: '3px',
                                backgroundColor: img.isPrimary ? '#52b788' : '#374151',
                                color: '#fff'
                              }}
                            >
                              {img.isPrimary ? '★ Primary' : 'Make Primary'}
                            </button>
                            <button 
                              type="button" 
                              style={{ 
                                backgroundColor: '#ef4444', color: '#fff', 
                                border: 'none', borderRadius: '3px', padding: '2px 6px',
                                cursor: 'pointer', fontSize: '9px', fontWeight: 'bold'
                              }}
                              onClick={() => removeUploadedImage(index)}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label className="form-label">Specifications (Optional)</label>
                <input type="text" className="form-control" value={prodSpecs} onChange={e => setProdSpecs(e.target.value)} placeholder="e.g. Purity: 98%, Moisture: 8%" />
              </div>

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', borderTop: '1px solid var(--border-color)', paddingTop: '1rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => { setIsModalOpen(false); resetProductForm(); }}>Cancel</button>
                <button type="submit" className="btn btn-primary">
                  {editingProduct ? 'Update Product' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock Details Modal */}
      {stockDetailsProduct && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
            backdropFilter: 'blur(4px)'
          }}
          onClick={() => setStockDetailsProduct(null)}
        >
          <div 
            style={{
              backgroundColor: '#111827',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '12px',
              width: '100%',
              maxWidth: '520px',
              padding: '1.75rem',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
              color: '#f3f4f6'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <div style={{ padding: '0.4rem', borderRadius: '8px', background: 'rgba(52, 211, 153, 0.15)', color: '#34d399' }}>
                  <Boxes size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 600 }}>Stock Details</h3>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: '#9ca3af' }}>Inventory & Sales Breakdown</p>
                </div>
              </div>
              <button 
                onClick={() => setStockDetailsProduct(null)}
                style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', padding: '0.3rem', borderRadius: '4px' }}
                title="Close"
              >
                <X size={20} />
              </button>
            </div>

            {loadingStockDetails ? (
              <div style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
                <Loader className="animate-spin" size={28} style={{ margin: '0 auto', color: 'var(--primary-accent)' }} />
                <p style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: '#9ca3af' }}>Loading stock details...</p>
              </div>
            ) : (() => {
              const unit = stockDetailsProduct.unit || 'Unit';
              const sold = stockDetailsProduct.stockSold ?? 0;
              const remaining = stockDetailsProduct.stockRemaining ?? stockDetailsProduct.inventory?.stock ?? 0;
              const total = stockDetailsProduct.initialStock ?? (sold + remaining);
              const soldPct = total > 0 ? Math.round((sold / total) * 100) : 0;

              return (
                <div>
                  {/* Product Title Banner */}
                  <div style={{ 
                    backgroundColor: 'rgba(255, 255, 255, 0.03)', 
                    borderRadius: '8px', 
                    padding: '0.85rem 1rem', 
                    marginBottom: '1.25rem',
                    border: '1px solid rgba(255, 255, 255, 0.06)' 
                  }}>
                    <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#9ca3af', marginBottom: '0.2rem' }}>
                      Product Name
                    </div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 600, color: '#f9fafb' }}>
                      {stockDetailsProduct.name}
                    </div>
                    {stockDetailsProduct.brand && (
                      <div style={{ fontSize: '0.8rem', color: '#10b981', marginTop: '0.2rem' }}>
                        Brand: {stockDetailsProduct.brand}
                      </div>
                    )}
                  </div>

                  {/* Stock Metrics Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '1.25rem' }}>
                    <div style={{ backgroundColor: 'rgba(52, 211, 153, 0.1)', border: '1px solid rgba(52, 211, 153, 0.25)', borderRadius: '8px', padding: '0.75rem', textAlign: 'center' }}>
                      <div style={{ fontSize: '0.75rem', color: '#6ee7b7', fontWeight: 500, marginBottom: '0.25rem' }}>Stock Sold</div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#34d399' }}>{sold}</div>
                      <div style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{unit}</div>
                    </div>

                    <div style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.25)', borderRadius: '8px', padding: '0.75rem', textAlign: 'center' }}>
                      <div style={{ fontSize: '0.75rem', color: '#93c5fd', fontWeight: 500, marginBottom: '0.25rem' }}>Stock Remaining</div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#60a5fa' }}>{remaining}</div>
                      <div style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{unit}</div>
                    </div>

                    <div style={{ backgroundColor: 'rgba(168, 85, 247, 0.1)', border: '1px solid rgba(168, 85, 247, 0.25)', borderRadius: '8px', padding: '0.75rem', textAlign: 'center' }}>
                      <div style={{ fontSize: '0.75rem', color: '#d8b4fe', fontWeight: 500, marginBottom: '0.25rem' }}>Total Stock</div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#c084fc' }}>{total}</div>
                      <div style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{unit}</div>
                    </div>
                  </div>

                  {/* Utilization Progress Bar */}
                  <div style={{ marginBottom: '1.5rem', backgroundColor: 'rgba(255, 255, 255, 0.03)', borderRadius: '8px', padding: '0.75rem 1rem', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#9ca3af', marginBottom: '0.5rem' }}>
                      <span>Sales Progress</span>
                      <span>{soldPct}% Sold</span>
                    </div>
                    <div style={{ width: '100%', height: '8px', backgroundColor: 'rgba(255, 255, 255, 0.1)', borderRadius: '4px', overflow: 'hidden' }}>
                      <div 
                        style={{ 
                          width: `${Math.min(100, soldPct)}%`, 
                          height: '100%', 
                          backgroundColor: '#10b981', 
                          borderRadius: '4px',
                          transition: 'width 0.3s ease'
                        }} 
                      />
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#6b7280', marginTop: '0.4rem', textAlign: 'right' }}>
                      Total Stock = Stock Remaining + Stock Sold
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '1rem' }}>
                    <button 
                      type="button" 
                      className="btn btn-secondary" 
                      onClick={() => setStockDetailsProduct(null)}
                      style={{ minWidth: '90px' }}
                    >
                      Close
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Edit Store Modal */}
      {isEditStoreModalOpen && (
        <div 
          style={{ 
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
            backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', 
            justifyContent: 'center', alignItems: 'center', zIndex: 1100,
            padding: '1rem', backdropFilter: 'blur(3px)'
          }}
          onClick={() => setIsEditStoreModalOpen(false)}
        >
          <div 
            className="glass-card" 
            style={{ width: '100%', maxWidth: '640px', maxHeight: '90vh', overflowY: 'auto', padding: '2rem', display: 'flex', flexDirection: 'column' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
              <div>
                <h3 style={{ fontSize: '1.35rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                  Edit Store Information
                </h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '0.25rem 0 0 0' }}>
                  Update your public shop profile and store address
                </p>
              </div>
              <button 
                onClick={() => setIsEditStoreModalOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '0.4rem', borderRadius: '4px' }}
                title="Close"
              >
                <X size={20} />
              </button>
            </div>

            {editStoreError && (
              <div style={{ backgroundColor: 'rgba(248, 113, 113, 0.15)', border: '1px solid var(--text-danger)', color: 'var(--text-danger)', padding: '0.75rem 1rem', borderRadius: '6px', marginBottom: '1.25rem', fontSize: '0.9rem' }}>
                {editStoreError}
              </div>
            )}

            <form onSubmit={handleSaveStore}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Business Name *</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    value={editStoreForm.businessName} 
                    onChange={e => setEditStoreForm({ ...editStoreForm, businessName: e.target.value })} 
                    placeholder="e.g. GreenEarth Organics" 
                    required 
                  />
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Phone Number * (10 Digits)</label>
                  <input 
                    type="tel" 
                    className="form-control" 
                    value={editStoreForm.phoneNumber} 
                    onChange={e => setEditStoreForm({ ...editStoreForm, phoneNumber: e.target.value })} 
                    placeholder="e.g. 9876543210" 
                    maxLength={10}
                    required 
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Business Type</label>
                  <select 
                    className="form-control" 
                    value={editStoreForm.businessType} 
                    onChange={e => setEditStoreForm({ ...editStoreForm, businessType: e.target.value })}
                  >
                    <option value="Individual">Individual</option>
                    <option value="Retailer">Retailer</option>
                    <option value="Wholesaler">Wholesaler</option>
                    <option value="Manufacturer">Manufacturer</option>
                    <option value="Cooperative">Cooperative</option>
                    <option value="Distributor">Distributor</option>
                  </select>
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">GSTIN (Optional, 15 Chars)</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    value={editStoreForm.gstin} 
                    onChange={e => setEditStoreForm({ ...editStoreForm, gstin: e.target.value.toUpperCase() })} 
                    placeholder="e.g. 22AAAAA0000A1Z5" 
                    maxLength={15}
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Address Line *</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={editStoreForm.address} 
                  onChange={e => setEditStoreForm({ ...editStoreForm, address: e.target.value })} 
                  placeholder="e.g. 45, Market Yard, Hadapsar" 
                  required 
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Street / Landmark</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    value={editStoreForm.street} 
                    onChange={e => setEditStoreForm({ ...editStoreForm, street: e.target.value })} 
                    placeholder="e.g. Near APMC Gate 2" 
                  />
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">City</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    value={editStoreForm.city} 
                    onChange={e => setEditStoreForm({ ...editStoreForm, city: e.target.value })} 
                    placeholder="e.g. Pune" 
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">District</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    value={editStoreForm.district} 
                    onChange={e => setEditStoreForm({ ...editStoreForm, district: e.target.value })} 
                    placeholder="e.g. Pune" 
                  />
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">State</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    value={editStoreForm.state} 
                    onChange={e => setEditStoreForm({ ...editStoreForm, state: e.target.value })} 
                    placeholder="e.g. Maharashtra" 
                  />
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">PIN Code (6 Digits)</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    value={editStoreForm.postalCode} 
                    onChange={e => setEditStoreForm({ ...editStoreForm, postalCode: e.target.value })} 
                    placeholder="e.g. 411037" 
                    maxLength={6}
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label">Business Description</label>
                <textarea 
                  className="form-control" 
                  rows={3} 
                  value={editStoreForm.description} 
                  onChange={e => setEditStoreForm({ ...editStoreForm, description: e.target.value })} 
                  placeholder="Describe your store, products, and farming specialties..." 
                />
              </div>

              <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.03)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.75rem', marginBottom: '1.5rem', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                ℹ️ Account Role, User ID, and Seller Verification Status are permanently secured and governed by platform administrators.
              </div>

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsEditStoreModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingStore}>
                  {savingStore ? <Loader className="animate-spin" size={16} /> : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
