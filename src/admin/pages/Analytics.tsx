import React, { useState, useEffect, useCallback } from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { TrendingUp, ShoppingBag, DollarSign, RefreshCw, AlertCircle } from 'lucide-react';
import { FaChartBar } from 'react-icons/fa';
import { getAnalytics, type AnalyticsData } from '../../shared/api/analytics';

// Fonctions utilitaires pour formater les données
const formatSalesData = (analyticsData: AnalyticsData | null) => {
  if (!analyticsData || !analyticsData.sales_by_date) return [];
  return analyticsData.sales_by_date.map(item => ({
    name: new Date(item.date).toLocaleDateString('fr-FR', { month: 'short', day: 'numeric' }),
    sales: item.total,
    count: item.count,
  }));
};

const formatCategoryData = (analyticsData: AnalyticsData | null) => {
  if (!analyticsData || !analyticsData.top_items) return [];
  return analyticsData.top_items.slice(0, 5).map(item => ({
    name: item.name,
    value: item.total_quantity,
  }));
};

const formatHourlyData = (analyticsData: AnalyticsData | null) => {
  if (!analyticsData || !analyticsData.orders_by_hour) return [];
  return analyticsData.orders_by_hour.map(item => ({
    time: new Date(item.hour).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    customers: item.count,
  }));
};

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

