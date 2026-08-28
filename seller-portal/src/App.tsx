import { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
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
  Plus
} from 'lucide-react';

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
  images?: { imageUrl: string }[];
  inventory?: { stock: number };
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

const API_BASE_URL = 'http://localhost:5000/api';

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
  const [prodName, setProdName] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodBrand, setProdBrand] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodDiscount, setProdDiscount] = useState('');
  const [prodUnit, setProdUnit] = useState('Packet');
  const [prodStock, setProdStock] = useState('50');
  const [prodImageUrl, setProdImageUrl] = useState('');
  const [prodSpecs, setProdSpecs] = useState('');
  const [selectedCatId, setSelectedCatId] = useState('');
  const [selectedSubId, setSelectedSubId] = useState('');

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
        setUserProfile(json.data.user);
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
      if (userProfile?.sellerProfile) {
        const prodRes = await fetch(`${API_BASE_URL}/products?sellerId=${userProfile.sellerProfile.id}`);
        const prodJson = await prodRes.json();
        if (prodJson.status === 'success') {
          setProducts(prodJson.data.products);
        }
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
        : { email, password, role: 'SELLER', businessName, phoneNumber, address };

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
        if (json.data.user.role !== 'SELLER') {
          setAuthError('Unauthorized: Access restricted to Sellers only');
          setAuthLoading(false);
          return;
        }
        localStorage.setItem('seller_token', json.data.token);
        setToken(json.data.token);
        setUserProfile(json.data.user);
      } else {
        setIsLogin(true);
        setPassword('');
        setAuthError('Registration successful! Please login with your new credentials.');
      }
    } catch (err) {
      console.error('Auth request failed:', err);
      setAuthError('Backend connection error: The server is offline.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Add/Edit Product Submission
  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatalogError(null);

    const body: any = {
      name: prodName,
      description: prodDesc,
      brand: prodBrand,
      price: parseFloat(prodPrice),
      unit: prodUnit,
      specifications: prodSpecs || undefined,
    };

    if (prodDiscount) {
      body.discountPrice = parseFloat(prodDiscount);
    }
    
    if (prodImageUrl) {
      body.imageUrl = prodImageUrl;
    }

    try {
      let response;
      if (editingProduct) {
        // Edit flow
        response = await fetch(`${API_BASE_URL}/products/${editingProduct.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(body),
        });
      } else {
        // Add flow
        body.subcategoryId = parseInt(selectedSubId);
        body.stock = parseInt(prodStock);
        response = await fetch(`${API_BASE_URL}/products`, {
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
        if (json.errors) {
          const firstErrorPath = Object.keys(json.errors)[0];
          const errorMsg = json.errors[firstErrorPath]?._errors?.[0] || 'Validation failed';
          alert(`Error: ${firstErrorPath} - ${errorMsg}`);
        } else {
          alert(`Error: ${json.message || 'Operation failed'}`);
        }
        return;
      }

      setIsModalOpen(false);
      resetProductForm();
      fetchCatalog();
    } catch (err) {
      console.error('Product save failed:', err);
      alert('Network error. Failed to save product details.');
    }
  };

  const resetProductForm = () => {
    setEditingProduct(null);
    setProdName('');
    setProdDesc('');
    setProdBrand('');
    setProdPrice('');
    setProdDiscount('');
    setProdUnit('Packet');
    setProdStock('50');
    setProdImageUrl('');
    setProdSpecs('');
    setSelectedCatId('');
    setSelectedSubId('');
  };

  const handleEditClick = (p: Product) => {
    setEditingProduct(p);
    setProdName(p.name);
    setProdDesc(p.description);
    setProdBrand(p.brand);
    setProdPrice(p.price.toString());
    setProdDiscount(p.discountPrice ? p.discountPrice.toString() : '');
    setProdUnit(p.unit);
    setProdImageUrl(p.images?.[0]?.imageUrl || '');
    setProdSpecs(p.specifications || '');
    setIsModalOpen(true);
  };

  const handleDeleteProduct = async (id: number) => {
    if (!confirm('Are you sure you want to deactivate this product from the catalog?')) return;
    try {
      const response = await fetch(`${API_BASE_URL}/products/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.ok) {
        fetchCatalog();
      } else {
        const json = await response.json();
        alert(json.message || 'Deactivation failed.');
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
  const activeSubcategories = categories.find(c => c.id === parseInt(selectedCatId))?.subcategories || [];

  // 1. Render Unauthenticated Login/Register Screen
  if (!token || !userProfile) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', justifyContent: 'center', alignItems: 'center', padding: '1rem' }}>
        <div className="glass-card" style={{ width: '100%', maxWidth: '440px', padding: '2.5rem 2rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>KisanKart</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
              {isLogin ? 'Seller Portal Sign In' : 'Register a New Seller Account'}
            </p>
          </div>

          {authError && (
            <div style={{ 
              backgroundColor: authError.includes('successful') ? 'rgba(52, 211, 153, 0.15)' : 'rgba(248, 113, 113, 0.15)',
              border: `1px solid ${authError.includes('successful') ? 'var(--text-success)' : 'var(--text-danger)'}`,
              color: authError.includes('successful') ? 'var(--text-success)' : 'var(--text-danger)',
              padding: '0.75rem 1rem', 
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.85rem',
              marginBottom: '1.25rem',
              lineHeight: 1.4
            }}>
              {authError}
            </div>
          )}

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

            <div className="form-group" style={{ marginBottom: '1.75rem' }}>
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
                setAuthError(null);
              }}
            >
              {isLogin ? 'Register Here' : 'Sign In Here'}
            </a>
          </div>
        </div>
      </div>
    );
  }

  // 2. Render Authenticated Dashboard Screen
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
          <li className={`sidebar-item ${activeTab === 'products' ? 'active' : ''}`}>
            <a href="#products" onClick={() => { setActiveTab('products'); resetProductForm(); }}>
              <Package size={20} /> Products
            </a>
          </li>
          <li className={`sidebar-item ${activeTab === 'inventory' ? 'active' : ''}`}>
            <a href="#inventory" onClick={() => setActiveTab('inventory')}>
              <ShoppingBag size={20} /> Inventory
            </a>
          </li>
          <li className={`sidebar-item ${activeTab === 'orders' ? 'active' : ''}`}>
            <a href="#orders" onClick={() => setActiveTab('orders')}>
              <ShoppingBag size={20} /> Orders
            </a>
          </li>
        </ul>

        <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
          <button className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center' }} onClick={handleLogout}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </aside>

      {/* Main Panel */}
      <main className="main-content">
        <header className="header">
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700 }}>
              {userProfile.sellerProfile?.businessName || 'GreenEarth Organics'}
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Welcome, {userProfile.email} | Address: {userProfile.sellerProfile?.address}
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

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div>
            {/* Quick Stats Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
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

            {/* Quick overview of inventory */}
            <div className="glass-card">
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

            {/* Product Add/Edit Modal */}
            {isModalOpen && (
              <div style={{ 
                position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
                backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', 
                justifyContent: 'center', alignItems: 'center', zIndex: 100,
                padding: '1rem'
              }}>
                <div className="glass-card" style={{ width: '100%', maxWidth: '580px', maxHeight: '90vh', overflowY: 'auto' }}>
                  <h3 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>
                    {editingProduct ? 'Edit Product Parameters' : 'Create New Agriculture Product'}
                  </h3>

                  <form onSubmit={handleProductSubmit}>
                    {!editingProduct && (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div className="form-group">
                          <label className="form-label">Category</label>
                          <select className="form-control" value={selectedCatId} onChange={(e) => { setSelectedCatId(e.target.value); setSelectedSubId(''); }} required>
                            <option value="">Select Category</option>
                            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                          </select>
                        </div>
                        <div className="form-group">
                          <label className="form-label">Subcategory</label>
                          <select className="form-control" value={selectedSubId} onChange={(e) => setSelectedSubId(e.target.value)} required disabled={!selectedCatId}>
                            <option value="">Select Subcategory</option>
                            {activeSubcategories.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                          </select>
                        </div>
                      </div>
                    )}

                    <div className="form-group">
                      <label className="form-label">Product Name</label>
                      <input type="text" className="form-control" value={prodName} onChange={e => setProdName(e.target.value)} placeholder="e.g. Hybrid Cabbage Seeds" required />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Description</label>
                      <textarea className="form-control" style={{ minHeight: '80px' }} value={prodDesc} onChange={e => setProdDesc(e.target.value)} placeholder="Product crop specifications..." required />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div className="form-group">
                        <label className="form-label">Brand</label>
                        <input type="text" className="form-control" value={prodBrand} onChange={e => setProdBrand(e.target.value)} placeholder="e.g. Mahyco" required />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Unit</label>
                        <input type="text" className="form-control" value={prodUnit} onChange={e => setProdUnit(e.target.value)} placeholder="e.g. Packet (100g) or Bag" required />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                      <div className="form-group">
                        <label className="form-label">Standard Price (₹)</label>
                        <input type="number" step="0.01" className="form-control" value={prodPrice} onChange={e => setProdPrice(e.target.value)} required />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Discount Price (₹)</label>
                        <input type="number" step="0.01" className="form-control" value={prodDiscount} onChange={e => setProdDiscount(e.target.value)} placeholder="optional" />
                      </div>
                      {!editingProduct && (
                        <div className="form-group">
                          <label className="form-label">Initial Stock</label>
                          <input type="number" className="form-control" value={prodStock} onChange={e => setProdStock(e.target.value)} required />
                        </div>
                      )}
                    </div>

                    <div className="form-group">
                      <label className="form-label">Image URL</label>
                      <input type="url" className="form-control" value={prodImageUrl} onChange={e => setProdImageUrl(e.target.value)} placeholder="http://images..." />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Specifications (JSON or text)</label>
                      <input type="text" className="form-control" value={prodSpecs} onChange={e => setProdSpecs(e.target.value)} placeholder="Germination rate, purity..." />
                    </div>

                    <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem', justifyContent: 'flex-end' }}>
                      <button type="button" className="btn btn-secondary" onClick={() => { setIsModalOpen(false); resetProductForm(); }}>Cancel</button>
                      <button type="submit" className="btn btn-primary">Save Product</button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Products Table */}
            <div className="glass-card">
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Product Name</th>
                      <th>Brand</th>
                      <th>Price</th>
                      <th>Unit</th>
                      <th>Category Path</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map(p => (
                      <tr key={p.id}>
                        <td style={{ fontWeight: 500 }}>{p.name}</td>
                        <td>{p.brand}</td>
                        <td>
                          {p.discountPrice ? (
                            <>
                              <span style={{ color: 'var(--primary-accent)', fontWeight: 'bold' }}>₹{p.discountPrice}</span>
                              <span style={{ textDecoration: 'line-through', color: 'var(--text-muted)', fontSize: '0.8rem', marginLeft: '0.5rem' }}>₹{p.price}</span>
                            </>
                          ) : (
                            <span>₹{p.price}</span>
                          )}
                        </td>
                        <td>{p.unit}</td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          {p.subcategory?.category?.name} &rarr; {p.subcategory?.name}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button className="btn btn-secondary" style={{ padding: '0.4rem', borderRadius: '4px' }} onClick={() => handleEditClick(p)}>
                              <Edit size={14} />
                            </button>
                            <button className="btn btn-secondary" style={{ padding: '0.4rem', borderRadius: '4px', color: 'var(--text-danger)' }} onClick={() => handleDeleteProduct(p.id)}>
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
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
                <table>
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Date</th>
                      <th>Customer Details</th>
                      <th>Ordered Items</th>
                      <th>Total Amount</th>
                      <th>Current Status</th>
                      <th>Update Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map(order => (
                      <tr key={order.id}>
                        <td style={{ fontWeight: 500 }}>Order #{order.id}</td>
                        <td>{new Date(order.createdAt).toLocaleDateString()}</td>
                        <td>
                          <div><strong>Name:</strong> {order.user?.farmerProfile?.name}</div>
                          <div><strong>Phone:</strong> {order.user?.farmerProfile?.phoneNumber}</div>
                          <div>
                            <strong>Address:</strong> {order.user?.addresses?.[0] 
                              ? `${order.user.addresses[0].street}, ${order.user.addresses[0].city}` 
                              : 'Default Profile Address'}
                          </div>
                        </td>
                        <td>
                          {order.items.map((item: any) => (
                            <div key={item.id} style={{ fontSize: '0.85rem' }}>
                              - {item.product.name} (x{item.quantity})
                            </div>
                          ))}
                        </td>
                        <td style={{ fontWeight: 'bold', color: 'var(--primary-accent)' }}>
                          ₹{order.items.reduce((sum: number, item: any) => sum + (item.priceAtPurchase * item.quantity), 0)}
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
                    ))}
                    {orders.length === 0 && (
                      <tr>
                        <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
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
      </main>
    </div>
  );
}

export default App;
