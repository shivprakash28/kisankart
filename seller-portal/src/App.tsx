import { useState } from 'react';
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
  LogOut
} from 'lucide-react';

interface MockProduct {
  id: number;
  name: string;
  category: string;
  price: number;
  stock: number;
  status: 'Active' | 'Inactive';
}

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  
  const mockProducts: MockProduct[] = [
    { id: 1, name: 'Pusa Ruby Hybrid Tomato Seeds', category: 'Seeds', price: 199, stock: 120, status: 'Active' },
    { id: 2, name: 'Premium Organic Vermicompost', category: 'Fertilizers', price: 399, stock: 50, status: 'Active' },
    { id: 3, name: '2-in-1 Battery & Manual Sprayer', category: 'Farming Tools', price: 2850, stock: 15, status: 'Active' },
    { id: 4, name: 'Standard Gravity Drip Irrigation Kit', category: 'Irrigation Equipment', price: 3999, stock: 8, status: 'Active' },
  ];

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
          <button className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center' }}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </aside>

      {/* Main Panel */}
      <main className="main-content">
        <header className="header">
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700 }}>GreenEarth Organics</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Welcome to your KisanKart Seller Dashboard</p>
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
