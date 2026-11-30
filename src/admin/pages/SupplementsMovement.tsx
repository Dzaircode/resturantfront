import { useState, useEffect } from 'react';
import {
    PlusCircle, Search, Download, Activity, RefreshCw,
    Calendar, X, ChevronUp, ChevronDown, TrendingUp, Package
} from 'lucide-react';
import { getExtrasMovement, type ExtrasMovement } from '../../shared/api/analytics';
import { FaExchangeAlt } from 'react-icons/fa';

type SortField = 'name' | 'price' | 'today' | 'month' | 'year' | 'revenue_year';
type SortDir = 'asc' | 'desc';

export default function SupplementsMovement() {
    const [data, setData] = useState<ExtrasMovement[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [sortField, setSortField] = useState<SortField>('year');
    const [sortDir, setSortDir] = useState<SortDir>('desc');

    const fetchData = async () => {
        try {
            const result = await getExtrasMovement(startDate || undefined, endDate || undefined);
            setData(result);
        } catch (error) {
            console.error('Error:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [startDate, endDate]);

    const handleRefresh = () => {
        setRefreshing(true);
        fetchData();
    };

    const handleSort = (field: SortField) => {
        if (sortField === field) {
            setSortDir(d => d === 'asc' ? 'desc' : 'asc');
        } else {
            setSortField(field);
            setSortDir('desc');
        }
    };

    const SortIcon = ({ field }: { field: SortField }) => {
        if (sortField !== field) return <ChevronUp className="w-3 h-3 opacity-20" />;
        return sortDir === 'asc'
            ? <ChevronUp className="w-3 h-3" style={{ color: '#1E7FD8' }} />
            : <ChevronDown className="w-3 h-3" style={{ color: '#1E7FD8' }} />;
    };

    const filtered = data
        .filter(item => {
            const q = searchTerm.toLowerCase();
            return (
                item.name.toLowerCase().includes(q) ||
                (item.menu_item_name || '').toLowerCase().includes(q)
            );
        })
        .sort((a, b) => {
            const mul = sortDir === 'asc' ? 1 : -1;
            if (sortField === 'name') return mul * a.name.localeCompare(b.name);
            return mul * ((a[sortField] as number) - (b[sortField] as number));
        });

    // Summary stats
    const totalExtrasYear = filtered.reduce((s, d) => s + d.year, 0);
    const totalRevenueYear = filtered.reduce((s, d) => s + d.revenue_year, 0);
    const totalExtrasToday = filtered.reduce((s, d) => s + d.today, 0);
    const totalRevenueToday = filtered.reduce((s, d) => s + d.revenue_today, 0);

    const hasPeriod = startDate && endDate;

    if (loading && !refreshing) {
        return (
            <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
                <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                        <RefreshCw size={32} className="animate-spin mx-auto mb-4" style={{ color: '#1E7FD8' }} />
                        <p style={{ color: '#6B7A90' }}>Chargement de la traçabilité des suppléments...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">

            {/* Header */}
            <div className="mb-6 lg:mb-8">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-2" style={{ color: '#1E7FD8' }}>
                            <FaExchangeAlt /> Traçabilité des Suppléments
                        </h1>
                        <p className="text-sm sm:text-base" style={{ color: '#6B7A90' }}>
                            Analysez les ventes de suppléments et extras par période
                        </p>
                    </div>
                    <div className="flex items-center gap-3 self-start sm:self-auto">
                        <button
                            onClick={handleRefresh}
                            disabled={refreshing}
                            className="px-4 py-2 rounded-lg border font-medium flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            style={{ borderColor: '#4DB3E6', color: '#1E7FD8' }}
                            onMouseEnter={(e) => {
                                if (!refreshing) e.currentTarget.style.backgroundColor = '#EAF3FD';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = 'transparent';
                            }}
                        >
                            <RefreshCw size={18} className={refreshing ? 'animate-spin' : ''} />
                            {refreshing ? 'Synchro...' : 'Actualiser'}
                        </button>
                        <button
                            className="px-4 py-2 rounded-lg font-semibold text-white transition-all flex items-center gap-2"
                            style={{ backgroundColor: '#1E7FD8' }}
                            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#1769B8'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#1E7FD8'; }}
                        >
                            <Download size={16} />
                            Exporter
                        </button>
                    </div>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                {[
                    { label: "Suppléments Aujourd'hui", value: totalExtrasToday, sub: `${totalRevenueToday.toFixed(0)} DA` },
                    { label: 'Suppléments Ce Mois', value: filtered.reduce((s, d) => s + d.month, 0), sub: `${filtered.reduce((s, d) => s + d.revenue_month, 0).toFixed(0)} DA` },
                    { label: 'Suppléments Cette Année', value: totalExtrasYear, sub: `${totalRevenueYear.toFixed(0)} DA` },
                    { label: 'Types de Suppléments', value: filtered.length, sub: 'références uniques' },
                ].map((card, i) => (
                    <div key={i} className="bg-white rounded-lg border p-4" style={{ borderColor: '#4DB3E6' }}>
                        <p className="text-xs font-medium mb-1" style={{ color: '#6B7A90' }}>{card.label}</p>
                        <p className="text-2xl font-bold" style={{ color: '#1F2A44' }}>{card.value}</p>
                        <p className="text-xs mt-1 flex items-center gap-1" style={{ color: '#6B7A90' }}>
                            <TrendingUp size={12} style={{ color: '#1E7FD8' }} />
                            {card.sub}
                        </p>
                    </div>
                ))}
            </div>

            {/* Filters Bar */}
            <div className="bg-white rounded-lg border p-4 mb-6 flex flex-wrap items-center gap-4" style={{ borderColor: '#4DB3E6' }}>
                {/* Search */}
                <div className="relative flex-1 min-w-[200px]">
                    <Search
                        size={20}
                        className="absolute left-3 top-1/2 transform -translate-y-1/2"
                        style={{ color: '#6B7A90' }}
                    />
                    <input
                        type="text"
                        placeholder="Rechercher un supplément ou un article..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 rounded-lg border focus:outline-none transition-all"
                        style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                    />
                </div>

                {/* Count badge */}
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg" style={{ backgroundColor: '#EAF3FD', border: '1px solid #4DB3E6' }}>
                    <Activity size={16} style={{ color: '#1E7FD8' }} />
                    <span className="text-xs font-semibold" style={{ color: '#1E7FD8' }}>
                        {filtered.length} supplément{filtered.length !== 1 ? 's' : ''}
                    </span>
                </div>
            </div>

            {/* Date Range Bar */}
            <div className="bg-white rounded-lg border p-4 mb-6 flex flex-wrap items-center gap-4" style={{ borderColor: '#4DB3E6' }}>
                <div className="flex items-center gap-2">
                    <Calendar size={16} style={{ color: '#1E7FD8' }} />
                    <span className="text-sm font-medium" style={{ color: '#1F2A44' }}>Filtrer par période :</span>
                </div>
                <input
                    type="date"
                    value={startDate}
                    onChange={e => setStartDate(e.target.value)}
                    className="px-3 py-2 rounded-lg border focus:outline-none transition-all text-sm"
                    style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                />
                <span style={{ color: '#6B7A90' }}>au</span>
                <input
                    type="date"
                    value={endDate}
                    onChange={e => setEndDate(e.target.value)}
                    className="px-3 py-2 rounded-lg border focus:outline-none transition-all text-sm"
                    style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                />
                {(startDate || endDate) && (
                    <button
                        onClick={() => { setStartDate(''); setEndDate(''); }}
                        className="p-2 rounded-lg transition-colors text-red-500 hover:bg-red-50"
                        title="Réinitialiser les dates"
                    >
                        <X size={16} />
                    </button>
                )}
                {hasPeriod && (
                    <span
                        className="ml-auto px-3 py-1 rounded-lg text-xs font-semibold"
                        style={{ backgroundColor: '#EAF3FD', color: '#1E7FD8', border: '1px solid #4DB3E6' }}
                    >
                        Période personnalisée active
                    </span>
                )}
            </div>

            {/* Refreshing indicator */}
            {refreshing && (
                <div className="flex items-center justify-center py-6">
                    <RefreshCw size={24} className="animate-spin" style={{ color: '#1E7FD8' }} />
                </div>
            )}

            {/* Table */}
            {filtered.length === 0 ? (
                <div className="bg-white rounded-lg border p-12 text-center" style={{ borderColor: '#4DB3E6' }}>
                    <PlusCircle size={48} className="mx-auto mb-4" style={{ color: '#6B7A90' }} />
                    <p className="text-lg font-medium mb-2" style={{ color: '#1F2A44' }}>Aucun supplément trouvé</p>
                    <p style={{ color: '#6B7A90' }}>
                        {searchTerm
                            ? 'Ajustez votre recherche pour trouver des suppléments'
                            : 'Aucun supplément n\'a encore été commandé'}
                    </p>
                </div>
            ) : (
                <div className="bg-white rounded-lg border overflow-hidden" style={{ borderColor: '#4DB3E6' }}>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[760px]">
                            <thead style={{ background: 'linear-gradient(135deg, #EAF3FD, #FFFFFF)' }}>
                                <tr>
                                    <th
                                        className="px-4 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold cursor-pointer"
                                        style={{ color: '#1E7FD8' }}
                                        onClick={() => handleSort('name')}
                                    >
                                        <span className="flex items-center gap-1">Supplément <SortIcon field="name" /></span>
                                    </th>
                                    <th
                                        className="px-4 sm:px-6 py-3 sm:py-4 text-center text-xs sm:text-sm font-semibold cursor-pointer"
                                        style={{ color: '#1E7FD8' }}
                                        onClick={() => handleSort('price')}
                                    >
                                        <span className="flex items-center justify-center gap-1">Prix <SortIcon field="price" /></span>
                                    </th>

                                    {hasPeriod ? (
                                        <th className="px-4 sm:px-6 py-3 sm:py-4 text-center text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>
                                            Période
                                        </th>
                                    ) : (
                                        <>
                                            <th
                                                className="px-4 sm:px-6 py-3 sm:py-4 text-center text-xs sm:text-sm font-semibold cursor-pointer"
                                                style={{ color: '#1E7FD8' }}
                                                onClick={() => handleSort('today')}
                                            >
                                                <span className="flex items-center justify-center gap-1">Aujourd'hui <SortIcon field="today" /></span>
                                            </th>
                                            <th
                                                className="px-4 sm:px-6 py-3 sm:py-4 text-center text-xs sm:text-sm font-semibold cursor-pointer"
                                                style={{ color: '#1E7FD8' }}
                                                onClick={() => handleSort('month')}
                                            >
                                                <span className="flex items-center justify-center gap-1">Ce mois <SortIcon field="month" /></span>
                                            </th>
                                        </>
                                    )}

                                    <th
                                        className="px-4 sm:px-6 py-3 sm:py-4 text-center text-xs sm:text-sm font-semibold cursor-pointer"
                                        style={{ color: '#1E7FD8' }}
                                        onClick={() => handleSort('year')}
                                    >
                                        <span className="flex items-center justify-center gap-1">Annuel <SortIcon field="year" /></span>
                                    </th>
                                    <th
                                        className="px-4 sm:px-6 py-3 sm:py-4 text-center text-xs sm:text-sm font-semibold cursor-pointer"
                                        style={{ color: '#1E7FD8' }}
                                        onClick={() => handleSort('revenue_year')}
                                    >
                                        <span className="flex items-center justify-center gap-1">Revenu annuel <SortIcon field="revenue_year" /></span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map((item, idx) => (
                                    <tr
                                        key={`${item.id}_${idx}`}
                                        className="border-t hover:bg-gray-50 transition-colors"
                                        style={{ borderColor: '#EAF3FD' }}
                                    >
                                        {/* Name + article */}
                                        <td className="px-4 sm:px-6 py-3 sm:py-4">
                                            <div className="flex items-center gap-3">
                                                <div
                                                    className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                                                    style={{ backgroundColor: '#EAF3FD' }}
                                                >
                                                    <PlusCircle size={18} style={{ color: '#1E7FD8' }} />
                                                </div>
                                                <div>
                                                    <p className="font-semibold text-sm" style={{ color: '#1F2A44' }}>{item.name}</p>
                                                    <p className="text-xs" style={{ color: '#6B7A90' }}>
                                                        Article : {item.menu_item_name}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>

                                        {/* Price */}
                                        <td className="px-4 sm:px-6 py-3 sm:py-4 text-center">
                                            <span className="text-sm font-bold" style={{ color: '#1E7FD8' }}>
                                                +{item.price.toFixed(0)} DA
                                            </span>
                                        </td>

                                        {/* Period or standard */}
                                        {hasPeriod ? (
                                            <td className="px-4 sm:px-6 py-3 sm:py-4 text-center">
                                                <div>
                                                    <span className="text-lg font-bold" style={{ color: '#1E7FD8' }}>{item.period}</span>
                                                    <p className="text-xs" style={{ color: '#6B7A90' }}>
                                                        {item.revenue_period.toFixed(0)} DA
                                                    </p>
                                                </div>
                                            </td>
                                        ) : (
                                            <>
                                                <td className="px-4 sm:px-6 py-3 sm:py-4 text-center">
                                                    <span
                                                        className="text-base font-bold"
                                                        style={{ color: item.today > 0 ? '#1E7FD8' : '#6B7A90' }}
                                                    >
                                                        {item.today}
                                                    </span>
                                                    {item.today > 0 && (
                                                        <p className="text-xs" style={{ color: '#6B7A90' }}>{item.revenue_today.toFixed(0)} DA</p>
                                                    )}
                                                </td>
                                                <td className="px-4 sm:px-6 py-3 sm:py-4 text-center">
                                                    <span className="text-base font-bold" style={{ color: '#1F2A44' }}>{item.month}</span>
                                                    <p className="text-xs" style={{ color: '#6B7A90' }}>{item.revenue_month.toFixed(0)} DA</p>
                                                </td>
                                            </>
                                        )}

                                        {/* Annual */}
                                        <td className="px-4 sm:px-6 py-3 sm:py-4 text-center">
                                            <div className="flex items-center justify-center gap-1.5">
                                                <span className="text-base font-bold" style={{ color: '#1F2A44' }}>{item.year}</span>
                                                {item.year > 50 && (
                                                    <div className="w-2 h-2 rounded-full bg-green-500" />
                                                )}
                                            </div>
                                        </td>

                                        {/* Annual revenue */}
                                        <td className="px-4 sm:px-6 py-3 sm:py-4 text-center">
                                            <span className="text-sm font-bold" style={{ color: '#10B981' }}>
                                                {item.revenue_year.toFixed(0)} DA
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

        </div>
    );
}
