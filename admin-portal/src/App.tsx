import { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Store, 
  ShieldCheck, 
  ShoppingBag, 
  Bell, 
  Check, 
  X, 
  LogOut,
  Mail,
  Lock,
  Loader
} from 'lucide-react';

interface SellerRequest {
  id: number;
  businessName: string;
  ownerName: string;
  phoneNumber: string;
  submittedAt: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

const API_BASE_URL = 'http://localhost:5000/api';

function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem('admin_token'));
  const [userProfile, setUserProfile] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Auth states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [requests, setRequests] = useState<SellerRequest[]>([
    { id: 1, businessName: 'Hindustan Agro Traders', ownerName: 'Aman Sharma', phoneNumber: '9888877777', submittedAt: '2026-08-27', status: 'Pending' },
    { id: 2, businessName: 'Sai Fertilizers & Seeds', ownerName: 'Dilip Patil', phoneNumber: '9777766666', submittedAt: '2026-08-28', status: 'Pending' },
    { id: 3, businessName: 'GreenEarth Organics', ownerName: 'Sanjay Deshmukh', phoneNumber: '9876543210', submittedAt: '2026-08-25', status: 'Approved' },
  ]);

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
    localStorage.removeItem('admin_token');
    setToken(null);
    setUserProfile(null);
    setAuthError(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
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
      setAuthError('Backend connection error: The server is offline or unreachable. Ensure the backend server runs on port 5000.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleApprove = (id: number) => {
    setRequests(prev => prev.map(req => req.id === id ? { ...req, status: 'Approved' } : req));
  };

  const handleReject = (id: number) => {
    setRequests(prev => prev.map(req => req.id === id ? { ...req, status: 'Rejected' } : req));
  };

  const pendingCount = requests.filter(r => r.status === 'Pending').length;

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
          <li className={`sidebar-item ${activeTab === 'users' ? 'active' : ''}`}>
            <a href="#users" onClick={() => setActiveTab('users')}>
              <Users size={20} /> User Accounts
            </a>
          </li>
          <li className={`sidebar-item ${activeTab === 'sellers' ? 'active' : ''}`}>
            <a href="#sellers" onClick={() => setActiveTab('sellers')}>
              <Store size={20} /> Sellers List
            </a>
          </li>
          <li className={`sidebar-item ${activeTab === 'verifications' ? 'active' : ''}`}>
            <a href="#verifications" onClick={() => setActiveTab('verifications')}>
              <ShieldCheck size={20} /> Verifications
              {pendingCount > 0 && (
                <span className="badge badge-warning" style={{ marginLeft: 'auto', borderRadius: '50%' }}>{pendingCount}</span>
              )}
            </a>
          </li>
          <li className={`sidebar-item ${activeTab === 'orders' ? 'active' : ''}`}>
            <a href="#orders" onClick={() => setActiveTab('orders')}>
              <ShoppingBag size={20} /> All Orders
            </a>
          </li>
          <li className={`sidebar-item ${activeTab === 'notifications' ? 'active' : ''}`}>
            <a href="#notifications" onClick={() => setActiveTab('notifications')}>
              <Bell size={20} /> Broadcasts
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

        {activeTab === 'dashboard' && (
          <div>
            {/* Quick Stats Grid */}
            <div className="grid-3">
              <div className="glass-card">
                <span style={{ color: 'var(--text-secondary)' }}>Total Farmers</span>
                <div className="stat-value">1,482</div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-success)' }}>+45 registered this week</span>
              </div>

              <div className="glass-card">
                <span style={{ color: 'var(--text-secondary)' }}>Approved Sellers</span>
                <div className="stat-value">36</div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-warning)' }}>{pendingCount} pending verification</span>
              </div>

              <div className="glass-card">
                <span style={{ color: 'var(--text-secondary)' }}>Total Transaction Vol.</span>
                <div className="stat-value">₹4,89,320</div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-success)' }}>+18.4% growth</span>
              </div>
            </div>

            {/* Pending Seller Verifications */}
            <div className="glass-card">
              <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Pending Seller Verification Requests</h2>
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Business Name</th>
                      <th>Owner Name</th>
                      <th>Phone</th>
                      <th>Submitted Date</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.map((r) => (
                      <tr key={r.id}>
                        <td style={{ fontWeight: 500 }}>{r.businessName}</td>
                        <td>{r.ownerName}</td>
                        <td>{r.phoneNumber}</td>
                        <td>{r.submittedAt}</td>
                        <td>
                          <span className={`badge ${
                            r.status === 'Approved' ? 'badge-success' : 
                            r.status === 'Pending' ? 'badge-warning' : 'badge-danger'
                          }`}>
                            {r.status}
                          </span>
                        </td>
                        <td>
                          {r.status === 'Pending' ? (
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                              <button 
                                className="btn btn-primary" 
                                style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', background: 'var(--primary-light)' }}
                                onClick={() => handleApprove(r.id)}
                              >
                                <Check size={14} /> Approve
                              </button>
                              <button 
                                className="btn btn-secondary" 
                                style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', color: 'var(--text-danger)' }}
                                onClick={() => handleReject(r.id)}
                              >
                                <X size={14} /> Reject
                              </button>
                            </div>
                          ) : (
                            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Action Completed</span>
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

        {activeTab !== 'dashboard' && (
          <div className="glass-card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
            <ShieldCheck size={48} style={{ color: 'var(--text-muted)', marginBottom: '1rem' }} />
            <h3>Module Work-in-Progress</h3>
            <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
              The admin {activeTab.toUpperCase()} dashboard component is registered and will be integrated with database controllers in the next phase.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
