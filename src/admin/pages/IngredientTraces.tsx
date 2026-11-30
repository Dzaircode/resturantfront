import { useState, useEffect, useCallback } from 'react';
import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Clock,
  Package,
  User,
  History,
  Filter,
  X,
  AlertCircle,
  Calendar,
  Hash,
  Scale,
  ChevronDown,
} from 'lucide-react';
import { getIngredientTraces } from '../../shared/api/ingredient-traces';
import type { IngredientTrace, IngredientTraceFilters } from '../../shared/api/ingredient-traces';
import { getIngredients } from '../../shared/api/ingredients';
import { FaHistory } from 'react-icons/fa';

export default function IngredientTracesManagement() {
  const [traces, setTraces] = useState<IngredientTrace[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalTraces, setTotalTraces] = useState<number>(0);
  const pageSize = 20;

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedIngredient, setSelectedIngredient] = useState<number | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<string>('');
  const [showFilters, setShowFilters] = useState<boolean>(false);

  // Ingredients list for filter dropdown
  const [ingredients, setIngredients] = useState<Array<{ id: number; name: string }>>([]);
  const [loadingIngredients, setLoadingIngredients] = useState<boolean>(false);

  // Fetch ingredients for filter
  const fetchIngredients = useCallback(async () => {
    try {
      setLoadingIngredients(true);
      const data = await getIngredients();
      setIngredients(data.map(ing => ({ id: ing.id, name: ing.name })));
    } catch (err) {
      console.error('Error fetching ingredients:', err);
    } finally {
      setLoadingIngredients(false);
    }
  }, []);

  // Fetch traces from API
  const fetchTraces = useCallback(async () => {
    try {
      setError(null);

      const filters: IngredientTraceFilters = {
        page: currentPage,
        page_size: pageSize,
      };

      if (selectedIngredient) {
        filters.ingredient = selectedIngredient;
      }

      if (selectedOrder.trim()) {
        const orderId = selectedOrder.replace('#', '').trim();
        if (orderId) {
          const orderNum = parseInt(orderId, 10);
          if (!isNaN(orderNum)) {
            filters.order = orderNum;
          }
        }
      }

      const response = await getIngredientTraces(filters);
      setTraces(response.traces || []);
      setTotalPages(response.total_pages || 1);
      setTotalTraces(response.total || 0);
    } catch (err: any) {
      console.error('Error fetching ingredient traces:', err);
      const errorMessage = err.message || 'Échec du chargement des traces d\'ingrédients. Veuillez réessayer.';

      if (err.response?.status === 401 || err.response?.status === 403) {
        setError('Authentification requise. Veuillez vous connecter en tant qu\'administrateur pour voir les traces d\'ingrédients.');
      } else {
        setError(errorMessage);
      }
      setTraces([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [currentPage, selectedIngredient, selectedOrder]);

  // Initial fetch
  useEffect(() => {
    setLoading(true);
    fetchIngredients();
    fetchTraces();
  }, [fetchTraces]);

  // Separate effect for ingredients (only fetch once)
  useEffect(() => {
    fetchIngredients();
  }, [fetchIngredients]);

  // Filter traces by search query
  const filteredTraces = traces.filter((trace) => {
    if (!searchQuery.trim()) return true;

    const query = searchQuery.toLowerCase();
    return (
      trace.ingredient_name?.toLowerCase().includes(query) ||
      trace.ingredient?.name?.toLowerCase().includes(query) ||
      trace.used_by_username?.toLowerCase().includes(query) ||
      trace.order_display?.toLowerCase().includes(query) ||
      `order #${trace.order_id}`.toLowerCase().includes(query) ||
      String(trace.order_id || '').includes(query)
    );
  });

  // Format date/time
  const formatDateTime = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleString('fr-FR', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateString;
    }
  };

  // Format relative time
  const formatRelativeTime = (dateString: string) => {
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMins < 1) return 'À l\'instant';
      if (diffMins < 60) return `il y a ${diffMins} min`;
      if (diffHours < 24) return `il y a ${diffHours} h`;
      if (diffDays < 7) return `il y a ${diffDays} j`;
      return formatDateTime(dateString);
    } catch {
      return dateString;
    }
  };

  // Handle refresh
  const handleRefresh = () => {
    setRefreshing(true);
    setCurrentPage(1);
    fetchTraces();
  };

  // Clear filters
  const clearFilters = () => {
    setSelectedIngredient(null);
    setSelectedOrder('');
    setSearchQuery('');
    setCurrentPage(1);
  };

  // Check if any filters are active
  const hasActiveFilters = selectedIngredient !== null || selectedOrder.trim() !== '';

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">

      {/* Header */}
      <div className="mb-6 lg:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-2" style={{ color: '#FF8C00' }}>
          <FaHistory /> Traçabilité des ingrédients
        </h1>
        <p className="text-sm sm:text-base" style={{ color: '#999999' }}>
          Historique de consommation des ingrédients et journaux des transactions de stock
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
          <AlertCircle size={20} className="text-red-600 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-red-800 font-medium">Erreur de suivi</p>
            <p className="text-red-600 text-sm">{error}</p>
          </div>
          <button
            onClick={() => setError(null)}
            className="ml-auto px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
          >
            Fermer
          </button>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-lg border p-4 flex items-center gap-4" style={{ borderColor: '#FFD700' }}>
          <div className="p-3 rounded-lg" style={{ backgroundColor: '#FFFAF0' }}>
            <History size={20} style={{ color: '#FF8C00' }} />
          </div>
          <div>
            <p className="text-xs font-medium" style={{ color: '#999999' }}>Journaux totaux</p>
            <p className="text-xl font-bold" style={{ color: '#333333' }}>{totalTraces.toLocaleString('fr-FR')}</p>
          </div>
        </div>
        <div className="bg-white rounded-lg border p-4 flex items-center gap-4" style={{ borderColor: '#FFD700' }}>
          <div className="p-3 rounded-lg" style={{ backgroundColor: '#FFFAF0' }}>
            <Calendar size={20} style={{ color: '#FF8C00' }} />
          </div>
          <div>
            <p className="text-xs font-medium" style={{ color: '#999999' }}>Plage de données</p>
            <p className="text-xl font-bold" style={{ color: '#333333' }}>Page {currentPage} / {totalPages}</p>
          </div>
        </div>
        <div className="bg-white rounded-lg border p-4 flex items-center gap-4" style={{ borderColor: '#FFD700' }}>
          <div className="p-3 rounded-lg" style={{ backgroundColor: '#FFFAF0' }}>
            <Filter size={20} style={{ color: '#FF8C00' }} />
          </div>
          <div>
            <p className="text-xs font-medium" style={{ color: '#999999' }}>Éléments visibles</p>
            <p className="text-xl font-bold" style={{ color: '#333333' }}>{filteredTraces.length}</p>
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-lg border p-4 mb-6 flex flex-wrap items-center gap-4" style={{ borderColor: '#FFD700' }}>
        {/* Search */}
        <div className="relative flex-1 min-w-[250px]">
          <Search
            size={20}
            className="absolute left-3 top-1/2 transform -translate-y-1/2"
            style={{ color: '#999999' }}
          />
          <input
            type="text"
            placeholder="Rechercher par ingrédient, commande ou nom du personnel..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border focus:outline-none transition-all"
            style={{ borderColor: '#FFD700', color: '#333333' }}
          />
        </div>

        {/* Filter Toggle */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="px-4 py-2 rounded-lg border font-medium flex items-center gap-2 transition-all"
          style={{
            borderColor: '#FFD700',
            backgroundColor: showFilters || hasActiveFilters ? '#FF8C00' : 'transparent',
            color: showFilters || hasActiveFilters ? '#FFFFFF' : '#FF8C00',
          }}
        >
          <Filter size={18} />
          Filtres
          {hasActiveFilters && (
            <span
              className="text-xs px-2 py-0.5 rounded-full font-bold"
              style={{
                backgroundColor: 'rgba(255,255,255,0.2)',
                color: '#FFFFFF',
              }}
            >
              {[selectedIngredient, selectedOrder].filter(Boolean).length}
            </span>
          )}
        </button>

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
          {refreshing ? 'Synchro...' : 'Actualiser'}
        </button>
      </div>

      {/* Advanced Filter Panel */}
      {showFilters && (
        <div className="bg-white rounded-lg border p-6 mb-6" style={{ borderColor: '#FFD700' }}>
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-semibold flex items-center gap-2" style={{ color: '#FF8C00' }}>
              <Filter size={16} /> Paramètres avancés
            </h3>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="text-xs font-medium hover:underline"
                style={{ color: '#FF8C00' }}
              >
                Réinitialiser les filtres
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>Ingrédient</label>
              <div className="relative">
                <select
                  value={selectedIngredient || ''}
                  onChange={(e) => {
                    setSelectedIngredient(e.target.value ? parseInt(e.target.value, 10) : null);
                    setCurrentPage(1);
                  }}
                  className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all appearance-none cursor-pointer"
                  style={{ borderColor: '#FFD700', color: '#333333' }}
                  disabled={loadingIngredients}
                >
                  <option value="">Tous les ingrédients</option>
                  {ingredients.map((ing) => (
                    <option key={ing.id} value={ing.id}>{ing.name}</option>
                  ))}
                </select>
                <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#999999' }} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>Référence commande</label>
              <div className="relative">
                <Hash className="absolute left-3 top-1/2 -translate-y-1/2" size={16} style={{ color: '#999999' }} />
                <input
                  type="text"
                  placeholder="ex. 1024"
                  value={selectedOrder}
                  onChange={(e) => {
                    setSelectedOrder(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full pl-10 pr-4 py-2 rounded-lg border focus:outline-none transition-all"
                  style={{ borderColor: '#FFD700', color: '#333333' }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <RefreshCw size={32} className="animate-spin mx-auto mb-4" style={{ color: '#FF8C00' }} />
            <p style={{ color: '#999999' }}>Chargement de l'historique...</p>
          </div>
        </div>
      )}

      {/* Table Content */}
      {!loading && (
        filteredTraces.length === 0 ? (
          <div className="bg-white rounded-lg border p-12 text-center" style={{ borderColor: '#FFD700' }}>
            <Package size={48} className="mx-auto mb-4" style={{ color: '#999999' }} />
            <p className="text-lg font-medium mb-2" style={{ color: '#333333' }}>Aucun journal trouvé</p>
            <p style={{ color: '#999999' }}>
              {searchQuery || hasActiveFilters
                ? 'Aucune trace ne correspond aux filtres spécifiés'
                : 'Aucune transaction d\'ingrédients enregistrée pour l\'instant'}
            </p>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-lg border overflow-hidden mb-6" style={{ borderColor: '#FFD700' }}>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px]">
                  <thead style={{ background: 'linear-gradient(135deg, #FFFAF0, #FFFFFF)' }}>
                    <tr>
                      <th className="px-4 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#FF8C00' }}>Date / Heure</th>
                      <th className="px-4 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#FF8C00' }}>Ingrédient</th>
                      <th className="px-4 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#FF8C00' }}>Transaction</th>
                      <th className="px-4 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#FF8C00' }}>Référence</th>
                      <th className="px-4 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#FF8C00' }}>Opérateur</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTraces.map((trace) => {
                      const unit = trace.ingredient_unit || trace.ingredient?.unit || '';
                      return (
                        <tr
                          key={trace.id}
                          className="border-t hover:bg-gray-50 transition-colors"
                          style={{ borderColor: '#FFFAF0' }}
                        >
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex items-center gap-2">
                              <Clock size={14} style={{ color: '#FF8C00' }} />
                              <div>
                                <p className="text-sm font-semibold" style={{ color: '#333333' }}>{formatRelativeTime(trace.timestamp)}</p>
                                <p className="text-xs" style={{ color: '#999999' }}>{formatDateTime(trace.timestamp)}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex items-center gap-2">
                              <Scale size={14} style={{ color: '#FF8C00' }} />
                              <span className="text-sm font-semibold" style={{ color: '#333333' }}>
                                {trace.ingredient_name || trace.ingredient?.name || 'Ingrédient inconnu'}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div>
                              <div className="flex items-baseline gap-1">
                                <span className="text-base font-bold text-red-500">-{trace.quantity_used}</span>
                                <span className="text-xs" style={{ color: '#999999' }}>{unit}</span>
                              </div>
                              <div className="flex items-center gap-1 mt-0.5">
                                <span className="text-xs" style={{ color: '#999999' }}>Stock :</span>
                                <span
                                  className="text-xs font-medium px-1.5 py-0.5 rounded"
                                  style={{ backgroundColor: '#FFFAF0', color: '#333333', border: '1px solid #FFD700' }}
                                >
                                  {trace.stock_before} → {trace.stock_after}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            {trace.order_id ? (
                              <span
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold"
                                style={{ backgroundColor: '#EFF6FF', color: '#3B82F6', border: '1px solid #BFDBFE' }}
                              >
                                <Hash size={12} />
                                Commande #{trace.order_id}
                              </span>
                            ) : (
                              <span
                                className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
                                style={{ backgroundColor: '#F3F4F6', color: '#6B7280' }}
                              >
                                Manuel
                              </span>
                            )}
                            {trace.notes && (
                              <p className="text-xs mt-1 max-w-[200px] truncate" style={{ color: '#999999' }}>{trace.notes}</p>
                            )}
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex items-center gap-2">
                              <User size={14} style={{ color: '#999999' }} />
                              <span className="text-sm" style={{ color: '#333333' }}>
                                {trace.used_by_username || 'Système'}
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination */}
            {totalPages > 0 && (
              <div className="bg-white rounded-lg border p-4 flex items-center justify-between flex-wrap gap-4" style={{ borderColor: '#FFD700' }}>
                <p className="text-sm" style={{ color: '#999999' }}>
                  Page {currentPage} sur {totalPages} • {totalTraces} journaux au total
                </p>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                    disabled={currentPage === 1 || loading}
                    className="p-2 rounded-lg border transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ borderColor: '#FFD700', color: '#FF8C00' }}
                  >
                    <ChevronLeft size={18} />
                  </button>

                  {(() => {
                    const maxVisiblePages = 5;
                    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
                    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

                    if (endPage - startPage < maxVisiblePages - 1) {
                      startPage = Math.max(1, endPage - maxVisiblePages + 1);
                    }

                    const pages = [];

                    if (startPage > 1) {
                      pages.push(
                        <button
                          key={1}
                          onClick={() => setCurrentPage(1)}
                          disabled={loading}
                          className="w-10 h-10 rounded-lg font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          style={{
                            backgroundColor: currentPage === 1 ? '#FF8C00' : 'transparent',
                            color: currentPage === 1 ? '#FFFFFF' : '#333333',
                            border: `1px solid ${currentPage === 1 ? '#FF8C00' : '#FFD700'}`
                          }}
                        >
                          1
                        </button>
                      );
                      if (startPage > 2) {
                        pages.push(
                          <span key="ellipsis1" className="px-2" style={{ color: '#999999' }}>...</span>
                        );
                      }
                    }

                    for (let i = startPage; i <= endPage; i++) {
                      pages.push(
                        <button
                          key={i}
                          onClick={() => setCurrentPage(i)}
                          disabled={loading}
                          className="w-10 h-10 rounded-lg font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          style={{
                            backgroundColor: currentPage === i ? '#FF8C00' : 'transparent',
                            color: currentPage === i ? '#FFFFFF' : '#333333',
                            border: `1px solid ${currentPage === i ? '#FF8C00' : '#FFD700'}`
                          }}
                        >
                          {i}
                        </button>
                      );
                    }

                    if (endPage < totalPages) {
                      if (endPage < totalPages - 1) {
                        pages.push(
                          <span key="ellipsis2" className="px-2" style={{ color: '#999999' }}>...</span>
                        );
                      }
                      pages.push(
                        <button
                          key={totalPages}
                          onClick={() => setCurrentPage(totalPages)}
                          disabled={loading}
                          className="w-10 h-10 rounded-lg font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          style={{
                            backgroundColor: currentPage === totalPages ? '#FF8C00' : 'transparent',
                            color: currentPage === totalPages ? '#FFFFFF' : '#333333',
                            border: `1px solid ${currentPage === totalPages ? '#FF8C00' : '#FFD700'}`
                          }}
                        >
                          {totalPages}
                        </button>
                      );
                    }

                    return pages;
                  })()}

                  <button
                    onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages || loading}
                    className="p-2 rounded-lg border transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ borderColor: '#FFD700', color: '#FF8C00' }}
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            )}
          </>
        )
      )}

    </div>
  );
}
