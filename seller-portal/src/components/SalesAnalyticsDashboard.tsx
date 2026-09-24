import React, { useState, useEffect, useMemo } from 'react';
import { 
  Calendar, 
  Download, 
  TrendingUp, 
  DollarSign, 
  ShoppingBag, 
  Package, 
  Loader, 
  RefreshCw, 
  AlertCircle,
  FileSpreadsheet,
  Clock,
  ArrowUpRight
} from 'lucide-react';

interface ProductSaleItem {
  productId: number;
  productName: string;
  brand: string | null;
  unitsSold: number;
  orderCount: number;
  revenue: number;
  avgPrice: number;
}

interface DailyTrendItem {
  date: string;
  revenue: number;
  orderCount: number;
  unitsSold: number;
}

interface AnalyticsData {
  dateRange: {
    from: string;
    to: string;
    period: string;
  };
  summary: {
    totalRevenue: number;
    totalOrders: number;
    averageOrderValue: number;
    processingOrders: number;
    totalProductsSold: number;
    totalUnitsSold: number;
  };
  productSales: ProductSaleItem[];
  dailyTrend: DailyTrendItem[];
}

interface SalesAnalyticsDashboardProps {
  token: string | null;
  userProfile: any;
  apiBaseUrl: string;
  onAddProductClick?: () => void;
}

type PeriodType = 'last7days' | 'last30days' | 'last3months' | 'last6months' | 'last1year' | 'custom';

