import { useState, useEffect } from 'react';
import { Package, Search, Download, Activity, RefreshCw, Calendar, X, AlertCircle, ChevronDown } from 'lucide-react';
import { getMenuItemMovement, type MenuItemMovement } from '../../shared/api/analytics';
import { FaExchangeAlt } from 'react-icons/fa';

export default function MenuItemMovementPage() {
    const [movement, setMovement] = useState<MenuItemMovement[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('All');
    const [refreshing, setRefreshing] = useState(false);

    // Date Range State
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    const fetchMovement = async () => {
        try {
            const data = await getMenuItemMovement(startDate || undefined, endDate || undefined);
            setMovement(data);
        } catch (error) {
            console.error('Error:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchMovement();
    }, [startDate, endDate]);

    const handleRefresh = () => {
        setRefreshing(true);
        fetchMovement();
    };

    const filteredMovement = movement.filter(item => {
        const matchesSearch = (item.name || '').toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = categoryFilter === 'All' || item.category === categoryFilter;
        return matchesSearch && matchesCategory;
    });

    const categories = ['All', ...new Set(movement.map(item => item.category))];

    const categoryLabel = (cat: string) => (cat === 'All' ? 'Toutes les catégories' : cat);

    if (loading && !refreshing) {
        return (
            <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
                <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                        <RefreshCw size={32} className="animate-spin mx-auto mb-4" style={{ color: '#1E7FD8' }} />
                        <p style={{ color: '#6B7A90' }}>Chargement des mouvements des produits...</p>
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
                            <FaExchangeAlt /> Mouvements des Produits
                        </h1>
                        <p className="text-sm sm:text-base" style={{ color: '#6B7A90' }}>
                            Analysez les volumes de ventes par période personnalisée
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
                        placeholder="Rechercher un produit..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 rounded-lg border focus:outline-none transition-all"
                        style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                    />
                </div>

                {/* Category Filter */}
                <div className="relative">
                    <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="pl-4 pr-10 py-2 rounded-lg border focus:outline-none cursor-pointer appearance-none"
                        style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                    >
                        {categories.map(cat => (
                            <option key={cat} value={cat}>{categoryLabel(cat)}</option>
                        ))}
                    </select>
                    <ChevronDown
                        size={16}
                        className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        style={{ color: '#6B7A90' }}
                    />
                </div>

                {/* Status badge */}
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg" style={{ backgroundColor: '#EAF3FD', border: '1px solid #4DB3E6' }}>
                    <Activity size={16} style={{ color: '#1E7FD8' }} />
                    <span className="text-xs font-semibold" style={{ color: '#1E7FD8' }}>
                        {filteredMovement.length} produits
                    </span>
                </div>
            </div>

            {/* Date Range Bar */}
            <div className="bg-white rounded-lg border p-4 mb-6 flex flex-wrap items-center gap-4" style={{ borderColor: '#4DB3E6' }}>
                <div className="flex items-center gap-2">
                    <Calendar size={16} style={{ color: '#1E7FD8' }} />
                    <span className="text-sm font-medium" style={{ color: '#1F2A44' }}>Filtrer par dates :</span>
                </div>
                <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="px-3 py-2 rounded-lg border focus:outline-none transition-all text-sm"
                    style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                />
                <span style={{ color: '#6B7A90' }}>au</span>
                <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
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
            </div>

            {/* Refreshing Overlay */}
            {refreshing && (
                <div className="flex items-center justify-center py-6">
                    <RefreshCw size={24} className="animate-spin" style={{ color: '#1E7FD8' }} />
                </div>
            )}

            {/* Table */}
            {filteredMovement.length === 0 ? (
                <div className="bg-white rounded-lg border p-12 text-center" style={{ borderColor: '#4DB3E6' }}>
                    <Package size={48} className="mx-auto mb-4" style={{ color: '#6B7A90' }} />
                    <p className="text-lg font-medium mb-2" style={{ color: '#1F2A44' }}>Aucun produit trouvé</p>
                    <p style={{ color: '#6B7A90' }}>Ajustez vos filtres ou la période sélectionnée</p>
                </div>
            ) : (
                <div className="bg-white rounded-lg border overflow-hidden" style={{ borderColor: '#4DB3E6' }}>
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead style={{ background: 'linear-gradient(135deg, #EAF3FD, #FFFFFF)' }}>
                                <tr>
                                    <th className="px-4 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Produit</th>
                                    <th className="px-4 sm:px-6 py-3 sm:py-4 text-center text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Catégorie</th>

                                    {startDate && endDate ? (
                                        <th className="px-4 sm:px-6 py-3 sm:py-4 text-center text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>
                                            Période sélectionnée
                                        </th>
                                    ) : (
                                        <>
                                            <th className="px-4 sm:px-6 py-3 sm:py-4 text-center text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Aujourd'hui</th>
                                            <th className="px-4 sm:px-6 py-3 sm:py-4 text-center text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Ce mois</th>
                                        </>
                                    )}
                                    <th className="px-4 sm:px-6 py-3 sm:py-4 text-center text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Total annuel</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredMovement.map((item) => (
                                    <tr
                                        key={item.id}
                                        className="border-t hover:bg-gray-50 transition-colors"
                                        style={{ borderColor: '#EAF3FD' }}
                                    >
                                        <td className="px-4 sm:px-6 py-3 sm:py-4">
                                            <div className="flex items-center gap-3">
                                                <div
                                                    className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                                                    style={{ backgroundColor: '#EAF3FD' }}
                                                >
                                                    <Package size={18} style={{ color: '#1E7FD8' }} />
                                                </div>
                                                <div>
                                                    <p className="font-semibold text-sm" style={{ color: '#1F2A44' }}>{item.name}</p>
                                                    <p className="text-xs" style={{ color: '#6B7A90' }}>{item.price?.toFixed(2)} DA</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 sm:px-6 py-3 sm:py-4 text-center">
                                            <span
                                                className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold"
                                                style={{ backgroundColor: '#EFF6FF', color: '#3B82F6', border: '1px solid #BFDBFE' }}
                                            >
                                                {item.category}
                                            </span>
                                        </td>

                                        {startDate && endDate ? (
                                            <td className="px-4 sm:px-6 py-3 sm:py-4 text-center">
                                                <span className="text-lg font-bold" style={{ color: '#1E7FD8' }}>
                                                    {item.period}
                                                </span>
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
                                                </td>
                                                <td className="px-4 sm:px-6 py-3 sm:py-4 text-center">
                                                    <span className="text-base font-bold" style={{ color: '#1F2A44' }}>{item.month}</span>
                                                </td>
                                            </>
                                        )}

                                        <td className="px-4 sm:px-6 py-3 sm:py-4 text-center">
                                            <div className="flex items-center justify-center gap-1.5">
                                                <span className="text-base font-bold" style={{ color: '#1F2A44' }}>{item.year}</span>
                                                {item.year > 100 && (
                                                    <div className="w-2 h-2 rounded-full bg-green-500" />
                                                )}
                                            </div>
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
