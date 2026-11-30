
import React, { useState, useEffect } from 'react';
import {
    TrendingUp, TrendingDown, Calendar,
    AlertTriangle, CheckCircle2, Info, ArrowUpRight, ArrowDownRight,
    Activity, RefreshCw, ChevronDown, Package
} from 'lucide-react';
import {
    LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, Cell, ReferenceLine
} from 'recharts';
import { getEarningsAnalytics } from '../../shared/api/earnings';
import type { EarningsAnalytics } from '../../shared/api/earnings';
import { FaChartLine } from 'react-icons/fa';

const EarningsDashboard: React.FC = () => {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [data, setData] = useState<EarningsAnalytics | null>(null);
    const [dateRange, setDateRange] = useState('Ce mois-ci');

    useEffect(() => {
        fetchData();
    }, [dateRange]);

    // Helper to map range to days
    const getDaysFromRange = (range: string): number => {
        switch (range) {
            case "Aujourd'hui": return 1;
            case 'Hier': return 1;
            case '7 derniers jours': return 7;
            case 'Ce mois-ci': return 30;
            case 'Mois dernier': return 30;
            case 'Cette année': return 365;
            default: return 30;
        }
    };

    const fetchData = async () => {
        try {
            setLoading(true);
            setError(null);
            const days = getDaysFromRange(dateRange);
            const result = await getEarningsAnalytics(days);
            setData(result);
        } catch (err: any) {
            setError(err.message || 'Échec du chargement des données de gains');
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('fr-DZ', {
            style: 'currency',
            currency: 'DZD',
            minimumFractionDigits: 0
        }).format(value);
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
                <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                        <RefreshCw size={32} className="animate-spin mx-auto mb-4" style={{ color: '#1E7FD8' }} />
                        <p style={{ color: '#6B7A90' }}>Chargement des données de gains...</p>
                    </div>
                </div>
            </div>
        );
    }

    if (error || !data) {
        return (
            <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
                    <AlertTriangle size={20} className="text-red-600 flex-shrink-0" />
                    <div>
                        <p className="text-red-800 font-medium">Erreur lors du chargement des données</p>
                        <p className="text-red-600 text-sm">{error}</p>
                    </div>
                    <button
                        onClick={fetchData}
                        className="ml-auto px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                    >
                        Réessayer
                    </button>
                </div>
            </div>
        );
    }

    const { summary, chart_data, comparison_chart, performance, insights } = data;

    return (
        <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">

            {/* Header */}
            <div className="mb-6 lg:mb-8">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-2" style={{ color: '#1E7FD8' }}>
                            <FaChartLine /> Analyse des gains nets
                        </h1>
                        <p className="text-sm sm:text-base" style={{ color: '#6B7A90' }}>
                            Surveillez la rentabilité et la santé financière de votre restaurant
                        </p>
                    </div>
                    <div className="flex items-center gap-3 self-start sm:self-auto">
                        <button
                            onClick={fetchData}
                            disabled={loading}
                            className="px-4 py-2 rounded-lg border font-medium flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            style={{ borderColor: '#4DB3E6', color: '#1E7FD8' }}
                            onMouseEnter={(e) => {
                                if (!loading) e.currentTarget.style.backgroundColor = '#EAF3FD';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = 'transparent';
                            }}
                        >
                            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
                            Actualiser
                        </button>
                    </div>
                </div>
            </div>

            {/* Date Range Filter Bar */}
            <div className="bg-white rounded-lg border p-4 mb-6 flex flex-wrap items-center gap-4" style={{ borderColor: '#4DB3E6' }}>
                <div className="flex items-center gap-2">
                    <Calendar size={16} style={{ color: '#1E7FD8' }} />
                    <span className="text-sm font-medium" style={{ color: '#1F2A44' }}>Période :</span>
                </div>
                <div className="relative">
                    <select
                        className="pl-4 pr-10 py-2 rounded-lg border focus:outline-none cursor-pointer appearance-none text-sm font-medium"
                        style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                        value={dateRange}
                        onChange={(e) => setDateRange(e.target.value)}
                    >
                        <option>Aujourd'hui</option>
                        <option>Hier</option>
                        <option>7 derniers jours</option>
                        <option>Ce mois-ci</option>
                        <option>Mois dernier</option>
                        <option>Cette année</option>
                    </select>
                    <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#6B7A90' }} />
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                {/* Net Period Earnings */}
                <div className="bg-white rounded-lg border p-4" style={{ borderColor: '#4DB3E6' }}>
                    <div className="flex items-center justify-between mb-2">
                        <div className="p-2.5 rounded-lg" style={{ backgroundColor: '#EAF3FD' }}>
                            <TrendingUp size={20} style={{ color: '#1E7FD8' }} />
                        </div>
                        {summary.change_percentage !== 0 && (
                            <span className={`flex items-center text-xs font-semibold px-2 py-0.5 rounded-full ${summary.change_percentage > 0 ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                                {summary.change_percentage > 0 ? <ArrowUpRight size={12} className="mr-0.5" /> : <ArrowDownRight size={12} className="mr-0.5" />}
                                {Math.abs(summary.change_percentage).toFixed(1)}%
                            </span>
                        )}
                    </div>
                    <p className="text-xs font-medium" style={{ color: '#6B7A90' }}>Gains nets (période)</p>
                    <p className="text-xl font-bold mt-1" style={{ color: summary.current_earnings >= 0 ? '#1F2A44' : '#EF4444' }}>
                        {formatCurrency(summary.current_earnings)}
                    </p>
                    <p className="text-xs mt-1" style={{ color: '#6B7A90' }}>vs {formatCurrency(summary.previous_earnings)} précédente</p>
                </div>

                {/* Today */}
                <div className="bg-white rounded-lg border p-4" style={{ borderColor: '#4DB3E6' }}>
                    <div className="mb-2">
                        <div className="p-2.5 rounded-lg inline-block" style={{ backgroundColor: '#EAF3FD' }}>
                            <Calendar size={20} style={{ color: '#1E7FD8' }} />
                        </div>
                    </div>
                    <p className="text-xs font-medium" style={{ color: '#6B7A90' }}>Gains aujourd'hui</p>
                    <p className="text-xl font-bold mt-1" style={{ color: summary.today_earnings >= 0 ? '#1F2A44' : '#EF4444' }}>
                        {formatCurrency(summary.today_earnings)}
                    </p>
                </div>

                {/* Month */}
                <div className="bg-white rounded-lg border p-4" style={{ borderColor: '#4DB3E6' }}>
                    <div className="mb-2">
                        <div className="p-2.5 rounded-lg inline-block" style={{ backgroundColor: '#EAF3FD' }}>
                            <Activity size={20} style={{ color: '#1E7FD8' }} />
                        </div>
                    </div>
                    <p className="text-xs font-medium" style={{ color: '#6B7A90' }}>Gains ce mois-ci</p>
                    <p className="text-xl font-bold mt-1" style={{ color: summary.month_earnings >= 0 ? '#1F2A44' : '#EF4444' }}>
                        {formatCurrency(summary.month_earnings)}
                    </p>
                </div>

                {/* Health Status */}
                <div className="bg-white rounded-lg border p-4" style={{ borderColor: '#4DB3E6' }}>
                    <div className="mb-2">
                        <div className="p-2.5 rounded-lg inline-block" style={{ backgroundColor: '#EAF3FD' }}>
                            <CheckCircle2 size={20} style={{ color: '#1E7FD8' }} />
                        </div>
                    </div>
                    <p className="text-xs font-medium" style={{ color: '#6B7A90' }}>Ratio de rentabilité</p>
                    <p className="text-xl font-bold mt-1" style={{ color: '#1F2A44' }}>
                        {performance.profitable_days}/{performance.profitable_days + performance.loss_days} jours
                    </p>
                    <p className="text-xs mt-1" style={{ color: '#6B7A90' }}>Bénéficiaires vs déficitaires</p>
                </div>
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
                {/* Main Line Chart */}
                <div className="lg:col-span-2 bg-white rounded-lg border p-6" style={{ borderColor: '#4DB3E6' }}>
                    <div className="mb-4">
                        <h3 className="text-base font-bold" style={{ color: '#1F2A44' }}>Tendance des gains</h3>
                        <p className="text-xs" style={{ color: '#6B7A90' }}>Rentabilité nette jour par jour</p>
                    </div>
                    <div className="h-[320px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={chart_data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                                <XAxis
                                    dataKey="date"
                                    stroke="#94a3b8"
                                    fontSize={12}
                                    tickFormatter={(val) => new Date(val).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <YAxis
                                    stroke="#94a3b8"
                                    fontSize={12}
                                    tickFormatter={(val) => `${val > 0 ? '+' : ''}${val}`}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: '#fff',
                                        borderRadius: '8px',
                                        border: '1px solid #4DB3E6',
                                        boxShadow: 'none'
                                    }}
                                    formatter={(val: number) => [formatCurrency(val), 'Gains']}
                                    labelFormatter={(label) => new Date(label).toLocaleDateString('fr-FR', { dateStyle: 'long' })}
                                />
                                <ReferenceLine y={0} stroke="#cbd5e1" strokeWidth={2} strokeDasharray="5 5" />
                                <Line
                                    type="monotone"
                                    dataKey="amount"
                                    stroke="#16a34a"
                                    strokeWidth={4}
                                    dot={{ r: 4, fill: '#16a34a', strokeWidth: 2, stroke: '#fff' }}
                                    activeDot={{ r: 8, strokeWidth: 0 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Comparison Bar Chart */}
                <div className="bg-white rounded-lg border p-6" style={{ borderColor: '#4DB3E6' }}>
                    <h3 className="text-base font-bold mb-1" style={{ color: '#1F2A44' }}>Comparaison de période</h3>
                    <p className="text-xs mb-4" style={{ color: '#6B7A90' }}>Cette période vs précédente — {getDaysFromRange(dateRange)} jours</p>
                    <div className="h-[260px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={comparison_chart} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                                <XAxis
                                    dataKey="name"
                                    stroke="#94a3b8"
                                    fontSize={12}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <YAxis hide />
                                <Tooltip
                                    cursor={{ fill: '#EAF3FD' }}
                                    contentStyle={{ borderRadius: '8px', border: '1px solid #4DB3E6', boxShadow: 'none' }}
                                    formatter={(val: number) => [formatCurrency(val), 'Gains']}
                                />
                                <Bar dataKey="amount" radius={[10, 10, 0, 0]}>
                                    {comparison_chart.map((_, index) => (
                                        <Cell key={`cell-${index}`} fill={index === 0 ? '#16a34a' : '#94a3b8'} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="mt-3 p-3 rounded-lg flex items-center justify-between" style={{ backgroundColor: '#EAF3FD', border: '1px solid #4DB3E6' }}>
                        <span className="text-sm" style={{ color: '#6B7A90' }}>Différence</span>
                        <span className="text-base font-bold" style={{ color: summary.current_earnings >= summary.previous_earnings ? '#16a34a' : '#EF4444' }}>
                            {summary.current_earnings >= summary.previous_earnings ? '+' : ''}
                            {formatCurrency(summary.current_earnings - summary.previous_earnings)}
                        </span>
                    </div>
                </div>
            </div>

            {/* Performance & Insights */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Performance Indicators */}
                <div className="bg-white rounded-lg border p-6" style={{ borderColor: '#4DB3E6' }}>
                    <h3 className="text-base font-bold mb-4 flex items-center gap-2" style={{ color: '#1F2A44' }}>
                        <TrendingUp size={18} style={{ color: '#16a34a' }} />
                        Performances
                    </h3>
                    <div className="space-y-4">
                        <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-100">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-white rounded-lg">
                                    <TrendingUp size={16} className="text-green-600" />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-green-800">Meilleure journée</p>
                                    <p className="text-xs text-green-600">{performance.best_day.date ? new Date(performance.best_day.date).toLocaleDateString('fr-FR', { dateStyle: 'medium' }) : 'N/D'}</p>
                                </div>
                            </div>
                            <p className="text-base font-bold text-green-700">{formatCurrency(performance.best_day.amount)}</p>
                        </div>

                        <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-100">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-white rounded-lg">
                                    <TrendingDown size={16} className="text-red-600" />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-red-800">Pire journée</p>
                                    <p className="text-xs text-red-600">{performance.worst_day.date ? new Date(performance.worst_day.date).toLocaleDateString('fr-FR', { dateStyle: 'medium' }) : 'N/D'}</p>
                                </div>
                            </div>
                            <p className="text-base font-bold text-red-700">{formatCurrency(performance.worst_day.amount)}</p>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="p-3 rounded-lg text-center" style={{ backgroundColor: '#EAF3FD', border: '1px solid #4DB3E6' }}>
                                <p className="text-xs font-medium mb-1" style={{ color: '#6B7A90' }}>Jours bénéficiaires</p>
                                <p className="text-2xl font-bold text-green-600">{performance.profitable_days}</p>
                            </div>
                            <div className="p-3 rounded-lg text-center" style={{ backgroundColor: '#EAF3FD', border: '1px solid #4DB3E6' }}>
                                <p className="text-xs font-medium mb-1" style={{ color: '#6B7A90' }}>Jours déficitaires</p>
                                <p className="text-2xl font-bold text-red-600">{performance.loss_days}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Insights & Warnings */}
                <div className="bg-white rounded-lg border p-6" style={{ borderColor: '#4DB3E6' }}>
                    <h3 className="text-base font-bold mb-4 flex items-center gap-2" style={{ color: '#1F2A44' }}>
                        <Info size={18} style={{ color: '#3B82F6' }} />
                        Analyses financières
                    </h3>

                    <div className="space-y-3">
                        {insights.length > 0 ? (
                            insights.map((insight, idx) => (
                                <div key={idx} className="flex gap-3 p-3 bg-amber-50 rounded-lg border border-amber-100">
                                    <div className="shrink-0 w-8 h-8 bg-white rounded-lg flex items-center justify-center text-amber-600">
                                        <AlertTriangle size={16} />
                                    </div>
                                    <div>
                                        <h4 className="text-amber-900 font-semibold text-xs mb-0.5">Signal d'alerte</h4>
                                        <p className="text-amber-800 text-sm">{insight}</p>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="flex gap-3 p-3 bg-green-50 rounded-lg border border-green-100">
                                <div className="shrink-0 w-8 h-8 bg-white rounded-lg flex items-center justify-center text-green-600">
                                    <CheckCircle2 size={16} />
                                </div>
                                <div>
                                    <h4 className="text-green-900 font-semibold text-sm mb-0.5">Opérations stables</h4>
                                    <p className="text-green-800 text-sm">Aucune anomalie de coût significative détectée pour cette période. Les gains suivent de près les tendances de revenus.</p>
                                </div>
                            </div>
                        )}

                        <div className="p-3 rounded-lg border border-dashed" style={{ borderColor: '#4DB3E6' }}>
                            <h4 className="text-sm font-semibold mb-1" style={{ color: '#1F2A44' }}>💡 Astuce opérationnelle</h4>
                            <p className="text-sm italic" style={{ color: '#666666' }}>« Concentrez-vous sur la réduction des gaspillages pendant les week-ends. Même une réduction de 5 % des pertes peut améliorer sensiblement les gains mensuels nets. »</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EarningsDashboard;