export const SalesAnalyticsDashboard: React.FC<SalesAnalyticsDashboardProps> = ({
  token,
  userProfile,
  apiBaseUrl,
  onAddProductClick
}) => {
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodType>('last7days');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTooltip, setActiveTooltip] = useState<string | null>(null);

  // Initialize custom dates with current month
  useEffect(() => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    setCustomTo(`${yyyy}-${mm}-${dd}`);

    const firstDayOfMonth = `${yyyy}-${mm}-01`;
    setCustomFrom(firstDayOfMonth);
  }, []);

  const fetchAnalytics = async (period: PeriodType = selectedPeriod, from = customFrom, to = customTo) => {
    if (!token) return;
    setLoading(true);
    setError(null);

    try {
      let url = `${apiBaseUrl}/seller/analytics?period=${period}`;
      if (period === 'custom') {
        if (!from || !to) {
          setError('Please select both From and To dates.');
          setLoading(false);
          return;
        }
        if (new Date(from) > new Date(to)) {
          setError('From Date cannot be after To Date.');
          setLoading(false);
          return;
        }
        url = `${apiBaseUrl}/seller/analytics?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&period=custom`;
      }

      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();

      if (res.ok && json.status === 'success') {
        setAnalyticsData(json.data);
      } else {
        setError(json.message || 'Failed to load sales analytics.');
      }
    } catch (err: any) {
      console.error('Fetch analytics error:', err);
      setError('Could not connect to analytics server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchAnalytics(selectedPeriod);
    }
  }, [token, selectedPeriod]);

  // Sort products for Chart 1: Units Sold (highest to lowest)
  const productsByUnitsSold = useMemo(() => {
    if (!analyticsData?.productSales) return [];
    return [...analyticsData.productSales].sort((a, b) => b.unitsSold - a.unitsSold);
  }, [analyticsData]);

  // Sort products for Chart 2: Revenue (highest to lowest)
  const productsByRevenue = useMemo(() => {
    if (!analyticsData?.productSales) return [];
    return [...analyticsData.productSales].sort((a, b) => b.revenue - a.revenue);
  }, [analyticsData]);

  // Format currency in Indian Rupees
  const formatINR = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  // Format compact currency for axis labels (e.g. ₹15k)
  const formatCompactINR = (val: number) => {
    if (val >= 10000000) return `₹${(val / 10000000).toFixed(1)}Cr`;
    if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
    if (val >= 1000) return `₹${(val / 1000).toFixed(1)}k`;
    return `₹${val}`;
  };

  // Format date range display
  const formatDateRangeLabel = () => {
    if (!analyticsData?.dateRange) return 'Loading period...';
    const fromDate = new Date(analyticsData.dateRange.from).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
    const toDate = new Date(analyticsData.dateRange.to).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });

    const periodMap: Record<PeriodType, string> = {
      last7days: 'Last 7 Days',
      last30days: 'Last 30 Days',
      last3months: 'Last 3 Months',
      last6months: 'Last 6 Months',
      last1year: 'Last 1 Year',
      custom: 'Custom Date Range'
    };

    return `${fromDate} – ${toDate} (${periodMap[selectedPeriod] || selectedPeriod})`;
  };

  // Download CSV Sales Report
  const handleDownloadReport = () => {
    if (!analyticsData) return;

    const { dateRange, summary, productSales } = analyticsData;
    const fromFormatted = new Date(dateRange.from).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const toFormatted = new Date(dateRange.to).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const fromISO = new Date(dateRange.from).toISOString().split('T')[0];
    const toISO = new Date(dateRange.to).toISOString().split('T')[0];

    const escapeCSV = (str: string | number | null | undefined) => {
      if (str === null || str === undefined) return '""';
      const s = String(str).replace(/"/g, '""');
      return `"${s}"`;
    };

    const lines: string[] = [];

    // Header & Info
    lines.push('KisanKart Seller Sales Report');
    lines.push(`Seller Name,${escapeCSV(userProfile?.sellerProfile?.businessName || userProfile?.email || 'Registered Seller')}`);
    lines.push(`Seller Email,${escapeCSV(userProfile?.email || 'N/A')}`);
    lines.push(`Report Period,${escapeCSV(`${fromFormatted} to ${toFormatted}`)}`);
    lines.push(`Generated At,${escapeCSV(new Date().toLocaleString('en-IN'))}`);
    lines.push('');

    // Summary Section
    lines.push('--- SALES REPORT SUMMARY ---');
    lines.push('Report From Date,Report To Date,Total Products Sold,Total Units Sold,Total Orders,Total Revenue (INR),Average Order Value (INR),Processing Orders');
    lines.push([
      escapeCSV(fromFormatted),
      escapeCSV(toFormatted),
      summary.totalProductsSold,
      summary.totalUnitsSold,
      summary.totalOrders,
      summary.totalRevenue.toFixed(2),
      summary.averageOrderValue.toFixed(2),
      summary.processingOrders
    ].join(','));
    lines.push('');

    // Product Breakdown Section
    lines.push('--- PRODUCT SALES BREAKDOWN ---');
    lines.push('Product Name,Product ID,Brand,Units Sold,Number of Orders,Revenue (INR),Average Selling Price (INR),Date Range');

    if (productSales && productSales.length > 0) {
      productSales.forEach((p) => {
        lines.push([
          escapeCSV(p.productName),
          p.productId,
          escapeCSV(p.brand || 'N/A'),
          p.unitsSold,
          p.orderCount,
          p.revenue.toFixed(2),
          p.avgPrice.toFixed(2),
          escapeCSV(`${fromFormatted} to ${toFormatted}`)
        ].join(','));
      });
      lines.push('');
      // Total Summary Row
      lines.push([
        escapeCSV('Total'),
        escapeCSV(''),
        escapeCSV(''),
        summary.totalUnitsSold,
        summary.totalOrders,
        summary.totalRevenue.toFixed(2),
        summary.averageOrderValue.toFixed(2),
        escapeCSV(`${fromFormatted} to ${toFormatted}`)
      ].join(','));
    } else {
      lines.push('No product sales recorded for this period,,,,,,,');
    }

    // Prepend UTF-8 BOM for Microsoft Excel compatibility
    const csvContent = '\uFEFF' + lines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `kisankart-sales-report-${fromISO}-to-${toISO}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Helper for quick monthly custom range
  const handleQuickMonthSelect = (monthOffset: number) => {
    const d = new Date();
    d.setMonth(d.getMonth() + monthOffset);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const lastDay = new Date(yyyy, d.getMonth() + 1, 0).getDate();
    const from = `${yyyy}-${mm}-01`;
    const to = `${yyyy}-${mm}-${String(lastDay).padStart(2, '0')}`;
    setCustomFrom(from);
    setCustomTo(to);
    setSelectedPeriod('custom');
    fetchAnalytics('custom', from, to);
  };

  return (
    <div>
      {/* Top Header Row with Actions */}
      <div className="analytics-header-row">
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <TrendingUp size={24} style={{ color: 'var(--primary-accent)' }} />
            Product Sales Analytics & Reporting
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginTop: '0.25rem' }}>
            Real-time sales performance, volume metrics, and financial reporting for your catalog
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          {/* Download Sales Report Button */}
          <button 
            className="btn btn-primary"
            onClick={handleDownloadReport}
            disabled={loading || !analyticsData}
            title="Download CSV sales report for the selected date range"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.1rem' }}
          >
            <Download size={16} /> Download Sales Report
          </button>

          {onAddProductClick && (
            <button className="btn btn-secondary" onClick={onAddProductClick} style={{ padding: '0.6rem 1.1rem' }}>
              <Package size={16} /> Add Product
            </button>
          )}
        </div>
      </div>

      {/* Date Range Selector Bar */}
      <div className="glass-card" style={{ padding: '1rem 1.25rem', marginBottom: '1.75rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Calendar size={18} style={{ color: 'var(--primary-accent)' }} />
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
              Date Range:
            </span>
          </div>

          {/* Preset Buttons */}
          <div className="date-filter-bar">
            <button
              className={`date-preset-btn ${selectedPeriod === 'last7days' ? 'active' : ''}`}
              onClick={() => setSelectedPeriod('last7days')}
            >
              Last 7 Days
            </button>
            <button
              className={`date-preset-btn ${selectedPeriod === 'last30days' ? 'active' : ''}`}
              onClick={() => setSelectedPeriod('last30days')}
            >
              Last 30 Days
            </button>
            <button
              className={`date-preset-btn ${selectedPeriod === 'last3months' ? 'active' : ''}`}
              onClick={() => setSelectedPeriod('last3months')}
            >
              Last 3 Months
            </button>
            <button
              className={`date-preset-btn ${selectedPeriod === 'last6months' ? 'active' : ''}`}
              onClick={() => setSelectedPeriod('last6months')}
            >
              Last 6 Months
            </button>
            <button
              className={`date-preset-btn ${selectedPeriod === 'last1year' ? 'active' : ''}`}
              onClick={() => setSelectedPeriod('last1year')}
            >
              Last 1 Year
            </button>
            <button
              className={`date-preset-btn ${selectedPeriod === 'custom' ? 'active' : ''}`}
              onClick={() => setSelectedPeriod('custom')}
            >
              Custom Date Range
            </button>
          </div>
        </div>

        {/* Custom Date Range Picker Container */}
        {selectedPeriod === 'custom' && (
          <div className="custom-date-container">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                From Date:
              </label>
              <input
                type="date"
                className="form-control"
                style={{ width: 'auto', padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                To Date:
              </label>
              <input
                type="date"
                className="form-control"
                style={{ width: 'auto', padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
              />
            </div>

            <button
              className="btn btn-primary"
              style={{ padding: '0.4rem 0.9rem', fontSize: '0.82rem' }}
              onClick={() => fetchAnalytics('custom', customFrom, customTo)}
              disabled={loading}
            >
              Apply Range
            </button>

            {/* Quick Monthly Report Buttons */}
            <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Quick Month:</span>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}
                onClick={() => handleQuickMonthSelect(0)}
              >
                Current Month
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}
                onClick={() => handleQuickMonthSelect(-1)}
              >
                Previous Month
              </button>
            </div>
          </div>
        )}

        {/* Currently Selected Range Badge */}
        <div style={{ marginTop: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="badge badge-success" style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }}>
              {formatDateRangeLabel()}
            </span>
            {loading && (
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                <Loader className="animate-spin" size={14} /> Refreshing data...
              </span>
            )}
          </div>

          <button
            onClick={() => fetchAnalytics(selectedPeriod)}
            disabled={loading}
            style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.8rem' }}
            title="Refresh current analytics"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div style={{ backgroundColor: 'rgba(248, 113, 113, 0.15)', border: '1px solid var(--text-danger)', color: 'var(--text-danger)', padding: '0.9rem', borderRadius: '8px', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertCircle size={18} /> {error}
        </div>
      )}

      {/* Key Metric Cards for Selected Date Range */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        {/* Total Revenue */}
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>Total Revenue</span>
            <DollarSign size={18} style={{ color: 'var(--primary-accent)' }} />
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
            {analyticsData ? formatINR(analyticsData.summary.totalRevenue) : '₹0'}
          </div>
          <span style={{ fontSize: '0.78rem', color: 'var(--primary-accent)' }}>
            For selected period
          </span>
        </div>

        {/* Total Orders */}
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>Total Orders</span>
            <ShoppingBag size={18} style={{ color: 'var(--primary-glare)' }} />
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
            {analyticsData ? analyticsData.summary.totalOrders : 0}
          </div>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
            Orders containing your items
          </span>
        </div>

        {/* Average Order Value (AOV) */}
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>Average Order Value</span>
            <ArrowUpRight size={18} style={{ color: 'var(--text-success)' }} />
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
            {analyticsData ? formatINR(analyticsData.summary.averageOrderValue) : '₹0'}
          </div>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-success)' }}>
            Average basket size
          </span>
        </div>

        {/* Processing Orders */}
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>Processing Orders</span>
            <Clock size={18} style={{ color: 'var(--text-warning)' }} />
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
            {analyticsData ? analyticsData.summary.processingOrders : 0}
          </div>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-warning)' }}>
            Orders currently in processing
          </span>
        </div>

        {/* Total Units Sold */}
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>Total Units Sold</span>
            <Package size={18} style={{ color: 'var(--primary-accent)' }} />
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
            {analyticsData ? `${analyticsData.summary.totalUnitsSold} units` : '0 units'}
          </div>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
            Across {analyticsData ? analyticsData.summary.totalProductsSold : 0} active products
          </span>
        </div>
      </div>

      {/* ========================================================== */}
      {/* CHART 1: PRODUCTS SOLD (VERTICAL / COLUMN BAR CHART)       */}
      {/* ========================================================== */}
      <div className="chart-card">
        <div className="chart-header">
          <div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
              Products Sold
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', margin: '0.25rem 0 0' }}>
              Total quantity of units sold grouped by product (sorted highest to lowest)
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="badge badge-success" style={{ fontSize: '0.75rem' }}>
              Column Bar Chart
            </span>
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
            <Loader className="animate-spin" size={28} style={{ margin: '0 auto', color: 'var(--primary-accent)' }} />
            <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '0.85rem' }}>Calculating product sales...</p>
          </div>
        ) : productsByUnitsSold.length === 0 ? (
          /* Empty State for Chart 1 */
          <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: 'var(--text-secondary)' }}>
            <ShoppingBag size={44} style={{ margin: '0 auto 0.75rem', opacity: 0.35, color: 'var(--text-muted)' }} />
            <div style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
              No product sales for this period
            </div>
            <p style={{ fontSize: '0.85rem', maxWidth: '400px', margin: '0 auto' }}>
              No units were sold during the selected date range. Try switching to Last 30 Days or Last 1 Year.
            </p>
          </div>
        ) : (
          /* Vertical / Column Bar Chart for Units Sold */
          (() => {
            const maxUnits = Math.max(...productsByUnitsSold.map((p) => p.unitsSold), 1);
            const yUpperBound = Math.ceil(maxUnits * 1.15);
            const yTicks = [
              yUpperBound,
              Math.round(yUpperBound * 0.75),
              Math.round(yUpperBound * 0.5),
              Math.round(yUpperBound * 0.25),
              0
            ];

            return (
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.25rem', paddingLeft: '65px' }}>
                  ▲ Y-axis: Units Sold
                </div>
                <div className="column-chart-scroll-wrapper">
                  <div
                    className="column-chart-container"
                    style={{ minWidth: `${Math.max(480, productsByUnitsSold.length * 95)}px` }}
                  >
                    {/* Horizontal Gridlines & Y-Axis Labels */}
                    {yTicks.map((tick, idx) => {
                      const bottomPercent = (tick / yUpperBound) * 100;
                      return (
                        <React.Fragment key={`grid-u-${idx}`}>
                          <div
                            className="column-grid-line"
                            style={{ bottom: `calc(55px + (100% - 80px) * ${bottomPercent / 100})` }}
                          />
                          <div
                            className="column-y-label"
                            style={{ bottom: `calc(55px + (100% - 80px) * ${bottomPercent / 100})` }}
                          >
                            {tick}
                          </div>
                        </React.Fragment>
                      );
                    })}

                    {/* Vertical / Column Bars Area */}
                    <div className="column-bars-area">
                      {productsByUnitsSold.map((item) => {
                        const heightPercent = Math.max((item.unitsSold / yUpperBound) * 100, 3);
                        const isHovered = activeTooltip === `units-${item.productId}`;

                        return (
                          <div
                            key={item.productId}
                            className="column-item-wrapper"
                            onMouseEnter={() => setActiveTooltip(`units-${item.productId}`)}
                            onMouseLeave={() => setActiveTooltip(null)}
                          >
                            {/* Value Above Bar */}
                            <div className="column-value-top">
                              {item.unitsSold}
                            </div>

                            {/* Column Bar (Vertical) */}
                            <div
                              className="column-bar"
                              style={{
                                height: `${heightPercent}%`,
                                background: isHovered
                                  ? 'linear-gradient(to top, #2d6a4f, #74c69d)'
                                  : 'linear-gradient(to top, #1b4332, #52b788)',
                                boxShadow: isHovered ? '0 0 16px rgba(82, 183, 136, 0.6)' : 'none',
                              }}
                            >
                              {/* Hover Tooltip */}
                              {isHovered && (
                                <div className="chart-tooltip">
                                  <div style={{ fontWeight: 700, color: 'var(--primary-accent)', marginBottom: '3px' }}>
                                    Product: {item.productName}
                                  </div>
                                  <div style={{ fontSize: '0.78rem' }}>
                                    <strong>Units Sold:</strong> {item.unitsSold}
                                  </div>
                                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                    Number of Orders: {item.orderCount}
                                  </div>
                                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                    Revenue Generated: {formatINR(item.revenue)}
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* X-axis Product Label */}
                            <div className="column-x-label" title={item.productName}>
                              {item.productName}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                  X-axis: Product Names (sorted from highest units sold to lowest units sold)
                </div>
              </div>
            );
          })()
        )}
      </div>

      {/* ========================================================== */}
      {/* CHART 2: REVENUE BY PRODUCT (VERTICAL / COLUMN BAR CHART)  */}
      {/* ========================================================== */}
      <div className="chart-card">
        <div className="chart-header">
          <div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
              Revenue by Product
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', margin: '0.25rem 0 0' }}>
              Actual revenue in INR generated per product during the selected period (sorted highest to lowest)
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="badge badge-success" style={{ fontSize: '0.75rem' }}>
              Column Bar Chart
            </span>
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
            <Loader className="animate-spin" size={28} style={{ margin: '0 auto', color: 'var(--primary-accent)' }} />
            <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '0.85rem' }}>Calculating revenue...</p>
          </div>
        ) : productsByRevenue.length === 0 ? (
          /* Empty State for Chart 2 */
          <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: 'var(--text-secondary)' }}>
            <DollarSign size={44} style={{ margin: '0 auto 0.75rem', opacity: 0.35, color: 'var(--text-muted)' }} />
            <div style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
              No product sales for this period
            </div>
            <p style={{ fontSize: '0.85rem', maxWidth: '400px', margin: '0 auto' }}>
              No revenue was generated during the selected date range.
            </p>
          </div>
        ) : (
          /* Vertical / Column Bar Chart for Revenue */
          (() => {
            const maxRev = Math.max(...productsByRevenue.map((p) => p.revenue), 100);
            const yUpperBound = Math.ceil(maxRev * 1.15);
            const yTicks = [
              yUpperBound,
              Math.round(yUpperBound * 0.75),
              Math.round(yUpperBound * 0.5),
              Math.round(yUpperBound * 0.25),
              0
            ];

            return (
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.25rem', paddingLeft: '65px' }}>
                  ▲ Y-axis: Revenue in INR
                </div>
                <div className="column-chart-scroll-wrapper">
                  <div
                    className="column-chart-container"
                    style={{ minWidth: `${Math.max(480, productsByRevenue.length * 95)}px` }}
                  >
                    {/* Horizontal Gridlines & Y-Axis Labels */}
                    {yTicks.map((tick, idx) => {
                      const bottomPercent = (tick / yUpperBound) * 100;
                      return (
                        <React.Fragment key={`grid-r-${idx}`}>
                          <div
                            className="column-grid-line"
                            style={{ bottom: `calc(55px + (100% - 80px) * ${bottomPercent / 100})` }}
                          />
                          <div
                            className="column-y-label"
                            style={{ bottom: `calc(55px + (100% - 80px) * ${bottomPercent / 100})` }}
                          >
                            {formatCompactINR(tick)}
                          </div>
                        </React.Fragment>
                      );
                    })}

                    {/* Vertical / Column Bars Area */}
                    <div className="column-bars-area">
                      {productsByRevenue.map((item) => {
                        const heightPercent = Math.max((item.revenue / yUpperBound) * 100, 3);
                        const isHovered = activeTooltip === `rev-${item.productId}`;

                        return (
                          <div
                            key={item.productId}
                            className="column-item-wrapper"
                            onMouseEnter={() => setActiveTooltip(`rev-${item.productId}`)}
                            onMouseLeave={() => setActiveTooltip(null)}
                          >
                            {/* Value Above Bar */}
                            <div className="column-value-top" style={{ color: '#38bdf8' }}>
                              {formatCompactINR(item.revenue)}
                            </div>

                            {/* Column Bar (Vertical) */}
                            <div
                              className="column-bar"
                              style={{
                                height: `${heightPercent}%`,
                                background: isHovered
                                  ? 'linear-gradient(to top, #0284c7, #38bdf8)'
                                  : 'linear-gradient(to top, #0369a1, #0ea5e9)',
                                boxShadow: isHovered ? '0 0 16px rgba(56, 189, 248, 0.6)' : 'none',
                              }}
                            >
                              {/* Hover Tooltip */}
                              {isHovered && (
                                <div className="chart-tooltip" style={{ borderColor: 'rgba(56, 189, 248, 0.4)' }}>
                                  <div style={{ fontWeight: 700, color: '#38bdf8', marginBottom: '3px' }}>
                                    Product: {item.productName}
                                  </div>
                                  <div style={{ fontSize: '0.78rem' }}>
                                    <strong>Revenue:</strong> {formatINR(item.revenue)}
                                  </div>
                                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                    Units Sold: {item.unitsSold}
                                  </div>
                                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                    Average Selling Price: {formatINR(item.avgPrice)}
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* X-axis Product Label */}
                            <div className="column-x-label" title={item.productName}>
                              {item.productName}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                  X-axis: Product Names (sorted from highest revenue to lowest revenue)
                </div>
              </div>
            );
          })()
        )}
      </div>

      {/* ========================================================== */}
      {/* PERIOD BREAKDOWN & DAILY TREND (REVENUE & ORDER VOLUME)    */}
      {/* ========================================================== */}
      {analyticsData && analyticsData.dailyTrend.length > 0 && (
        <div className="chart-card">
          <div className="chart-header">
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>
                Revenue & Order Volume Trend
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', margin: '0.25rem 0 0' }}>
                Daily distribution of customer revenue and order volume for {formatDateRangeLabel()}
              </p>
            </div>
          </div>

          <div className="column-chart-scroll-wrapper">
            <div
              className="column-chart-container"
              style={{ minWidth: `${Math.max(480, analyticsData.dailyTrend.length * 80)}px`, height: '240px' }}
            >
              {(() => {
                const maxTrendRev = Math.max(...analyticsData.dailyTrend.map((d) => d.revenue), 100);
                const yUpperBound = Math.ceil(maxTrendRev * 1.15);

                return (
                  <>
                    <div className="column-bars-area">
                      {analyticsData.dailyTrend.map((day) => {
                        const heightPercent = Math.max((day.revenue / yUpperBound) * 100, 4);
                        const isHovered = activeTooltip === `trend-${day.date}`;
                        const displayDate = new Date(day.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });

                        return (
                          <div
                            key={day.date}
                            className="column-item-wrapper"
                            onMouseEnter={() => setActiveTooltip(`trend-${day.date}`)}
                            onMouseLeave={() => setActiveTooltip(null)}
                          >
                            <div className="column-value-top" style={{ fontSize: '0.7rem' }}>
                              {formatCompactINR(day.revenue)}
                            </div>

                            <div
                              className="column-bar"
                              style={{
                                width: '32px',
                                height: `${heightPercent}%`,
                                background: isHovered
                                  ? 'linear-gradient(to top, #7c2d12, #f97316)'
                                  : 'linear-gradient(to top, #9a3412, #ea580c)',
                                boxShadow: isHovered ? '0 0 14px rgba(249, 115, 22, 0.5)' : 'none',
                              }}
                            >
                              {isHovered && (
                                <div className="chart-tooltip" style={{ borderColor: 'rgba(249, 115, 22, 0.4)' }}>
                                  <div style={{ fontWeight: 700, color: '#f97316', marginBottom: '3px' }}>
                                    Date: {displayDate}
                                  </div>
                                  <div style={{ fontSize: '0.78rem' }}>
                                    <strong>Revenue:</strong> {formatINR(day.revenue)}
                                  </div>
                                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                    Orders: {day.orderCount} | Units: {day.unitsSold}
                                  </div>
                                </div>
                              )}
                            </div>

                            <div className="column-x-label" style={{ fontSize: '0.7rem' }}>
                              {displayDate}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================== */}
      {/* DETAILED PRODUCT SALES REPORT TABLE                        */}
      {/* ========================================================== */}
      <div className="glass-card" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FileSpreadsheet size={20} style={{ color: 'var(--primary-accent)' }} />
              Product Sales Breakdown
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', margin: '0.2rem 0 0' }}>
              Tabular view of all products sold during {formatDateRangeLabel()}
            </p>
          </div>

          <button
            className="btn btn-secondary"
            onClick={handleDownloadReport}
            disabled={!analyticsData || analyticsData.productSales.length === 0}
            style={{ fontSize: '0.82rem', padding: '0.4rem 0.8rem' }}
          >
            <Download size={14} /> Export CSV
          </button>
        </div>

        {analyticsData && analyticsData.productSales.length > 0 ? (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Product Name</th>
                  <th>Brand</th>
                  <th style={{ textAlign: 'right' }}>Units Sold</th>
                  <th style={{ textAlign: 'right' }}>Orders</th>
                  <th style={{ textAlign: 'right' }}>Avg Selling Price</th>
                  <th style={{ textAlign: 'right' }}>Total Revenue</th>
                  <th style={{ textAlign: 'right' }}>Revenue Share</th>
                </tr>
              </thead>
              <tbody>
                {analyticsData.productSales.map((p) => {
                  const share = analyticsData.summary.totalRevenue > 0
                    ? ((p.revenue / analyticsData.summary.totalRevenue) * 100).toFixed(1)
                    : '0.0';

                  return (
                    <tr key={p.productId}>
                      <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                        {p.productName}
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>
                        {p.brand || 'N/A'}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--primary-accent)' }}>
                        {p.unitsSold}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {p.orderCount}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {formatINR(p.avgPrice)}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>
                        {formatINR(p.revenue)}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <span className="badge badge-success" style={{ fontSize: '0.72rem' }}>
                          {share}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr style={{ fontWeight: 700, background: 'rgba(255, 255, 255, 0.03)', borderTop: '2px solid var(--border-color)' }}>
                  <td>Total</td>
                  <td>—</td>
                  <td style={{ textAlign: 'right', color: 'var(--primary-accent)' }}>{analyticsData.summary.totalUnitsSold}</td>
                  <td style={{ textAlign: 'right' }}>{analyticsData.summary.totalOrders}</td>
                  <td style={{ textAlign: 'right' }}>{formatINR(analyticsData.summary.averageOrderValue)} (AOV)</td>
                  <td style={{ textAlign: 'right', color: 'var(--text-success)' }}>{formatINR(analyticsData.summary.totalRevenue)}</td>
                  <td style={{ textAlign: 'right' }}>100%</td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-secondary)' }}>
            No sales recorded for this period. Try expanding the date range filter above.
          </div>
        )}
      </div>
    </div>
  );
};