const Analytics: React.FC = () => {
  const [dateRange, setDateRange] = useState('Ce mois-ci');
  const [activeTab, setActiveTab] = useState('overview');
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Correspondance entre plage de dates et nombre de jours
  const getDaysFromRange = (range: string): number => {
    switch (range) {
      case 'Aujourd\'hui': return 0;
      case 'Hier': return 1;
      case '7 derniers jours': return 7;
      case 'Ce mois-ci': return 30;
      case 'Le mois dernier': return 30;
      case 'Cette année': return 365;
      default: return 30;
    }
  };

  // Récupérer les données analytiques
  const fetchAnalytics = useCallback(async () => {
    try {
      setError(null);
      const days = getDaysFromRange(dateRange);
      const data = await getAnalytics(days);
      setAnalyticsData(data);
    } catch (err: any) {
      console.error('Erreur lors de la récupération des analytics :', err);
      setError(err.message || 'Impossible de charger les données analytiques');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [dateRange]);

  useEffect(() => {
    setLoading(true);
    fetchAnalytics();
  }, [fetchAnalytics]);

  // Rafraîchir les données
  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAnalytics();
  };

  const summaryCards = analyticsData ? [
    { title: 'Revenu total', value: `${analyticsData.total_revenue.toFixed(2)} DA`, change: '', icon: <DollarSign className="text-green-500" />, trend: 'up' },
    { title: 'Commandes totales', value: analyticsData.total_orders.toString(), change: '', icon: <ShoppingBag className="text-blue-500" />, trend: 'up' },
    { title: 'Valeur moyenne des commandes', value: `${analyticsData.average_order_value.toFixed(2)} DA`, change: '', icon: <TrendingUp className="text-orange-500" />, trend: 'up' },
    { title: 'Article le plus vendu', value: analyticsData.top_items.length > 0 ? analyticsData.top_items[0].name : 'N/A', change: '', icon: <ShoppingBag className="text-purple-500" />, trend: 'up' },
  ] : [
    { title: 'Revenu total', value: '0 DA', change: '', icon: <DollarSign className="text-green-500" />, trend: 'up' },
    { title: 'Commandes totales', value: '0', change: '', icon: <ShoppingBag className="text-blue-500" />, trend: 'up' },
    { title: 'Valeur moyenne des commandes', value: '0 DA', change: '', icon: <TrendingUp className="text-orange-500" />, trend: 'up' },
    { title: 'Article le plus vendu', value: 'N/A', change: '', icon: <ShoppingBag className="text-purple-500" />, trend: 'up' },
  ];

  const tabs = [
    { key: 'overview', label: "Vue d'ensemble" },
    { key: 'sales', label: 'Ventes' },
    { key: 'customers', label: 'Clients' },
    { key: 'products', label: 'Produits' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">

      {/* Header */}
      <div className="mb-6 lg:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-2" style={{ color: '#FF8C00' }}>
          <FaChartBar /> Analytique
        </h1>
        <p className="text-sm sm:text-base" style={{ color: '#999999' }}>Suivez les performances et tendances de votre activité</p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
          <AlertCircle size={20} className="text-red-600 flex-shrink-0" />
          <div>
            <p className="text-red-800 font-medium">Erreur lors du chargement des données</p>
            <p className="text-red-600 text-sm">{error}</p>
          </div>
          <button
            onClick={handleRefresh}
            className="ml-auto px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            Réessayer
          </button>
        </div>
      )}

      {/* Filters Bar */}
      <div className="bg-white rounded-lg border p-4 mb-6 flex flex-wrap items-center gap-3" style={{ borderColor: '#FFD700' }}>
        {/* Quick Date Range Buttons */}
        <div className="flex flex-wrap gap-2 flex-1">
          {[
            { label: "Aujourd'hui", value: "Aujourd'hui" },
            { label: 'Hier', value: 'Hier' },
            { label: '7 jours', value: '7 derniers jours' },
            { label: 'Ce mois', value: 'Ce mois-ci' },
            { label: 'Mois dernier', value: 'Le mois dernier' },
            { label: 'Cette année', value: 'Cette année' },
          ].map((btn) => (
            <button
              key={btn.value}
              onClick={() => setDateRange(btn.value)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border"
              style={{
                backgroundColor: dateRange === btn.value ? '#FF8C00' : 'transparent',
                borderColor: dateRange === btn.value ? '#FF8C00' : '#FFD700',
                color: dateRange === btn.value ? '#FFFFFF' : '#666666',
              }}
            >
              {btn.label}
            </button>
          ))}
        </div>

        {/* Refresh */}
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="px-4 py-2 rounded-lg border font-medium flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ borderColor: '#FFD700', color: '#FF8C00' }}
          onMouseEnter={(e) => {
            if (!refreshing) e.currentTarget.style.backgroundColor = '#FFFAF0';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
          }}
        >
          <RefreshCw size={18} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Actualisation...' : 'Actualiser'}
        </button>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg border mb-6 p-2" style={{ borderColor: '#FFD700' }}>
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className="px-4 py-2 rounded-lg font-medium transition-all"
              style={{
                backgroundColor: activeTab === tab.key ? '#FF8C00' : 'transparent',
                color: activeTab === tab.key ? '#FFFFFF' : '#333333',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Loading State */}
      {loading && !refreshing && (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <RefreshCw size={32} className="animate-spin mx-auto mb-4" style={{ color: '#FF8C00' }} />
            <p style={{ color: '#999999' }}>Chargement des données analytiques...</p>
          </div>
        </div>
      )}

      {/* Content */}
      {!loading && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6">
            {summaryCards.map((card, index) => (
              <div
                key={index}
                className="bg-white rounded-lg border p-6 hover:shadow-lg transition-all"
                style={{ borderColor: '#FFD700' }}
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1 mr-3">
                    <p className="text-sm mb-1" style={{ color: '#999999' }}>{card.title}</p>
                    <h3 className="text-xl sm:text-2xl font-bold mb-2" style={{ color: '#333333' }}>{card.value}</h3>
                    <p className={`text-xs sm:text-sm ${card.trend === 'up' ? 'text-green-500' : 'text-red-500'}`}>
                      {card.change || 'Période actuelle'}
                    </p>
                  </div>
                  <div
                    className="p-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: '#FFFAF0' }}
                  >
                    {card.icon}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Charts Row 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-6">
            {/* Sales Trend Chart */}
            <div className="bg-white rounded-lg border p-6" style={{ borderColor: '#FFD700' }}>
              <h3
                className="text-base sm:text-lg font-semibold mb-4 flex items-center gap-2"
                style={{ color: '#333333' }}
              >
                <span
                  className="w-1 h-5 rounded-full inline-block"
                  style={{ backgroundColor: '#FF8C00' }}
                />
                Tendance des ventes
              </h3>
              {analyticsData && formatSalesData(analyticsData).length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={formatSalesData(analyticsData)} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#FF8C00" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#FF8C00" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="name" />
                    <YAxis />
                    <CartesianGrid strokeDasharray="3 3" />
                    <Tooltip />
                    <Area type="monotone" dataKey="sales" stroke="#FF8C00" fillOpacity={1} fill="url(#colorSales)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[300px]" style={{ color: '#999999' }}>
                  Aucune donnée de ventes disponible
                </div>
              )}
            </div>

            {/* Top Items Distribution */}
            <div className="bg-white rounded-lg border p-6" style={{ borderColor: '#FFD700' }}>
              <h3
                className="text-base sm:text-lg font-semibold mb-4 flex items-center gap-2"
                style={{ color: '#333333' }}
              >
                <span
                  className="w-1 h-5 rounded-full inline-block"
                  style={{ backgroundColor: '#FF8C00' }}
                />
                Articles les plus vendus
              </h3>
              {analyticsData && formatCategoryData(analyticsData).length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={formatCategoryData(analyticsData)}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {formatCategoryData(analyticsData).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[300px]" style={{ color: '#999999' }}>
                  Aucune donnée d'article disponible
                </div>
              )}
            </div>
          </div>

          {/* Charts Row 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            {/* Orders by Hour */}
            <div className="bg-white rounded-lg border p-6" style={{ borderColor: '#FFD700' }}>
              <h3
                className="text-base sm:text-lg font-semibold mb-4 flex items-center gap-2"
                style={{ color: '#333333' }}
              >
                <span
                  className="w-1 h-5 rounded-full inline-block"
                  style={{ backgroundColor: '#FF8C00' }}
                />
                Commandes par heure
              </h3>
              {analyticsData && formatHourlyData(analyticsData).length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={formatHourlyData(analyticsData)}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="customers" fill="#8884d8" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[300px]" style={{ color: '#999999' }}>
                  Aucune donnée horaire disponible
                </div>
              )}
            </div>

            {/* Sales Trend Line Chart */}
            <div className="bg-white rounded-lg border p-6" style={{ borderColor: '#FFD700' }}>
              <h3
                className="text-base sm:text-lg font-semibold mb-4 flex items-center gap-2"
                style={{ color: '#333333' }}
              >
                <span
                  className="w-1 h-5 rounded-full inline-block"
                  style={{ backgroundColor: '#FF8C00' }}
                />
                Tendance des ventes
              </h3>
              {analyticsData && formatSalesData(analyticsData).length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={formatSalesData(analyticsData)}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis yAxisId="left" />
                    <YAxis yAxisId="right" orientation="right" />
                    <Tooltip />
                    <Legend />
                    <Line yAxisId="left" type="monotone" dataKey="sales" stroke="#FF8C00" activeDot={{ r: 8 }} />
                    <Line yAxisId="right" type="monotone" dataKey="count" stroke="#82ca9d" />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[300px]" style={{ color: '#999999' }}>
                  Aucune donnée de ventes disponible
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Analytics;
