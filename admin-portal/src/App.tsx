import { useState } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Store, 
  ShieldCheck, 
  ShoppingBag, 
  Bell, 
  Check, 
  X, 
  LogOut
} from 'lucide-react';

interface SellerRequest {
  id: number;
  businessName: string;
  ownerName: string;
  phoneNumber: string;
  submittedAt: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [requests, setRequests] = useState<SellerRequest[]>([
    { id: 1, businessName: 'Hindustan Agro Traders', ownerName: 'Aman Sharma', phoneNumber: '9888877777', submittedAt: '2026-08-27', status: 'Pending' },
    { id: 2, businessName: 'Sai Fertilizers & Seeds', ownerName: 'Dilip Patil', phoneNumber: '9777766666', submittedAt: '2026-08-28', status: 'Pending' },
    { id: 3, businessName: 'GreenEarth Organics', ownerName: 'Sanjay Deshmukh', phoneNumber: '9876543210', submittedAt: '2026-08-25', status: 'Approved' },
  ]);

  const handleApprove = (id: number) => {
    setRequests(prev => prev.map(req => req.id === id ? { ...req, status: 'Approved' } : req));
  };

  const handleReject = (id: number) => {
    setRequests(prev => prev.map(req => req.id === id ? { ...req, status: 'Rejected' } : req));
  };

  const pendingCount = requests.filter(r => r.status === 'Pending').length;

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
          <button className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center' }}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </aside>

      {/* Main Panel */}
      <main className="main-content">
        <header className="header">
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700 }}>Platform Administrator</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Overall system control, moderation, and auditing</p>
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
