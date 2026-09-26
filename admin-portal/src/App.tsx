import { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Store, 
  LogOut,
  Mail,
  Lock,
  Loader,
  PlusCircle,
  Package,
  Users,
  CheckCircle,
  XCircle,
  ShoppingBag,
  Eye,
  FileText,
  AlertTriangle,
  Settings
} from 'lucide-react';

interface Category {
  id: number;
  name: string;
  description: string | null;
  subcategories?: { id: number; name: string }[];
}

interface Product {
  id: number;
  name: string;
  brand: string;
  price: number;
  discountPrice: number | null;
  unit: string;
  availability: boolean;
  status: string;
  sellerId: number;
  seller?: { businessName: string };
  subcategory?: { name: string; category?: { name: string } };
  inventory?: { stock: number };
}

interface User {
  id: number;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  farmerProfile?: { name: string; phoneNumber: string };
  sellerProfile?: { businessName: string; phoneNumber: string; verificationStatus: string };
}

interface Seller {
  id: number;
  businessName: string;
  phoneNumber: string;
  address: string;
  gstin: string | null;
  pan: string | null;
  verificationStatus: string;
  createdAt: string;
  user: { email: string; isActive: boolean };
}

interface Order {
  id: number;
  userId: number;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
  items: {
    id: number;
    productId: number;
    quantity: number;
    priceAtPurchase: number;
    product: { name: string; seller: { businessName: string } };
  }[];
  user: {
    email: string;
    farmerProfile?: { name: string; phoneNumber: string };
    addresses: { street: string; city: string; state: string; postalCode: string }[];
  };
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
    availability: boolean;
    seller: { businessName: string };
    subcategory: { name: string; category: { name: string } };
  };
}

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem('admin_token'));
  const [userProfile, setUserProfile] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('dashboard');

  // Stats
  const [dashboardStats, setDashboardStats] = useState<any>(null);

  // Lists
  const [users, setUsers] = useState<User[]>([]);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [applications, setApplications] = useState<any[]>([]);

  // Search/Filters
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [sellerSearch, setSellerSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [productStatusFilter, setProductStatusFilter] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('');

  // Selected Detail Modal states
  const [selectedSeller, setSelectedSeller] = useState<Seller | null>(null);
  const [sellerProducts, setSellerProducts] = useState<Product[]>([]);
  const [sellerOrders, setSellerOrders] = useState<any[]>([]);
  const [loadingSellerDetails, setLoadingSellerDetails] = useState(false);

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Category Add/Edit Modal
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // Subcategory Add Modal
  const [isSubModalOpen, setIsSubModalOpen] = useState(false);
  const [selectedParentCatId, setSelectedParentCatId] = useState<number | null>(null);
  const [subName, setSubName] = useState('');

  // Auth states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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

  useEffect(() => {
    let timer: any;
    if (forgotCooldown > 0) {
      timer = setInterval(() => {
        setForgotCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [forgotCooldown]);

  const [showAdminSettingsDropdown, setShowAdminSettingsDropdown] = useState(false);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.admin-settings-container')) {
        setShowAdminSettingsDropdown(false);
      }
      if (!target.closest('.seller-menu-container')) {
        setActiveSellerMenuId(null);
      }
    };
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, []);

  const [loadingPlatform, setLoadingPlatform] = useState(false);
  const [platformError, setPlatformError] = useState<string | null>(null);

  const [selectedApp, setSelectedApp] = useState<any>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isAppModalOpen, setIsAppModalOpen] = useState(false);

  // Create Seller form states
  const [isCreateSellerModalOpen, setIsCreateSellerModalOpen] = useState(false);
  const [activeSellerMenuId, setActiveSellerMenuId] = useState<number | null>(null);
  const [csName, setCsName] = useState('');
  const [csEmail, setCsEmail] = useState('');
  const [csMobile, setCsMobile] = useState('');
  const [csShopName, setCsShopName] = useState('');
  const [csType, setCsType] = useState('Individual');
  const [csGstin, setCsGstin] = useState('');
  const [csDescription, setCsDescription] = useState('');
  const [csStreet, setCsStreet] = useState('');
  const [csCity, setCsCity] = useState('');
  const [csDistrict, setCsDistrict] = useState('');
  const [csState, setCsState] = useState('');
  const [csPin, setCsPin] = useState('');
  const [csAddress, setCsAddress] = useState('');
  const [csPassword, setCsPassword] = useState('');
  const [csLoading, setCsLoading] = useState(false);
  const [csSuccessDetails, setCsSuccessDetails] = useState<any>(null);

  const handleCreateSeller = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csName.trim() || !csEmail.trim() || !csMobile.trim() || !csShopName.trim() || !csCity.trim() || !csState.trim() || !csPin.trim() || !csAddress.trim()) {
      alert('Please fill out all required fields.');
      return;
    }

    if (csMobile.trim().length !== 10 || isNaN(Number(csMobile))) {
      alert('Mobile number must be exactly 10 digits.');
      return;
    }

    if (csPin.trim().length !== 6 || isNaN(Number(csPin))) {
      alert('PIN Code must be exactly 6 digits.');
      return;
    }

    setCsLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/admin/sellers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: csName.trim(),
          email: csEmail.trim(),
          phoneNumber: csMobile.trim(),
          businessName: csShopName.trim(),
          businessType: csType,
          gstin: csGstin.trim() || undefined,
          description: csDescription.trim() || undefined,
          street: csStreet.trim() || undefined,
          city: csCity.trim(),
          district: csDistrict.trim() || undefined,
          state: csState.trim(),
          postalCode: csPin.trim(),
          address: csAddress.trim(),
          password: csPassword.trim() || undefined
        })
      });

      const json = await response.json();
      if (response.ok) {
        setCsSuccessDetails({
          email: json.data.email,
          password: json.data.password
        });
        alert('Seller created and approved successfully!');
        setCsName('');
        setCsEmail('');
        setCsMobile('');
        setCsShopName('');
        setCsType('Individual');
        setCsGstin('');
        setCsDescription('');
        setCsStreet('');
        setCsCity('');
        setCsDistrict('');
        setCsState('');
        setCsPin('');
        setCsAddress('');
        setCsPassword('');
        fetchData();
      } else {
        alert(json.message || 'Failed to create seller');
      }
    } catch (err) {
      console.error('Create seller error:', err);
      alert('Network error. Failed to communicate with REST API.');
    } finally {
      setCsLoading(false);
    }
  };

  const resetCreateSellerForm = () => {
    setCsName('');
    setCsEmail('');
    setCsMobile('');
    setCsShopName('');
    setCsType('Individual');
    setCsGstin('');
    setCsDescription('');
    setCsStreet('');
    setCsCity('');
    setCsDistrict('');
    setCsState('');
    setCsPin('');
    setCsAddress('');
    setCsPassword('');
    setCsSuccessDetails(null);
  };

  const handleCloseCreateSellerModal = () => {
    if (!csSuccessDetails && (
      csName.trim() !== '' ||
      csEmail.trim() !== '' ||
      csMobile.trim() !== '' ||
      csShopName.trim() !== '' ||
      csGstin.trim() !== '' ||
      csDescription.trim() !== '' ||
      csStreet.trim() !== '' ||
      csCity.trim() !== '' ||
      csDistrict.trim() !== '' ||
      csState.trim() !== '' ||
      csPin.trim() !== '' ||
      csAddress.trim() !== '' ||
      csPassword.trim() !== ''
    )) {
      if (!window.confirm('You have unsaved changes in the form. Are you sure you want to close?')) {
        return;
      }
    }
    setIsCreateSellerModalOpen(false);
    resetCreateSellerForm();
  };

  // Centered modal backdrop page fixed body lock & Escape close
  useEffect(() => {
    if (isCreateSellerModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isCreateSellerModalOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isCreateSellerModalOpen) {
          handleCloseCreateSellerModal();
        }
        setActiveSellerMenuId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCreateSellerModalOpen, csName, csEmail, csMobile, csShopName, csGstin, csDescription, csStreet, csCity, csDistrict, csState, csPin, csAddress, csPassword, csSuccessDetails]);

  // Click outside listener for floating dropdown menus
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.dropdown-trigger') && !target.closest('.action-dropdown')) {
        setActiveSellerMenuId(null);
      }
    };
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, []);

  const handleApproveApp = async (id: number) => {
    if (!confirm('Are you sure you want to approve this seller application?')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/admin/seller-applications/${id}/approve`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const json = await res.json();
      if (res.ok) {
        alert('Seller approved successfully!');
        setIsAppModalOpen(false);
        setSelectedApp(null);
        fetchData();
      } else {
        alert(json.message || 'Approval failed');
      }
    } catch (err) {
      console.error('Approve failed:', err);
    }
  };

  const handleRejectApp = async (id: number) => {
    if (!rejectionReason.trim()) {
      alert('Please enter a rejection reason.');
      return;
    }
    try {
      const res = await fetch(`${API_BASE_URL}/admin/seller-applications/${id}/reject`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ rejectionReason: rejectionReason.trim() })
      });
      const json = await res.json();
      if (res.ok) {
        alert('Seller application rejected successfully.');
        setIsAppModalOpen(false);
        setSelectedApp(null);
        setRejectionReason('');
        fetchData();
      } else {
        alert(json.message || 'Rejection failed');
      }
    } catch (err) {
      console.error('Rejection failed:', err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchProfile();
    }
  }, [token]);

  useEffect(() => {
    if (token && userProfile) {
      fetchData();
    }
  }, [token, userProfile, activeTab, userRoleFilter, userSearch, sellerSearch, productSearch, productStatusFilter, orderStatusFilter]);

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
        setUserProfile(json.data.user);
      } else {
        handleLogout();
      }
    } catch (err) {
      console.error('Profile fetch failed:', err);
    }
  };

  const fetchData = async () => {
    setLoadingPlatform(true);
    setPlatformError(null);
    try {
      if (activeTab === 'dashboard') {
        const res = await fetch(`${API_BASE_URL}/admin/dashboard`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        const json = await res.json();
        if (json.status === 'success') {
          setDashboardStats(json.data.statistics);
        }
      } else if (activeTab === 'users') {
        let url = `${API_BASE_URL}/admin/users?`;
        if (userRoleFilter) url += `role=${userRoleFilter}&`;
        if (userSearch) url += `q=${userSearch}&`;
        const res = await fetch(url, {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        const json = await res.json();
        if (json.status === 'success') {
          setUsers(json.data.users);
        }
      } else if (activeTab === 'sellers') {
        let url = `${API_BASE_URL}/admin/sellers?`;
        if (sellerSearch) url += `q=${sellerSearch}&`;
        const res = await fetch(url, {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        const json = await res.json();
        if (json.status === 'success') {
          setSellers(json.data.sellers);
        }
      } else if (activeTab === 'products') {
        let url = `${API_BASE_URL}/admin/products?`;
        if (productSearch) url += `q=${productSearch}&`;
        if (productStatusFilter) url += `status=${productStatusFilter}&`;
        const res = await fetch(url, {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        const json = await res.json();
        if (json.status === 'success') {
          setProducts(json.data.products);
        }
      } else if (activeTab === 'categories') {
        const res = await fetch(`${API_BASE_URL}/categories`);
        const json = await res.json();
        if (json.status === 'success') {
          setCategories(json.data.categories);
        }
      } else if (activeTab === 'orders') {
        let url = `${API_BASE_URL}/admin/orders?`;
        if (orderStatusFilter) url += `status=${orderStatusFilter}&`;
        const res = await fetch(url, {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        const json = await res.json();
        if (json.status === 'success') {
          setOrders(json.data.orders);
        }
      } else if (activeTab === 'inventory') {
        const res = await fetch(`${API_BASE_URL}/admin/inventory`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        const json = await res.json();
        if (json.status === 'success') {
          setInventory(json.data.inventory);
        }
      } else if (activeTab === 'applications') {
        const res = await fetch(`${API_BASE_URL}/admin/seller-applications`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        const json = await res.json();
        if (json.status === 'success') {
          setApplications(json.data.applications);
        }
      }
    } catch (err) {
      console.error('Failed to load data:', err);
      setPlatformError('Connection error: The REST server is offline.');
    } finally {
      setLoadingPlatform(false);
    }
  };

  const handleUserStatusToggle = async (userId: number, currentActive: boolean) => {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/users/${userId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ isActive: !currentActive }),
      });
      const json = await response.json();
      if (response.ok) {
        alert(json.message);
        fetchData();
      } else {
        alert(json.message || 'Operation failed.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSellerStatusToggle = async (sellerId: number, status: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/sellers/${sellerId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ verificationStatus: status }),
      });
      if (response.ok) {
        alert(`Seller verification updated to ${status}.`);
        fetchData();
        if (selectedSeller && selectedSeller.id === sellerId) {
          setSelectedSeller({ ...selectedSeller, verificationStatus: status });
        }
      } else {
        const json = await response.json();
        alert(json.message || 'Failed to update status.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRemoveSeller = async (seller: any) => {
    const confirmMsg = `Remove Seller?\n\nAre you sure you want to remove:\n${seller.businessName}\n\nSeller Email: ${seller.user?.email || 'N/A'}\n\nThis action will remove the seller's active selling access.`;
    if (!confirm(confirmMsg)) return;

    try {
      const response = await fetch(`${API_BASE_URL}/admin/sellers/${seller.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        alert('Seller removed successfully.');
        fetchData();
      } else {
        const json = await response.json();
        alert(json.message || 'Failed to remove seller.');
      }
    } catch (err) {
      console.error(err);
      alert('Network error. Failed to communicate with server.');
    }
  };

  const handleProductStatusToggle = async (productId: number, currentStatus: string) => {
    const nextStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      const response = await fetch(`${API_BASE_URL}/admin/products/${productId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (response.ok) {
        alert(`Product status updated to ${nextStatus}.`);
        fetchData();
      } else {
        const json = await response.json();
        alert(json.message || 'Failed to toggle product status.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleViewSellerDetails = async (seller: Seller) => {
    setSelectedSeller(seller);
    setLoadingSellerDetails(true);
    try {
      // Products
      const prodRes = await fetch(`${API_BASE_URL}/admin/sellers/${seller.id}/products`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const prodJson = await prodRes.json();
      if (prodJson.status === 'success') {
        setSellerProducts(prodJson.data.products);
      }

      // Orders
      const ordRes = await fetch(`${API_BASE_URL}/admin/sellers/${seller.id}/orders`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const ordJson = await ordRes.json();
      if (ordJson.status === 'success') {
        setSellerOrders(ordJson.data.orders);
      }
    } catch (err) {
      console.error('Failed to load seller details:', err);
    } finally {
      setLoadingSellerDetails(false);
    }
  };

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const method = editingCategory ? 'PUT' : 'POST';
      const endpoint = editingCategory ? `/categories/${editingCategory.id}` : '/categories';
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: catName, description: catDesc }),
      });

      if (response.ok) {
        setIsCatModalOpen(false);
        setEditingCategory(null);
        setCatName('');
        setCatDesc('');
        fetchData();
      } else {
        const json = await response.json();
        alert(json.message || 'Operation failed.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubcategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedParentCatId) return;

    try {
      const response = await fetch(`${API_BASE_URL}/subcategories`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ categoryId: selectedParentCatId, name: subName }),
      });

      if (response.ok) {
        setIsSubModalOpen(false);
        setSelectedParentCatId(null);
        setSubName('');
        fetchData();
      } else {
        const json = await response.json();
        alert(json.message || 'Operation failed.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    setToken(null);
    setUserProfile(null);
    setAuthError(null);
    setCategories([]);
    setProducts([]);
    setInventory([]);
    setOrders([]);
    setDashboardStats(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const json = await response.json();

      if (!response.ok) {
        setAuthError(json.message || 'Login failed.');
        setAuthLoading(false);
        return;
      }

      if (json.data.user.role !== 'ADMIN') {
        setAuthError('Unauthorized: Access restricted to Administrators only.');
        setAuthLoading(false);
        return;
      }

      localStorage.setItem('admin_token', json.data.token);
      setToken(json.data.token);
      setUserProfile(json.data.user);
    } catch (err) {
      console.error('Auth request failed:', err);
      setAuthError('Backend connection error: The server is offline.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleForgotPasswordRequest = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!forgotEmail || !forgotEmail.includes('@')) {
      setAuthError('Please enter a valid administrator email.');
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
      console.error('Admin forgot password error:', err);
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
      console.error('Admin reset password error:', err);
      setAuthError('Backend connection error: server is offline.');
    } finally {
      setAuthLoading(false);
    }
  };

  // 1. Render Unauthenticated Console Sign In
  if (!token || !userProfile) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', justifyContent: 'center', alignItems: 'center', backgroundColor: '#0b0f19', padding: '1rem' }}>
        <div className="glass-card" style={{ width: '100%', maxWidth: '420px', padding: '2.5rem 2rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>KisanKart</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
              {isForgotPassword ? 'Administrator Password Recovery' : 'Platform Administrator Console'}
            </p>
          </div>

          {authError && (
            <div style={{ 
              backgroundColor: (authError.includes('successful') || authError.includes('generated')) ? 'rgba(52, 211, 153, 0.15)' : 'rgba(248, 113, 113, 0.15)',
              border: `1px solid ${(authError.includes('successful') || authError.includes('generated')) ? 'var(--text-success)' : 'var(--text-danger)'}`,
              color: (authError.includes('successful') || authError.includes('generated')) ? 'var(--text-success)' : 'var(--text-danger)',
              padding: '0.75rem 1rem', 
              borderRadius: '8px',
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
                    Enter your registered administrator email to receive a secure password reset code.
                  </p>
                  <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                    <label className="form-label">Admin Email</label>
                    <div style={{ position: 'relative' }}>
                      <Mail size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
                      <input 
                        type="email" 
                        className="form-control" 
                        style={{ paddingLeft: '2.5rem' }} 
                        placeholder="admin@kisankart.com" 
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    className="btn btn-primary" 
                    style={{ width: '100%', height: '44px', justifyContent: 'center' }}
                    disabled={authLoading}
                  >
                    {authLoading ? <Loader className="animate-spin" size={16} /> : 'Send Reset Code'}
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
                      borderRadius: '8px',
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
                    style={{ width: '100%', height: '44px', justifyContent: 'center' }}
                    disabled={authLoading}
                  >
                    {authLoading ? <Loader className="animate-spin" size={16} /> : 'Reset Password'}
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
                    You can now access the admin console with your updated credentials.
                  </p>
                  <button 
                    type="button" 
                    className="btn btn-primary" 
                    style={{ width: '100%', justifyContent: 'center', height: '42px' }}
                    onClick={() => {
                      setIsForgotPassword(false);
                      setPassword('');
                      setAuthError(null);
                    }}
                  >
                    Proceed to Console Sign In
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
                  &larr; Back to Console Sign In
                </a>
              </div>
            </div>
          ) : (
            <form onSubmit={handleLoginSubmit}>
              <div className="form-group">
                <label className="form-label">Admin Email</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
                  <input 
                    type="email" 
                    className="form-control" 
                    style={{ paddingLeft: '2.5rem' }} 
                    placeholder="admin@kisankart.com" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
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
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.4rem' }}>
                  <a 
                    href="#" 
                    style={{ fontSize: '0.8rem', color: 'var(--primary-accent, #10b981)', textDecoration: 'none', fontWeight: 500 }}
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
              </div>

              <button 
                type="submit" 
                className="btn btn-primary" 
                style={{ width: '100%', height: '44px', marginTop: '1.25rem', justifyContent: 'center' }}
                disabled={authLoading}
              >
                {authLoading ? <Loader className="animate-spin" size={16} /> : 'Access Console'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // 2. Render Authenticated Admin Workspace
  return (
    <div className="portal-layout">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          KisanKart <span style={{ fontSize: '0.9rem', color: 'var(--primary-accent)' }}>Admin</span>
        </div>
        <ul className="sidebar-menu">
          <li className={`sidebar-item ${activeTab === 'dashboard' ? 'active' : ''}`}>
            <a href="#dashboard" onClick={() => setActiveTab('dashboard')}>
              <LayoutDashboard size={20} /> Dashboard
            </a>
          </li>
          <li className={`sidebar-item ${activeTab === 'users' ? 'active' : ''}`}>
            <a href="#users" onClick={() => setActiveTab('users')}>
              <Users size={20} /> Users
            </a>
          </li>
          <li className={`sidebar-item ${activeTab === 'sellers' ? 'active' : ''}`}>
            <a href="#sellers" onClick={() => setActiveTab('sellers')}>
              <Store size={20} /> Sellers
            </a>
          </li>
          <li className={`sidebar-item ${activeTab === 'applications' ? 'active' : ''}`}>
            <a href="#applications" onClick={() => setActiveTab('applications')}>
              <CheckCircle size={20} /> Seller Applications
            </a>
          </li>
          <li className={`sidebar-item ${activeTab === 'categories' ? 'active' : ''}`}>
            <a href="#categories" onClick={() => setActiveTab('categories')}>
              <PlusCircle size={20} /> Categories
            </a>
          </li>
          <li className={`sidebar-item ${activeTab === 'products' ? 'active' : ''}`}>
            <a href="#products" onClick={() => setActiveTab('products')}>
              <Package size={20} /> Products
            </a>
          </li>
          <li className={`sidebar-item ${activeTab === 'orders' ? 'active' : ''}`}>
            <a href="#orders" onClick={() => setActiveTab('orders')}>
              <FileText size={20} /> Orders
            </a>
          </li>
          <li className={`sidebar-item ${activeTab === 'inventory' ? 'active' : ''}`}>
            <a href="#inventory" onClick={() => setActiveTab('inventory')}>
              <ShoppingBag size={20} /> Inventory
            </a>
          </li>
          <li className="sidebar-item admin-settings-container" style={{ position: 'relative' }}>
            <a 
              href="#settings" 
              onClick={(e) => { e.preventDefault(); setShowAdminSettingsDropdown(!showAdminSettingsDropdown); }} 
              style={{ justifyContent: 'space-between' }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}><Settings size={20} /> Settings</span>
              <span style={{ fontWeight: 'bold' }}>⋮</span>
            </a>
            
            {showAdminSettingsDropdown && (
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
                  minWidth: '200px',
                  display: 'flex',
                  flexDirection: 'column',
                  padding: '4px 0'
                }}
              >
                <div style={{ padding: '8px 12px', fontSize: '0.78rem', color: '#9ca3af', borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}>
                  <div style={{ fontWeight: 600, color: '#f3f4f6' }}>Admin Control</div>
                  <div style={{ fontSize: '0.72rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{userProfile?.email}</div>
                </div>

                <div style={{ margin: '4px 0', padding: '6px 12px 2px 12px', fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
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
                    setShowAdminSettingsDropdown(false);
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

      {/* Main Content Workspace */}
      <main className="main-content">
        <header className="header">
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700 }}>Platform Supervisor Control</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Logged in: {userProfile.email}
            </p>
          </div>
        </header>

        {platformError && (
          <div style={{ backgroundColor: 'rgba(248, 113, 113, 0.15)', border: '1px solid var(--text-danger)', color: 'var(--text-danger)', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem' }}>
            {platformError}
          </div>
        )}

        {loadingPlatform && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
            <Loader className="animate-spin" size={32} style={{ color: 'var(--primary-accent)' }} />
          </div>
        )}

        {/* ==========================================
            TAB: DASHBOARD
            ========================================== */}
        {activeTab === 'dashboard' && dashboardStats && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
              <div className="glass-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                  <span>Total Platform Users</span>
                  <Users size={20} style={{ color: 'var(--primary-accent)' }} />
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 700, margin: '0.5rem 0' }}>{dashboardStats.totalUsers}</div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Farmers: {dashboardStats.totalFarmers} | Sellers: {dashboardStats.totalSellers}</span>
              </div>

              <div className="glass-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                  <span>Total Products</span>
                  <Package size={20} style={{ color: 'var(--primary-accent)' }} />
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 700, margin: '0.5rem 0' }}>{dashboardStats.totalProducts}</div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-success)' }}>Active Products: {dashboardStats.activeProducts}</span>
              </div>

              <div className="glass-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                  <span>Total Orders Logged</span>
                  <FileText size={20} style={{ color: 'var(--text-warning)' }} />
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 700, margin: '0.5rem 0' }}>{dashboardStats.totalOrders}</div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Pending: {dashboardStats.orderStats.PENDING} | Delivered: {dashboardStats.orderStats.DELIVERED}</span>
              </div>

              <div className="glass-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                  <span>Stock Units</span>
                  <ShoppingBag size={20} style={{ color: 'var(--text-danger)' }} />
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 700, margin: '0.5rem 0' }}>{dashboardStats.totalInventoryUnits}</div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-danger)' }}>Low Stock: {dashboardStats.lowStockProducts} | Out of stock: {dashboardStats.outOfStockProducts}</span>
              </div>
            </div>

            <div className="glass-card">
              <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Active Order Queue Overview</h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
                {Object.keys(dashboardStats.orderStats).map((status) => (
                  <div key={status} style={{ padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '8px', flex: 1, minWidth: '130px', textAlign: 'center' }}>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{status}</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', marginTop: '0.25rem' }}>{dashboardStats.orderStats[status]}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==========================================
            TAB: USERS
            ========================================== */}
        {activeTab === 'users' && (
          <div>
            <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
              <input 
                type="text" 
                className="form-control" 
                placeholder="Search user email or profile name..." 
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
              />
              <select className="form-control" style={{ width: '200px' }} value={userRoleFilter} onChange={(e) => setUserRoleFilter(e.target.value)}>
                <option value="">All Roles</option>
                <option value="FARMER">FARMERS</option>
                <option value="SELLER">SELLERS</option>
                <option value="ADMIN">ADMINS</option>
              </select>
            </div>

            <div className="glass-card">
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>User ID</th>
                      <th>Email Address</th>
                      <th>Role</th>
                      <th>Details</th>
                      <th>Account Status</th>
                      <th>Safety Toggle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(u => (
                      <tr key={u.id}>
                        <td>#{u.id}</td>
                        <td style={{ fontWeight: 500 }}>{u.email}</td>
                        <td><span className="badge badge-success">{u.role}</span></td>
                        <td>
                          {u.role === 'FARMER' ? (
                            <div>Name: {u.farmerProfile?.name} | Phone: {u.farmerProfile?.phoneNumber}</div>
                          ) : u.role === 'SELLER' ? (
                            <div>Business: {u.sellerProfile?.businessName} | Verify: {u.sellerProfile?.verificationStatus}</div>
                          ) : 'Platform Administrator'}
                        </td>
                        <td>
                          <span style={{ color: u.isActive ? 'var(--text-success)' : 'var(--text-danger)', fontWeight: 'bold' }}>
                            {u.isActive ? 'Active' : 'Blocked / Deactivated'}
                          </span>
                        </td>
                        <td>
                          <button 
                            className={`btn ${u.isActive ? 'btn-secondary' : 'btn-primary'}`} 
                            style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                            onClick={() => handleUserStatusToggle(u.id, u.isActive)}
                          >
                            {u.isActive ? 'Deactivate' : 'Reactivate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==========================================
            TAB: SELLERS
            ========================================== */}
        {activeTab === 'sellers' && (
          <div>
            <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <input 
                type="text" 
                className="form-control" 
                placeholder="Search sellers business name or account email..." 
                value={sellerSearch}
                onChange={(e) => setSellerSearch(e.target.value)}
                style={{ flex: 1 }}
              />
              <button 
                className="btn btn-primary" 
                style={{ height: '42px', display: 'flex', alignItems: 'center', gap: '0.25rem', whiteSpace: 'nowrap' }}
                onClick={() => {
                  setCsSuccessDetails(null);
                  setIsCreateSellerModalOpen(true);
                }}
              >
                + Add Seller
              </button>
            </div>

            <div className="glass-card">
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Seller ID</th>
                      <th>Business Details</th>
                      <th>Registered Email</th>
                      <th>Address</th>
                      <th>Documents Verification</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sellers.map(s => (
                      <tr key={s.id}>
                        <td>#{s.id}</td>
                        <td style={{ fontWeight: 500 }}>
                          <div>{s.businessName}</div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Phone: {s.phoneNumber}</div>
                        </td>
                        <td>{s.user.email}</td>
                        <td>{s.address}</td>
                        <td>
                          <span className={`badge ${s.verificationStatus === 'APPROVED' ? 'badge-success' : s.verificationStatus === 'REJECTED' ? 'badge-danger' : 'badge-warning'}`}>
                            {s.verificationStatus}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', position: 'relative' }}>
                            <button 
                              className="btn btn-secondary" 
                              style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', display: 'flex', gap: '0.25rem', alignItems: 'center' }} 
                              onClick={() => handleViewSellerDetails(s)}
                            >
                              <Eye size={12} /> View
                            </button>
                            
                            <div style={{ position: 'relative' }}>
                              <button 
                                className="btn btn-secondary dropdown-trigger" 
                                style={{ padding: '0.4rem 0.6rem', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 'bold' }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveSellerMenuId(activeSellerMenuId === s.id ? null : s.id);
                                }}
                              >
                                ⋮
                              </button>
                              
                              {activeSellerMenuId === s.id && (
                                <div 
                                  className="action-dropdown"
                                  style={{
                                    position: 'absolute',
                                    right: 0,
                                    top: '100%',
                                    marginTop: '4px',
                                    backgroundColor: '#1a2236',
                                    border: '1px solid rgba(255, 255, 255, 0.08)',
                                    borderRadius: '4px',
                                    boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
                                    zIndex: 100,
                                    minWidth: '150px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    padding: '4px 0'
                                  }}
                                >
                                  <button 
                                    className="dropdown-item" 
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
                                      setActiveSellerMenuId(null);
                                      handleSellerStatusToggle(s.id, 'APPROVED');
                                    }}
                                  >
                                    Approve
                                  </button>
                                  <button 
                                    className="dropdown-item" 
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
                                      setActiveSellerMenuId(null);
                                      handleSellerStatusToggle(s.id, 'REJECTED');
                                    }}
                                  >
                                    Reject
                                  </button>
                                  <button 
                                    className="dropdown-item destructive" 
                                    style={{
                                      padding: '8px 12px',
                                      background: 'none',
                                      border: 'none',
                                      color: '#ef4444',
                                      textAlign: 'left',
                                      cursor: 'pointer',
                                      fontSize: '0.85rem',
                                      borderTop: '1px solid rgba(255, 255, 255, 0.05)'
                                    }}
                                    onClick={() => {
                                      setActiveSellerMenuId(null);
                                      handleRemoveSeller(s);
                                    }}
                                  >
                                    Remove Seller
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Seller detail modal */}
            {selectedSeller && (
              <div className="modal-backdrop" style={{ display: 'flex' }}>
                <div className="modal-content" style={{ maxWidth: '800px', width: '90%' }}>
                  <div className="modal-header">
                    <h2>{selectedSeller.businessName} — Seller Summary</h2>
                    <button style={{ background: 'none', border: 'none', color: '#fff', fontSize: '1.5rem', cursor: 'pointer' }} onClick={() => setSelectedSeller(null)}>&times;</button>
                  </div>
                  <div className="modal-body" style={{ color: 'var(--text-primary)' }}>
                    {loadingSellerDetails ? (
                      <div style={{ textAlign: 'center', padding: '2rem' }}><Loader className="animate-spin" size={24} style={{ margin: '0 auto', color: 'var(--primary-accent)' }} /></div>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '2rem' }}>
                        <div>
                          <p><strong>Shop Details:</strong> {selectedSeller.businessName}</p>
                          <p><strong>Phone:</strong> {selectedSeller.phoneNumber}</p>
                          <p><strong>Address:</strong> {selectedSeller.address}</p>
                          <p><strong>GSTIN:</strong> {selectedSeller.gstin || 'None supplied'}</p>
                          <p><strong>PAN:</strong> {selectedSeller.pan || 'None supplied'}</p>
                          <p><strong>Verification Status:</strong> {selectedSeller.verificationStatus}</p>
                        </div>

                        <div>
                          <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Products Offered ({sellerProducts.length})</h3>
                          <div style={{ maxHeight: '150px', overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.5rem' }}>
                            {sellerProducts.map(p => (
                              <div key={p.id} style={{ fontSize: '0.85rem', marginBottom: '0.25rem' }}>
                                - {p.name} (Price: ₹{p.price} | Stock: {p.inventory?.stock} | Status: {p.status})
                              </div>
                            ))}
                          </div>

                          <h3 style={{ fontSize: '1rem', marginTop: '1rem', marginBottom: '0.5rem' }}>Customer Orders ({sellerOrders.length})</h3>
                          <div style={{ maxHeight: '150px', overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.5rem' }}>
                            {sellerOrders.map(o => (
                              <div key={o.id} style={{ fontSize: '0.85rem', marginBottom: '0.25rem' }}>
                                - Order #{o.id} (Status: {o.status} | Buyer: {o.user?.farmerProfile?.name})
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}


          </div>
        )}

        {/* ==========================================
            TAB: SELLER APPLICATIONS
            ========================================== */}
        {activeTab === 'applications' && (
          <div>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Managed Seller Applications</h2>
            
            <div className="glass-card">
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Business Name</th>
                      <th>Applicant Email</th>
                      <th>Phone</th>
                      <th>Location</th>
                      <th>GSTIN</th>
                      <th>Applied Date</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.length === 0 ? (
                      <tr>
                        <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
                          No seller applications found.
                        </td>
                      </tr>
                    ) : (
                      applications.map(app => (
                        <tr key={app.id}>
                          <td style={{ fontWeight: 500 }}>
                            <div>{app.businessName}</div>
                            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Type: {app.businessType || 'Individual'}</div>
                          </td>
                          <td>{app.user.email}</td>
                          <td>{app.phoneNumber}</td>
                          <td>{app.city}, {app.state}</td>
                          <td>{app.gstin || 'Not provided'}</td>
                          <td>{new Date(app.createdAt).toLocaleDateString()}</td>
                          <td>
                            <span className={`badge ${app.verificationStatus === 'APPROVED' ? 'badge-success' : app.verificationStatus === 'REJECTED' ? 'badge-danger' : 'badge-warning'}`}>
                              {app.verificationStatus}
                            </span>
                          </td>
                          <td>
                            <button 
                              className="btn btn-secondary" 
                              style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', display: 'flex', gap: '0.25rem' }} 
                              onClick={() => { setSelectedApp(app); setIsAppModalOpen(true); }}
                            >
                              <Eye size={12} /> Review
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Seller Application Review Modal */}
            {isAppModalOpen && selectedApp && (
              <div className="modal-backdrop" style={{ display: 'flex', zIndex: 1000 }}>
                <div className="modal-content" style={{ maxWidth: '650px', width: '90%' }}>
                  <div className="modal-header">
                    <h2>Review Application: {selectedApp.businessName}</h2>
                    <button 
                      style={{ background: 'none', border: 'none', color: '#fff', fontSize: '1.5rem', cursor: 'pointer' }} 
                      onClick={() => { setIsAppModalOpen(false); setSelectedApp(null); setRejectionReason(''); }}
                    >
                      &times;
                    </button>
                  </div>
                  <div className="modal-body" style={{ color: 'var(--text-primary)' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', marginBottom: '1.5rem' }}>
                      <div>
                        <p><strong>Business Name:</strong> {selectedApp.businessName}</p>
                        <p><strong>Business Type:</strong> {selectedApp.businessType || 'Individual'}</p>
                        <p><strong>Applicant Email:</strong> {selectedApp.user.email}</p>
                        <p><strong>Mobile Number:</strong> {selectedApp.phoneNumber}</p>
                        <p><strong>GSTIN Number:</strong> {selectedApp.gstin || 'Not provided'}</p>
                        <p><strong>PAN Number:</strong> {selectedApp.pan || 'Not provided'}</p>
                      </div>
                      <div>
                        <p><strong>Street Address:</strong> {selectedApp.address}</p>
                        <p><strong>Village / Town:</strong> {selectedApp.city}</p>
                        <p><strong>District:</strong> {selectedApp.district}</p>
                        <p><strong>State:</strong> {selectedApp.state}</p>
                        <p><strong>PIN Code:</strong> {selectedApp.postalCode}</p>
                        <p><strong>Submitted At:</strong> {new Date(selectedApp.createdAt).toLocaleString()}</p>
                      </div>
                    </div>

                    <div style={{ marginBottom: '1.5rem', backgroundColor: '#f9fafb', padding: '1rem', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                      <h4 style={{ fontSize: '0.9rem', marginBottom: '0.25rem' }}>Business Description</h4>
                      <p style={{ fontSize: '0.85rem', color: '#4b5563', lineHeight: 1.5, margin: 0 }}>
                        {selectedApp.description || 'No description supplied by the applicant.'}
                      </p>
                    </div>

                    <div style={{ marginBottom: '1.5rem' }}>
                      <p>
                        <strong>Current Status:</strong>{' '}
                        <span className={`badge ${selectedApp.verificationStatus === 'APPROVED' ? 'badge-success' : selectedApp.verificationStatus === 'REJECTED' ? 'badge-danger' : 'badge-warning'}`}>
                          {selectedApp.verificationStatus}
                        </span>
                      </p>
                      {selectedApp.rejectionReason && (
                        <p style={{ color: 'var(--text-danger)' }}>
                          <strong>Previous Rejection Reason:</strong> {selectedApp.rejectionReason}
                        </p>
                      )}
                    </div>

                    {selectedApp.verificationStatus === 'PENDING' && (
                      <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                        <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                          <label className="form-label">Rejection Reason * (Required only if rejecting)</label>
                          <textarea 
                            className="form-control" 
                            style={{ minHeight: '60px' }} 
                            placeholder="Enter the reason why this application is being rejected..." 
                            value={rejectionReason} 
                            onChange={(e) => setRejectionReason(e.target.value)}
                          />
                        </div>

                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                          <button 
                            className="btn btn-danger" 
                            style={{ backgroundColor: 'var(--text-danger)' }}
                            onClick={() => handleRejectApp(selectedApp.id)}
                          >
                            Reject Application
                          </button>
                          <button 
                            className="btn btn-primary"
                            onClick={() => handleApproveApp(selectedApp.id)}
                          >
                            Approve & Make Seller
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==========================================
            TAB: CATEGORIES
            ========================================== */}
        {activeTab === 'categories' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1.5rem' }}>
              <button className="btn btn-primary" onClick={() => { setEditingCategory(null); setCatName(''); setCatDesc(''); setIsCatModalOpen(true); }}>
                <PlusCircle size={16} /> Create Category
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
              {categories.map(cat => (
                <div key={cat.id} className="glass-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>{cat.name}</h3>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button className="btn btn-secondary" style={{ padding: '0.3rem 0.6rem' }} onClick={() => { setEditingCategory(cat); setCatName(cat.name); setCatDesc(cat.description || ''); setIsCatModalOpen(true); }}>
                        Edit
                      </button>
                      <button className="btn btn-primary" style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }} onClick={() => { setSelectedParentCatId(cat.id); setIsSubModalOpen(true); }}>
                        + Sub
                      </button>
                    </div>
                  </div>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1rem' }}>{cat.description || 'No description provided.'}</p>
                  
                  <h4 style={{ fontSize: '0.9rem', color: 'var(--primary-accent)', marginBottom: '0.5rem' }}>Subcategories</h4>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {cat.subcategories && cat.subcategories.map(sub => (
                      <span key={sub.id} style={{ backgroundColor: '#1f2937', color: '#ffffff', border: '1px solid var(--border-color)', padding: '0.25rem 0.6rem', borderRadius: '20px', fontSize: '0.8rem' }}>
                        {sub.name}
                      </span>
                    ))}
                    {(!cat.subcategories || cat.subcategories.length === 0) && (
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>No subcategories registered</span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Category creation modal */}
            {isCatModalOpen && (
              <div className="modal-backdrop" style={{ display: 'flex' }}>
                <form className="modal-content" style={{ maxWidth: '450px' }} onSubmit={handleCategorySubmit}>
                  <div className="modal-header">
                    <h2>{editingCategory ? 'Modify Category' : 'Create New Category'}</h2>
                    <button type="button" style={{ background: 'none', border: 'none', color: '#fff', fontSize: '1.5rem', cursor: 'pointer' }} onClick={() => setIsCatModalOpen(false)}>&times;</button>
                  </div>
                  <div className="modal-body">
                    <div className="form-group">
                      <label className="form-label">Category Name</label>
                      <input type="text" className="form-control" value={catName} onChange={(e) => setCatName(e.target.value)} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Description</label>
                      <textarea className="form-control" style={{ minHeight: '80px' }} value={catDesc} onChange={(e) => setCatDesc(e.target.value)} />
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button type="submit" className="btn btn-primary">Save Category</button>
                  </div>
                </form>
              </div>
            )}

            {/* Subcategory creation modal */}
            {isSubModalOpen && (
              <div className="modal-backdrop" style={{ display: 'flex' }}>
                <form className="modal-content" style={{ maxWidth: '450px' }} onSubmit={handleSubcategorySubmit}>
                  <div className="modal-header">
                    <h2>Create Subcategory</h2>
                    <button type="button" style={{ background: 'none', border: 'none', color: '#fff', fontSize: '1.5rem', cursor: 'pointer' }} onClick={() => setIsSubModalOpen(false)}>&times;</button>
                  </div>
                  <div className="modal-body">
                    <div className="form-group">
                      <label className="form-label">Subcategory Name</label>
                      <input type="text" className="form-control" value={subName} onChange={(e) => setSubName(e.target.value)} required />
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button type="submit" className="btn btn-primary">Save Subcategory</button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* ==========================================
            TAB: PRODUCTS
            ========================================== */}
        {activeTab === 'products' && (
          <div>
            <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
              <input 
                type="text" 
                className="form-control" 
                placeholder="Search products by title or brand..." 
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
              />
              <select className="form-control" style={{ width: '200px' }} value={productStatusFilter} onChange={(e) => setProductStatusFilter(e.target.value)}>
                <option value="">All Statuses</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            </div>

            <div className="glass-card">
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Product ID</th>
                      <th>Product Name</th>
                      <th>Brand</th>
                      <th>Selling Price</th>
                      <th>Inventory Stock</th>
                      <th>Category</th>
                      <th>Seller</th>
                      <th>Moderation</th>
                      <th>Status Switch</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map(p => (
                      <tr key={p.id}>
                        <td>#{p.id}</td>
                        <td style={{ fontWeight: 500 }}>{p.name}</td>
                        <td>{p.brand}</td>
                        <td style={{ fontWeight: 'bold' }}>₹{p.discountPrice ?? p.price}</td>
                        <td>{p.inventory?.stock} units</td>
                        <td>{p.subcategory?.category?.name} &rarr; {p.subcategory?.name}</td>
                        <td>{p.seller?.businessName}</td>
                        <td>
                          <span className={`badge ${p.status === 'ACTIVE' ? 'badge-success' : 'badge-danger'}`}>
                            {p.status}
                          </span>
                        </td>
                        <td>
                          <button 
                            className={`btn ${p.status === 'ACTIVE' ? 'btn-secondary' : 'btn-primary'}`} 
                            style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                            onClick={() => handleProductStatusToggle(p.id, p.status)}
                          >
                            {p.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==========================================
            TAB: ORDERS
            ========================================== */}
        {activeTab === 'orders' && (
          <div>
            <div style={{ marginBottom: '1.5rem' }}>
              <select className="form-control" style={{ width: '200px' }} value={orderStatusFilter} onChange={(e) => setOrderStatusFilter(e.target.value)}>
                <option value="">All Statuses</option>
                <option value="PENDING">PENDING</option>
                <option value="CONFIRMED">CONFIRMED</option>
                <option value="PROCESSING">PROCESSING</option>
                <option value="SHIPPED">SHIPPED</option>
                <option value="DELIVERED">DELIVERED</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </div>

            <div className="glass-card">
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Order Date</th>
                      <th>Customer Profile</th>
                      <th>Items Ordered</th>
                      <th>Grand Total</th>
                      <th>Payment Status</th>
                      <th>Order Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map(o => (
                      <tr key={o.id}>
                        <td style={{ fontWeight: 500 }}>Order #{o.id}</td>
                        <td>{new Date(o.createdAt).toLocaleDateString()}</td>
                        <td>
                          <div>{o.user?.farmerProfile?.name || 'Farmer Client'}</div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{o.user.email}</div>
                        </td>
                        <td>
                          {o.items.map(item => (
                            <div key={item.id} style={{ fontSize: '0.85rem' }}>
                              - {item.product.name} (x{item.quantity})
                            </div>
                          ))}
                        </td>
                        <td style={{ fontWeight: 'bold', color: 'var(--primary-accent)' }}>₹{o.totalAmount}</td>
                        <td><span className="badge badge-success">{o.paymentStatus}</span></td>
                        <td><span className="badge badge-success">{o.status}</span></td>
                        <td>
                          <button className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', display: 'flex', gap: '0.25rem' }} onClick={() => setSelectedOrder(o)}>
                            <Eye size={12} /> View Full
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Order details modal */}
            {selectedOrder && (
              <div className="modal-backdrop" style={{ display: 'flex' }}>
                <div className="modal-content" style={{ maxWidth: '600px' }}>
                  <div className="modal-header">
                    <h2>Order Summary #{selectedOrder.id}</h2>
                    <button style={{ background: 'none', border: 'none', color: '#fff', fontSize: '1.5rem', cursor: 'pointer' }} onClick={() => setSelectedOrder(null)}>&times;</button>
                  </div>
                  <div className="modal-body">
                    <p><strong>Customer Name:</strong> {selectedOrder.user?.farmerProfile?.name}</p>
                    <p><strong>Contact Email:</strong> {selectedOrder.user.email}</p>
                    <p><strong>Contact Phone:</strong> {selectedOrder.user?.farmerProfile?.phoneNumber}</p>
                    <p><strong>Delivery Coordinates:</strong> {selectedOrder.user?.addresses?.[0] ? `${selectedOrder.user.addresses[0].street}, ${selectedOrder.user.addresses[0].city}` : 'No address coordinates profile'}</p>
                    <p><strong>Payment Status:</strong> {selectedOrder.paymentStatus}</p>
                    <p><strong>Order status:</strong> {selectedOrder.status}</p>

                    <h3 style={{ fontSize: '1rem', marginTop: '1.5rem', marginBottom: '0.5rem' }}>Ordered Products</h3>
                    <div style={{ border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.5rem' }}>
                      {selectedOrder.items.map(item => (
                        <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '0.25rem' }}>
                          <span>{item.product.name} (x{item.quantity})</span>
                          <span>₹{item.priceAtPurchase * item.quantity}</span>
                        </div>
                      ))}
                      <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-color)', marginTop: '0.5rem', paddingTop: '0.5rem', fontWeight: 'bold' }}>
                        <span>Grand Total:</span>
                        <span>₹{selectedOrder.totalAmount}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==========================================
            TAB: INVENTORY
            ========================================== */}
        {activeTab === 'inventory' && (
          <div>
            <div className="glass-card">
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Seller Profile</th>
                      <th>Category</th>
                      <th>Current Stock</th>
                      <th>Status Pill</th>
                      <th>Availability</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inventory.map(item => {
                      const isLow = item.stock > 0 && item.stock <= 10;
                      const isOut = item.stock === 0;

                      return (
                        <tr key={item.id}>
                          <td style={{ fontWeight: 500 }}>{item.product?.name}</td>
                          <td>{item.product?.seller?.businessName}</td>
                          <td>{item.product?.subcategory?.category?.name} &rarr; {item.product?.subcategory?.name}</td>
                          <td>
                            <span style={{ fontWeight: 'bold', color: isLow ? '#f59e0b' : isOut ? '#ef4444' : 'inherit' }}>
                              {item.stock} {item.product?.unit}s
                            </span>
                          </td>
                          <td>
                            {isOut ? (
                              <span className="badge badge-danger" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                <XCircle size={10} /> OUT OF STOCK
                              </span>
                            ) : isLow ? (
                              <span className="badge badge-warning" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', backgroundColor: '#f59e0b', borderColor: '#f59e0b' }}>
                                <AlertTriangle size={10} /> LOW STOCK
                              </span>
                            ) : (
                              <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                <CheckCircle size={10} /> IN STOCK
                              </span>
                            )}
                          </td>
                          <td>
                            <span style={{ color: item.product?.availability ? 'var(--text-success)' : 'var(--text-danger)', fontWeight: 'bold' }}>
                              {item.product?.availability ? 'Available' : 'Unavailable'}
                            </span>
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
      </main>

      {/* Centered Add Seller Modal Popup */}
      {isCreateSellerModalOpen && (
        <div className="modal-backdrop" onClick={handleCloseCreateSellerModal}>
          <div className="modal-content" style={{ maxWidth: '650px', width: '90%' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Register & Approve New Seller</h2>
              <button 
                style={{ background: 'none', border: 'none', color: '#fff', fontSize: '1.5rem', cursor: 'pointer' }} 
                onClick={handleCloseCreateSellerModal}
              >
                &times;
              </button>
            </div>
            <div className="modal-body" style={{ color: 'var(--text-primary)' }}>
              {csSuccessDetails ? (
                <div style={{ padding: '1.5rem', backgroundColor: '#ecfdf5', borderRadius: '8px', border: '1px solid #10b981', marginBottom: '1rem', textAlign: 'center' }}>
                  <h3 style={{ color: '#065f46', marginBottom: '0.5rem' }}>🎉 Seller Account Created Successfully!</h3>
                  <p style={{ color: '#047857', fontSize: '0.9rem', marginBottom: '1rem' }}>
                    Give these login credentials to the farmer/business owner:
                  </p>
                  <div style={{ backgroundColor: '#ffffff', padding: '1rem', borderRadius: '6px', border: '1px solid #34d399', display: 'inline-block', textAlign: 'left' }}>
                    <p style={{ margin: '0.25rem 0', color: '#111' }}><strong>Username/Email:</strong> {csSuccessDetails.email}</p>
                    <p style={{ margin: '0.25rem 0', color: '#111' }}><strong>Password:</strong> {csSuccessDetails.password}</p>
                  </div>
                  <button 
                    className="btn btn-primary" 
                    style={{ marginTop: '1.5rem', display: 'block', marginLeft: 'auto', marginRight: 'auto' }}
                    onClick={() => {
                      resetCreateSellerForm();
                      setIsCreateSellerModalOpen(false);
                    }}
                  >
                    Close Window
                  </button>
                </div>
              ) : (
                <form onSubmit={handleCreateSeller}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div className="form-group">
                      <label className="form-label">Seller / Owner Name *</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        required 
                        value={csName} 
                        onChange={(e) => setCsName(e.target.value)} 
                        placeholder="e.g. Rajesh Kumar"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Shop / Business Name *</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        required 
                        value={csShopName} 
                        onChange={(e) => setCsShopName(e.target.value)} 
                        placeholder="e.g. Kisan Agro Center"
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div className="form-group">
                      <label className="form-label">Email Address *</label>
                      <input 
                        type="email" 
                        className="form-control" 
                        required 
                        value={csEmail} 
                        onChange={(e) => setCsEmail(e.target.value)} 
                        placeholder="e.g. rajesh@gmail.com"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Mobile Number *</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        maxLength={10} 
                        required 
                        value={csMobile} 
                        onChange={(e) => setCsMobile(e.target.value)} 
                        placeholder="10-digit number"
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div className="form-group">
                      <label className="form-label">Business Type *</label>
                      <select 
                        className="form-control" 
                        value={csType} 
                        onChange={(e) => setCsType(e.target.value)}
                      >
                        <option value="Individual">Individual</option>
                        <option value="Partnership">Partnership</option>
                        <option value="Proprietorship">Proprietorship</option>
                        <option value="Farmer Producer Organization">Farmer Producer Organization</option>
                        <option value="Corporate Entity">Corporate Entity</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">GSTIN (Optional)</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        value={csGstin} 
                        onChange={(e) => setCsGstin(e.target.value)} 
                        placeholder="15-digit GSTIN"
                      />
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: '1rem' }}>
                    <label className="form-label">Description / About Shop</label>
                    <textarea 
                      className="form-control" 
                      style={{ minHeight: '50px' }}
                      value={csDescription} 
                      onChange={(e) => setCsDescription(e.target.value)} 
                      placeholder="Briefly describe what this shop sells..."
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 0.8fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div className="form-group">
                      <label className="form-label">Village / Town / City *</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        required 
                        value={csCity} 
                        onChange={(e) => setCsCity(e.target.value)} 
                        placeholder="Village/City"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">District</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        value={csDistrict} 
                        onChange={(e) => setCsDistrict(e.target.value)} 
                        placeholder="District"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">PIN Code *</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        maxLength={6} 
                        required 
                        value={csPin} 
                        onChange={(e) => setCsPin(e.target.value)} 
                        placeholder="6-digit PIN"
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div className="form-group">
                      <label className="form-label">State *</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        required 
                        value={csState} 
                        onChange={(e) => setCsState(e.target.value)} 
                        placeholder="State"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Temporary Password (Optional)</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        value={csPassword} 
                        onChange={(e) => setCsPassword(e.target.value)} 
                        placeholder="Defaults to Kisan@123"
                      />
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                    <label className="form-label">Full Street Address *</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      required 
                      value={csAddress} 
                      onChange={(e) => setCsAddress(e.target.value)} 
                      placeholder="Complete physical shop address"
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                    <button 
                      type="button" 
                      className="btn btn-secondary" 
                      onClick={handleCloseCreateSellerModal}
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      className="btn btn-primary"
                      disabled={csLoading}
                    >
                      {csLoading ? 'Creating...' : 'Create & Approve Seller'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
