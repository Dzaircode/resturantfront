import React, { useState, useEffect } from 'react';
import { Search, RefreshCw, Edit, X, Save, Loader2, AlertCircle, Package, TrendingDown, CheckCircle2, ChevronDown } from 'lucide-react';
import { getIngredientStocks, patchIngredientStock } from '../../shared/api/ingredient-stock';
import type { IngredientStock } from '../../shared/api/ingredient-stock';
import { getIngredients } from '../../shared/api/ingredients';
import type { Ingredient } from '../../shared/api/ingredients';
import { FaBoxes } from 'react-icons/fa';

export default function IngredientStockManagement() {
  const [stocks, setStocks] = useState<IngredientStock[]>([]);
  const [, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Fetch stocks and ingredients
  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [stocksData, ingredientsData] = await Promise.all([
        getIngredientStocks(),
        getIngredients(),
      ]);
      setStocks(stocksData);
      setIngredients(ingredientsData);
    } catch (err: any) {
      setError(err.message || 'Échec du chargement des données');
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Unique units for filter
  const availableUnits = [...new Set(
    stocks.map(s => s.ingredient_unit || s.ingredient?.unit).filter(Boolean)
  )].sort() as string[];

  // Filter stocks
  const filteredStocks = stocks.filter((stock) => {
    const ingredientName = stock.ingredient_name || stock.ingredient?.name || '';
    const matchesSearch = ingredientName.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;

    if (statusFilter !== 'all') {
      const isLow = Number(stock.quantity) <= (Number(stock.reorder_level) || 0);
      if (statusFilter === 'critical' && !isLow) return false;
      if (statusFilter === 'ok' && isLow) return false;
    }

    if (unitFilter !== 'all') {
      const unit = stock.ingredient_unit || stock.ingredient?.unit || '';
      if (unit !== unitFilter) return false;
    }

    return true;
  });

  // Handle form submit
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingStock, setEditingStock] = useState<IngredientStock | null>(null);
  const [limitFormData, setLimitFormData] = useState({
    reorder_level: 0,
  });

  // Handle form submit for limit update
  const handleSubmitLimit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStock) return;

    try {
      setSubmitting(true);
      setError(null);

      await patchIngredientStock(editingStock.id, {
        reorder_level: limitFormData.reorder_level
      });

      setEditingStock(null);
      setIsModalOpen(false);
      await fetchData();
    } catch (err: any) {
      setError(err.message || 'Échec de la mise à jour du seuil');
      console.error('Error updating limit:', err);
    } finally {
      setSubmitting(false);
    }
  };

  // Handle edit limit
  const handleEditLimit = (stock: IngredientStock) => {
    setEditingStock(stock);
    setLimitFormData({
      reorder_level: stock.reorder_level || 0,
    });
    setIsModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">

      {/* Header */}
      <div className="mb-6 lg:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-2" style={{ color: '#1E7FD8' }}>
          <FaBoxes /> Stock des ingrédients
        </h1>
        <p className="text-sm sm:text-base" style={{ color: '#6B7A90' }}>
          Surveillez les niveaux de stock en temps réel et définissez des alertes de réapprovisionnement
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
          <AlertCircle size={20} className="text-red-600 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-red-800 font-medium">Erreur</p>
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

      {/* Filters Bar */}
      <div className="bg-white rounded-lg border p-4 mb-6 flex flex-wrap items-center gap-4" style={{ borderColor: '#4DB3E6' }}>
        {/* Search */}
        <div className="relative flex-1 min-w-[250px]">
          <Search
            size={20}
            className="absolute left-3 top-1/2 transform -translate-y-1/2"
            style={{ color: '#6B7A90' }}
          />
          <input
            type="text"
            placeholder="Filtrer par nom d'ingrédient..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border focus:outline-none transition-all"
            style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
          />
        </div>

        {/* Status Filter Dropdown */}
        <div className="relative min-w-[180px]">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full pl-4 pr-10 py-2 rounded-lg border focus:outline-none transition-all appearance-none cursor-pointer text-sm font-semibold"
            style={{ borderColor: '#4DB3E6', color: '#1E7FD8', backgroundColor: '#FFFFFF' }}
          >
            <option value="all">Tous les statuts</option>
            <option value="ok">✅ En stock</option>
            <option value="critical">⚠️ Critique</option>
          </select>
          <ChevronDown
            size={18}
            className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: '#1E7FD8' }}
          />
        </div>

        {/* Unit Filter Dropdown */}
        <div className="relative min-w-[160px]">
          <select
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            className="w-full pl-4 pr-10 py-2 rounded-lg border focus:outline-none transition-all appearance-none cursor-pointer text-sm font-semibold"
            style={{ borderColor: '#4DB3E6', color: '#1E7FD8', backgroundColor: '#FFFFFF' }}
          >
            <option value="all">Toutes les unités</option>
            {availableUnits.map(unit => (
              <option key={unit} value={unit}>{unit}</option>
            ))}
          </select>
          <ChevronDown
            size={18}
            className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: '#1E7FD8' }}
          />
        </div>

        {/* Refresh */}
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
          {loading ? 'Chargement...' : 'Actualiser'}
        </button>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <RefreshCw size={32} className="animate-spin mx-auto mb-4" style={{ color: '#1E7FD8' }} />
            <p style={{ color: '#6B7A90' }}>Chargement des niveaux de stock...</p>
          </div>
        </div>
      )}

      {/* Stocks Table */}
      {!loading && (
        filteredStocks.length === 0 ? (
          <div className="bg-white rounded-lg border p-12 text-center" style={{ borderColor: '#4DB3E6' }}>
            <Package size={48} className="mx-auto mb-4" style={{ color: '#6B7A90' }} />
            <p className="text-lg font-medium mb-2" style={{ color: '#1F2A44' }}>Aucun enregistrement trouvé</p>
            <p style={{ color: '#6B7A90' }}>
              {searchQuery ? 'Aucun stock ne correspond à vos critères de recherche' : 'Aucun stock enregistré pour l\'instant'}
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-lg border overflow-hidden" style={{ borderColor: '#4DB3E6' }}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px]">
                <thead style={{ background: 'linear-gradient(135deg, #EAF3FD, #FFFFFF)' }}>
                  <tr>
                    <th className="px-4 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Ingrédient</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Quantité actuelle</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Seuil d'alerte</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Statut</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStocks.map((stock) => {
                    const isLow = Number(stock.quantity) <= (Number(stock.reorder_level) || 0);
                    const unit = stock.ingredient_unit || stock.ingredient?.unit || 'N/A';

                    return (
                      <tr
                        key={stock.id}
                        className="border-t hover:bg-gray-50 transition-colors"
                        style={{ borderColor: '#EAF3FD' }}
                      >
                        <td className="px-4 sm:px-6 py-3 sm:py-4">
                          <div>
                            <span className="font-semibold text-sm" style={{ color: '#1F2A44' }}>
                              {stock.ingredient_name || stock.ingredient?.name || 'Ingrédient inconnu'}
                            </span>
                            <p className="text-xs mt-0.5" style={{ color: '#6B7A90' }}>
                              ID: #{stock.id.toString().padStart(4, '0')}
                            </p>
                          </div>
                        </td>
                        <td className="px-4 sm:px-6 py-3 sm:py-4">
                          <div className="flex items-baseline gap-1">
                            <span
                              className="text-lg font-bold"
                              style={{ color: isLow ? '#EF4444' : '#1F2A44' }}
                            >
                              {Number(stock.quantity).toFixed(2)}
                            </span>
                            <span className="text-xs font-medium uppercase" style={{ color: '#6B7A90' }}>
                              {unit}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 sm:px-6 py-3 sm:py-4">
                          <span
                            className="px-3 py-0.5 rounded-full text-xs font-bold"
                            style={{ backgroundColor: '#EAF3FD', color: '#1E7FD8', border: '1px solid #4DB3E6' }}
                          >
                            {stock.reorder_level ? `${Number(stock.reorder_level).toFixed(2)} ${unit}` : 'Désactivé'}
                          </span>
                        </td>
                        <td className="px-4 sm:px-6 py-3 sm:py-4">
                          {isLow ? (
                            <div className="flex items-center gap-1.5">
                              <TrendingDown size={14} className="text-red-500" />
                              <span className="text-xs font-bold text-red-500 uppercase">Critique</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <CheckCircle2 size={14} className="text-green-500" />
                              <span className="text-xs font-bold text-green-500 uppercase">En stock</span>
                            </div>
                          )}
                        </td>
                        <td className="px-4 sm:px-6 py-3 sm:py-4">
                          <div className="flex justify-end">
                            <button
                              onClick={() => handleEditLimit(stock)}
                              className="px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 text-sm font-medium"
                              style={{ backgroundColor: '#EFF6FF', color: '#3B82F6' }}
                              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#DBEAFE'; }}
                              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#EFF6FF'; }}
                              title="Modifier le seuil"
                            >
                              <Edit size={14} />
                              <span className="hidden sm:inline">Modifier</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {/* Edit Limit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg border max-w-md w-full" style={{ borderColor: '#4DB3E6' }}>
            {/* Modal Header */}
            <div className="px-6 py-4 border-b flex justify-between items-center" style={{ borderColor: '#4DB3E6' }}>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg" style={{ backgroundColor: '#EAF3FD' }}>
                  <TrendingDown size={18} style={{ color: '#1E7FD8' }} />
                </div>
                <h2 className="text-lg font-bold" style={{ color: '#1F2A44' }}>
                  Définir le seuil d'alerte
                </h2>
              </div>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setEditingStock(null);
                }}
                className="p-1 rounded-lg hover:bg-gray-100 transition-colors"
                style={{ color: '#6B7A90' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitLimit} className="p-6 space-y-5">
              {/* Info box */}
              <div
                className="p-3 rounded-lg border"
                style={{ borderColor: '#4DB3E6', backgroundColor: '#EAF3FD' }}
              >
                <p className="text-sm" style={{ color: '#1F2A44' }}>
                  Quantité minimale pour <strong>{editingStock?.ingredient_name || editingStock?.ingredient?.name}</strong> avant de déclencher une alerte de réapprovisionnement.
                </p>
              </div>

              {/* Reorder Level */}
              <div>
                <div className="flex justify-between items-end mb-1">
                  <label className="text-sm font-medium" style={{ color: '#1F2A44' }}>
                    Niveau de seuil <span className="text-red-500">*</span>
                  </label>
                  <span className="text-xs font-medium" style={{ color: '#1E7FD8' }}>
                    Unité : {editingStock?.ingredient_unit || editingStock?.ingredient?.unit}
                  </span>
                </div>
                <input
                  type="number"
                  required
                  step="0.01"
                  min="0"
                  className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all font-bold text-lg"
                  style={{ borderColor: '#4DB3E6', color: '#1E7FD8' }}
                  value={limitFormData.reorder_level}
                  onChange={(e) => setLimitFormData({ ...limitFormData, reorder_level: parseFloat(e.target.value) || 0 })}
                  placeholder="0.00"
                />
              </div>

              {/* Form Actions */}
              <div className="flex gap-3 pt-2 border-t" style={{ borderColor: '#4DB3E6' }}>
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingStock(null);
                  }}
                  className="flex-1 px-4 py-2 rounded-lg font-medium transition-all border"
                  style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#EAF3FD'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                  disabled={submitting}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-[2] px-4 py-2 rounded-lg font-semibold text-white transition-all flex items-center justify-center gap-2"
                  style={{ backgroundColor: '#1E7FD8' }}
                  onMouseEnter={(e) => { if (!submitting) e.currentTarget.style.backgroundColor = '#1769B8'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#1E7FD8'; }}
                  disabled={submitting}
                >
                  {submitting ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <>
                      <Save size={18} />
                      Enregistrer
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
