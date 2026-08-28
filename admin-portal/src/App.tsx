import { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Store, 
  LogOut,
  Mail,
  Lock,
  Loader,
  PlusCircle,
  Edit,
  Trash2,
  Package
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
  seller?: { businessName: string };
  subcategory?: { name: string; category?: { name: string } };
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
  };
}

const API_BASE_URL = 'http://localhost:5000/api';

function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem('admin_token'));
  const [userProfile, setUserProfile] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Platform catalog states
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [platformError, setPlatformError] = useState<string | null>(null);

  // Category Add/Edit Modal state
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // Auth states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    if (token) {
      fetchProfile();
    }
  }, [token]);

  useEffect(() => {
    if (token && userProfile) {
      fetchPlatformData();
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

  const fetchPlatformData = async () => {
    setPlatformError(null);
    try {
      // 1. Fetch Categories
      const catRes = await fetch(`${API_BASE_URL}/categories`);
      const catJson = await catRes.json();
      if (catJson.status === 'success') {
        setCategories(catJson.data.categories);
      }

      // 2. Fetch platform-wide products
      const prodRes = await fetch(`${API_BASE_URL}/products`);
      const prodJson = await prodRes.json();
      if (prodJson.status === 'success') {
        setProducts(prodJson.data.products);
      }

      // 3. Fetch platform-wide inventory
      const invRes = await fetch(`${API_BASE_URL}/inventory`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const invJson = await invRes.json();
      if (invJson.status === 'success') {
        setInventory(invJson.data.inventory);
      }
    } catch (err) {
      console.error('Failed to load platform data:', err);
      setPlatformError('Connection error: Could not load platform catalog data.');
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
        setAuthError(json.message || 'Login failed. Incorrect credentials.');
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

  // Category CRUD
  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let response;
      if (editingCategory) {
        response = await fetch(`${API_BASE_URL}/categories/${editingCategory.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ name: catName, description: catDesc }),
        });
      } else {
        response = await fetch(`${API_BASE_URL}/categories`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ name: catName, description: catDesc }),
        });
      }

      const json = await response.json();
      if (response.ok) {
        setIsCatModalOpen(false);
        setEditingCategory(null);
        setCatName('');
        setCatDesc('');
        fetchPlatformData();
      } else {
        alert(json.message || 'Operation failed');
      }
    } catch (err) {
      console.error('Category save failed:', err);
    }
  };

  const handleEditCatClick = (c: Category) => {
    setEditingCategory(c);
    setCatName(c.name);
    setCatDesc(c.description || '');
    setIsCatModalOpen(true);
  };

  const handleDeleteCategory = async (id: number) => {
    if (!confirm('Are you sure you want to delete this category? All subcategories will be removed!')) return;
    try {
      const response = await fetch(`${API_BASE_URL}/categories/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.ok) {
        fetchPlatformData();
      } else {
        const json = await response.json();
        alert(json.message || 'Deletion failed');
      }
    } catch (err) {
      console.error('Delete category error:', err);
    }
  };

  // Product Moderation (Deactivate Product)
  const handleDeactivateProduct = async (id: number) => {
    if (!confirm('Are you sure you want to deactivate/moderate this product from the platform?')) return;
    try {
      const response = await fetch(`${API_BASE_URL}/products/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.ok) {
        fetchPlatformData();
      } else {
        const json = await response.json();
        alert(json.message || 'Deactivation failed.');
      }
    } catch (err) {
      console.error('Moderate delete failed:', err);
    }
  };

  // 1. Render Unauthenticated Admin Sign In Page
  if (!token || !userProfile) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', justifyContent: 'center', alignItems: 'center', padding: '1rem' }}>
        <div className="glass-card" style={{ width: '100%', maxWidth: '420px', padding: '2.5rem 2rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>KisanKart</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
              Platform Administration Control
            </p>
          </div>

          {authError && (
            <div style={{ 
              backgroundColor: 'rgba(248, 113, 113, 0.15)',
              border: '1px solid var(--text-danger)',
              color: 'var(--text-danger)',
              padding: '0.75rem 1rem', 
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.85rem',
              marginBottom: '1.25rem',
              lineHeight: 1.4
            }}>
              {authError}
            </div>
          )}

          <form onSubmit={handleLoginSubmit}>
            <div className="form-group">
              <label className="form-label">Admin Email Address</label>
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
                'Secure Login'
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 2. Render Authenticated Admin Dashboard Screen
  return (
    <div className="portal-layout">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          KisanKart <span style={{ fontSize: '0.9rem', color: 'var(--primary-glare)' }}>Admin</span>
        </div>
        <ul className="sidebar-menu">
          <li className={`sidebar-item ${activeTab === 'dashboard' ? 'active' : ''}`}>
            <a href="#dashboard" onClick={() => setActiveTab('dashboard')}>
              <LayoutDashboard size={20} /> Dashboard
            </a>
          </li>
          <li className={`sidebar-item ${activeTab === 'categories' ? 'active' : ''}`}>
            <a href="#categories" onClick={() => setActiveTab('categories')}>
              <Store size={20} /> Categories
            </a>
          </li>
          <li className={`sidebar-item ${activeTab === 'products' ? 'active' : ''}`}>
            <a href="#products" onClick={() => setActiveTab('products')}>
              <Package size={20} /> Products Catalog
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
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700 }}>Platform Administrator</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Logged in as: {userProfile.email}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span className="badge badge-info" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              System Status: Optimal
            </span>
          </div>
        </header>

        {platformError && (
          <div style={{ backgroundColor: 'rgba(248, 113, 113, 0.15)', border: '1px solid var(--text-danger)', color: 'var(--text-danger)', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem' }}>
            {platformError}
          </div>
        )}

        {/* Dashboard Panel */}
        {activeTab === 'dashboard' && (
          <div>
            <div className="grid-3">
              <div className="glass-card">
                <span style={{ color: 'var(--text-secondary)' }}>System Categories</span>
                <div className="stat-value">{categories.length}</div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-success)' }}>Active marketplace departments</span>
              </div>

              <div className="glass-card">
                <span style={{ color: 'var(--text-secondary)' }}>Marketplace Products</span>
                <div className="stat-value">{products.length}</div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-success)' }}>Seeded products listed</span>
              </div>

              <div className="glass-card">
                <span style={{ color: 'var(--text-secondary)' }}>Inventory Storage</span>
                <div className="stat-value">
                  {inventory.reduce((sum, item) => sum + item.stock, 0)} units
                </div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-success)' }}>Total global stock count</span>
              </div>
            </div>

            {/* Quick overview of all products and sellers */}
            <div className="glass-card">
              <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Global Stock Auditing</h2>
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Product Name</th>
                      <th>Brand</th>
                      <th>Price</th>
                      <th>Stock Quantity</th>
                      <th>Availability</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inventory.map(item => (
                      <tr key={item.id}>
                        <td style={{ fontWeight: 500 }}>{item.product?.name}</td>
                        <td>{item.product?.brand}</td>
                        <td>₹{item.product?.price}</td>
                        <td>{item.stock} units</td>
                        <td>
                          <span className={`badge ${item.product?.availability ? 'badge-success' : 'badge-danger'}`}>
                            {item.product?.availability ? 'In Stock' : 'Out of Stock'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Categories Management Panel */}
        {activeTab === 'categories' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: '1.25rem' }}>Category Settings</h2>
              <button className="btn btn-primary" onClick={() => { setEditingCategory(null); setCatName(''); setCatDesc(''); setIsCatModalOpen(true); }}>
                <PlusCircle size={18} /> Add Category
              </button>
            </div>

            {isCatModalOpen && (
              <div style={{ 
                position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
                backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', 
                justifyContent: 'center', alignItems: 'center', zIndex: 100
              }}>
                <div className="glass-card" style={{ width: '100%', maxWidth: '480px' }}>
                  <h3 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>
                    {editingCategory ? 'Edit Category Parameters' : 'Add Category'}
                  </h3>
                  <form onSubmit={handleCategorySubmit}>
                    <div className="form-group">
                      <label className="form-label">Category Name</label>
                      <input type="text" className="form-control" value={catName} onChange={e => setCatName(e.target.value)} placeholder="e.g. Bio-fertilizers" required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Description</label>
                      <textarea className="form-control" style={{ minHeight: '80px' }} value={catDesc} onChange={e => setCatDesc(e.target.value)} placeholder="Category descriptions..." />
                    </div>
                    <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', justifyContent: 'flex-end' }}>
                      <button type="button" className="btn btn-secondary" onClick={() => setIsCatModalOpen(false)}>Cancel</button>
                      <button type="submit" className="btn btn-primary">Save Category</button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            <div className="glass-card">
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Category Name</th>
                      <th>Description</th>
                      <th>Subcategories Count</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map(c => (
                      <tr key={c.id}>
                        <td style={{ fontWeight: 500 }}>{c.name}</td>
                        <td>{c.description || 'No description'}</td>
                        <td>{c.subcategories?.length || 0} subcategories</td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button className="btn btn-secondary" style={{ padding: '0.4rem', borderRadius: '4px' }} onClick={() => handleEditCatClick(c)}>
                              <Edit size={14} />
                            </button>
                            <button className="btn btn-secondary" style={{ padding: '0.4rem', borderRadius: '4px', color: 'var(--text-danger)' }} onClick={() => handleDeleteCategory(c.id)}>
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

        {/* Platform Products Catalog Tab */}
        {activeTab === 'products' && (
          <div>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Global Products Catalog</h2>
            <div className="glass-card">
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Product Name</th>
                      <th>Brand</th>
                      <th>Price</th>
                      <th>Seller Account</th>
                      <th>Subcategory Path</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map(p => (
                      <tr key={p.id}>
                        <td style={{ fontWeight: 500 }}>{p.name}</td>
                        <td>{p.brand}</td>
                        <td>₹{p.price}</td>
                        <td style={{ fontWeight: 500, color: 'var(--primary-glare)' }}>{p.seller?.businessName}</td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          {p.subcategory?.category?.name} &rarr; {p.subcategory?.name}
                        </td>
                        <td>
                          <button className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', color: 'var(--text-danger)', display: 'flex', gap: '0.25rem' }} onClick={() => handleDeactivateProduct(p.id)}>
                            <Trash2 size={12} /> Moderate Deactivate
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
      </main>
    </div>
  );
}

export default App;
