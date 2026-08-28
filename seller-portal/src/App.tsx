import { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Package, 
  ShoppingBag, 
  FileText, 
  User, 
  PlusCircle, 
  CheckCircle,
  TrendingUp,
  AlertTriangle,
  LogOut,
  Mail,
  Lock,
  Store,
  Phone,
  MapPin,
  Loader
} from 'lucide-react';

interface MockProduct {
  id: number;
  name: string;
  category: string;
  price: number;
  stock: number;
  status: 'Active' | 'Inactive';
}

const API_BASE_URL = 'http://localhost:5000/api';

function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem('seller_token'));
  const [userProfile, setUserProfile] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Auth Form states
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [address, setAddress] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const mockProducts: MockProduct[] = [
    { id: 1, name: 'Pusa Ruby Hybrid Tomato Seeds', category: 'Seeds', price: 199, stock: 120, status: 'Active' },
    { id: 2, name: 'Premium Organic Vermicompost', category: 'Fertilizers', price: 399, stock: 50, status: 'Active' },
    { id: 3, name: '2-in-1 Battery & Manual Sprayer', category: 'Farming Tools', price: 2850, stock: 15, status: 'Active' },
    { id: 4, name: 'Standard Gravity Drip Irrigation Kit', category: 'Irrigation Equipment', price: 3999, stock: 8, status: 'Active' },
  ];

  // Verify token on mount and fetch details
  useEffect(() => {
    if (token) {
      fetchProfile();
    }
  }, [token]);

  const fetchProfile = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`,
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
      setAuthError('Backend server is offline or unreachable. Please run the backend service.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('seller_token');
    setToken(null);
    setUserProfile(null);
    setAuthError(null);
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
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      const json = await response.json();

      if (!response.ok) {
        // Handle validation or validation errors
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
        // After registration, auto toggle to login form
        setIsLogin(true);
        setPassword('');
        setAuthError('Registration successful! Please login with your new account credentials.');
      }
    } catch (err) {
      console.error('Auth request failed:', err);
      setAuthError('Backend connection error: The server is offline or unreachable. Ensure the backend server runs on port 5000.');
    } finally {
      setAuthLoading(false);
    }
  };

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
            <a href="#products" onClick={() => setActiveTab('products')}>
              <Package size={20} /> Products
            </a>
          </li>
          <li className={`sidebar-item ${activeTab === 'orders' ? 'active' : ''}`}>
            <a href="#orders" onClick={() => setActiveTab('orders')}>
              <ShoppingBag size={20} /> Orders
            </a>
          </li>
          <li className={`sidebar-item ${activeTab === 'verification' ? 'active' : ''}`}>
            <a href="#verification" onClick={() => setActiveTab('verification')}>
              <FileText size={20} /> Verification
            </a>
          </li>
          <li className={`sidebar-item ${activeTab === 'profile' ? 'active' : ''}`}>
            <a href="#profile" onClick={() => setActiveTab('profile')}>
              <User size={20} /> Business Profile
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
              Welcome, {userProfile.email}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span className="badge badge-success" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <CheckCircle size={12} /> Approved Seller
            </span>
          </div>
        </header>

        {activeTab === 'dashboard' && (
          <div>
            {/* Quick Stats Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
              <div className="glass-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                  <span>Total Revenue</span>
                  <TrendingUp size={20} style={{ color: 'var(--text-success)' }} />
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 700, margin: '0.5rem 0' }}>₹14,890</div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-success)' }}>+12% from last month</span>
              </div>

              <div className="glass-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                  <span>Active Products</span>
                  <Package size={20} style={{ color: 'var(--primary-accent)' }} />
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 700, margin: '0.5rem 0' }}>4</div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>In 4 categories</span>
              </div>

              <div className="glass-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                  <span>Orders Received</span>
                  <ShoppingBag size={20} style={{ color: 'var(--text-warning)' }} />
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 700, margin: '0.5rem 0' }}>12</div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-success)' }}>2 pending fulfillment</span>
              </div>

              <div className="glass-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                  <span>Low Stock Items</span>
                  <AlertTriangle size={20} style={{ color: 'var(--text-danger)' }} />
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 700, margin: '0.5rem 0' }}>1</div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-danger)' }}>Drip Irrigation Kit</span>
              </div>
            </div>

            {/* Inventory Overview */}
            <div className="glass-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h2 style={{ fontSize: '1.25rem' }}>Product Inventory Summary</h2>
                <button className="btn btn-primary">
                  <PlusCircle size={18} /> Add New Product
                </button>
              </div>

              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Product Name</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Stock Quantity</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mockProducts.map((p) => (
                      <tr key={p.id}>
                        <td style={{ fontWeight: 500 }}>{p.name}</td>
                        <td>{p.category}</td>
                        <td>₹{p.price.toLocaleString('en-IN')}</td>
                        <td>
                          <span style={{ color: p.stock <= 10 ? 'var(--text-danger)' : 'inherit' }}>
                            {p.stock} units
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${p.status === 'Active' ? 'badge-success' : 'badge-warning'}`}>
                            {p.status}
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

        {activeTab !== 'dashboard' && (
          <div className="glass-card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
            <Package size={48} style={{ color: 'var(--text-muted)', marginBottom: '1rem' }} />
            <h3>Module Work-in-Progress</h3>
            <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
              The {activeTab.toUpperCase()} dashboard component is registered and will be integrated with full API controllers in the next phase.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
