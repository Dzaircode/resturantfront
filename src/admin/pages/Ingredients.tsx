import React, { useState, useEffect } from 'react';
import { Search, RefreshCw, Plus, Edit, Trash2, X, Save, Loader2, AlertCircle, ShoppingBag, Truck, ChevronDown } from 'lucide-react';
import { getIngredients, createIngredient, updateIngredient, deleteIngredient } from '../../shared/api/ingredients';
import type { Ingredient, CreateIngredientData } from '../../shared/api/ingredients';
import { getSuppliers } from '../../shared/api/suppliers';
import type { Supplier } from '../../shared/api/suppliers';
import { FaCarrot } from 'react-icons/fa';

export default function IngredientsManagement() {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingIngredient, setEditingIngredient] = useState<Ingredient | null>(null);
  const [formData, setFormData] = useState<CreateIngredientData>({
    name: '',
    unit: 'kg',
    supplier_ids: [],
    is_supplement: false,
  });
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);

  // Fetch ingredients
  const fetchIngredients = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getIngredients();
      setIngredients(data);
    } catch (err: any) {
      setError(err.message || 'Échec du chargement des ingrédients');
      console.error('Error fetching ingredients:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch suppliers
  const fetchSuppliers = async () => {
    try {
      const data = await getSuppliers();
      setSuppliers(data);
    } catch (err: any) {
      console.error('Error fetching suppliers:', err);
    }
  };

  useEffect(() => {
    fetchIngredients();
    fetchSuppliers();
  }, []);

  // Filter ingredients
  const filteredIngredients = ingredients.filter((ingredient) => {
    const matchesSearch =
      ingredient.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ingredient.unit.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;
    if (unitFilter !== 'all' && ingredient.unit !== unitFilter) return false;
    if (typeFilter === 'supplement' && !ingredient.is_supplement) return false;
    if (typeFilter === 'standard' && ingredient.is_supplement) return false;
    return true;
  });

  // Handle form submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError(null);

      if (editingIngredient) {
        await updateIngredient(editingIngredient.id, formData);
      } else {
        await createIngredient(formData);
      }

      setFormData({ name: '', unit: 'kg', supplier_ids: [], is_supplement: false });
      setEditingIngredient(null);
      setIsModalOpen(false);
      await fetchIngredients();
    } catch (err: any) {
      setError(err.message || "Échec de l'enregistrement de l'ingrédient");
      console.error('Error saving ingredient:', err);
    } finally {
      setSubmitting(false);
    }
  };

  // Handle edit
  const handleEdit = (ingredient: Ingredient) => {
    setEditingIngredient(ingredient);
    setFormData({
      name: ingredient.name,
      unit: ingredient.unit,
      supplier_ids: ingredient.supplier_ids || [],
      is_supplement: ingredient.is_supplement || false,
    });
    setIsModalOpen(true);
  };

  // Handle delete
  const handleDelete = async (id: number) => {
    try {
      setError(null);
      await deleteIngredient(id);
      setDeleteConfirm(null);
      await fetchIngredients();
    } catch (err: any) {
      setError(err.message || "Échec de la suppression de l'ingrédient");
      console.error('Error deleting ingredient:', err);
    }
  };

  // Open modal for new ingredient
  const openNewModal = () => {
    setEditingIngredient(null);
    setFormData({ name: '', unit: 'kg', supplier_ids: [], is_supplement: false });
    setIsModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">

      {/* Header */}
      <div className="mb-6 lg:mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-2" style={{ color: '#FF8C00' }}>
              <FaCarrot /> Ingrédients bruts
            </h1>
            <p className="text-sm sm:text-base" style={{ color: '#999999' }}>
              Composants d'inventaire et normes de mesure
            </p>
          </div>
          <button
            onClick={openNewModal}
            className="px-4 py-2 rounded-lg font-semibold text-white transition-all flex items-center gap-2 self-start sm:self-auto"
            style={{ backgroundColor: '#FF8C00' }}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#E67E00'; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FF8C00'; }}
          >
            <Plus size={18} />
            Ajouter un ingrédient
          </button>
        </div>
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
            placeholder="Rechercher des matières premières..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border focus:outline-none transition-all"
            style={{ borderColor: '#FFD700', color: '#333333' }}
          />
        </div>

        {/* Unit Filter */}
        <div className="relative min-w-[160px]">
          <select
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            className="w-full pl-4 pr-10 py-2 rounded-lg border focus:outline-none transition-all appearance-none cursor-pointer text-sm font-semibold"
            style={{ borderColor: '#FFD700', color: '#FF8C00', backgroundColor: '#FFFFFF' }}
          >
            <option value="all">Toutes les unités</option>
            <option value="kg">kg</option>
            <option value="l">litres</option>
            <option value="g">grammes</option>
            <option value="ml">ml</option>
            <option value="piece">pièce</option>
          </select>
          <ChevronDown size={18} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#FF8C00' }} />
        </div>

        {/* Type Filter */}
        <div className="relative min-w-[160px]">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full pl-4 pr-10 py-2 rounded-lg border focus:outline-none transition-all appearance-none cursor-pointer text-sm font-semibold"
            style={{ borderColor: '#FFD700', color: '#FF8C00', backgroundColor: '#FFFFFF' }}
          >
            <option value="all">Tous les types</option>
            <option value="standard">Standard</option>
            <option value="supplement">Supplément</option>
          </select>
          <ChevronDown size={18} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#FF8C00' }} />
        </div>

        {/* Refresh */}
        <button
          onClick={fetchIngredients}
          disabled={loading}
          className="px-4 py-2 rounded-lg border font-medium flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ borderColor: '#FFD700', color: '#FF8C00' }}
          onMouseEnter={(e) => {
            if (!loading) e.currentTarget.style.backgroundColor = '#FFFAF0';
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
            <RefreshCw size={32} className="animate-spin mx-auto mb-4" style={{ color: '#FF8C00' }} />
            <p style={{ color: '#999999' }}>Chargement des ingrédients...</p>
          </div>
        </div>
      )}

      {/* Ingredients Table */}
      {!loading && (
        filteredIngredients.length === 0 ? (
          <div className="bg-white rounded-lg border p-12 text-center" style={{ borderColor: '#FFD700' }}>
            <Search size={48} className="mx-auto mb-4" style={{ color: '#999999' }} />
            <p className="text-lg font-medium mb-2" style={{ color: '#333333' }}>Inventaire vide</p>
            <p style={{ color: '#999999' }}>
              {searchQuery ? 'Aucun ingrédient correspondant à vos critères' : 'Aucun ingrédient enregistré pour l\'instant'}
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-lg border overflow-hidden" style={{ borderColor: '#FFD700' }}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead style={{ background: 'linear-gradient(135deg, #FFFAF0, #FFFFFF)' }}>
                  <tr>
                    <th className="px-4 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#FF8C00' }}>ID</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#FF8C00' }}>Nom</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#FF8C00' }}>Unité</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#FF8C00' }}>Fournisseurs</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm font-semibold" style={{ color: '#FF8C00' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredIngredients.map((ingredient) => (
                    <tr
                      key={ingredient.id}
                      className="border-t hover:bg-gray-50 transition-colors"
                      style={{ borderColor: '#FFFAF0' }}
                    >
                      <td className="px-4 sm:px-6 py-3 sm:py-4">
                        <span className="text-xs font-medium" style={{ color: '#999999' }}>#{ingredient.id.toString().padStart(4, '0')}</span>
                      </td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4">
                        <span className="font-semibold text-sm" style={{ color: '#333333' }}>
                          {ingredient.name}
                        </span>
                      </td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4">
                        <div className="flex flex-col gap-1.5">
                          <span
                            className="px-3 py-0.5 rounded-full text-xs font-bold uppercase self-start"
                            style={{ backgroundColor: '#FFFAF0', color: '#FF8C00', border: '1px solid #FFD700' }}
                          >
                            {ingredient.unit}
                          </span>
                          {ingredient.is_supplement && (
                            <span
                              className="px-2 py-0.5 rounded text-[10px] font-bold uppercase self-start"
                              style={{ backgroundColor: '#FFFAF0', color: '#FF8C00' }}
                            >
                              Supplément
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4">
                        <div className="flex flex-wrap gap-1.5">
                          {ingredient.suppliers_list && ingredient.suppliers_list.length > 0 ? (
                            ingredient.suppliers_list.map((s, idx) => (
                              <span
                                key={idx}
                                className="flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-medium"
                                style={{ backgroundColor: '#FFFAF0', color: '#333333', border: '1px solid #FFD700' }}
                              >
                                <Truck size={11} style={{ color: '#FF8C00' }} />
                                {s}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs" style={{ color: '#999999' }}>Non attribué</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => handleEdit(ingredient)}
                            className="p-2 rounded-lg transition-all"
                            style={{ backgroundColor: '#EFF6FF', color: '#3B82F6' }}
                            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#DBEAFE'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#EFF6FF'; }}
                            title="Modifier"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(ingredient.id)}
                            className="p-2 rounded-lg transition-all"
                            style={{ backgroundColor: '#FEE2E2', color: '#EF4444' }}
                            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FECACA'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FEE2E2'; }}
                            title="Supprimer"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg border max-w-md w-full max-h-[90vh] overflow-y-auto" style={{ borderColor: '#FFD700' }}>
            {/* Modal Header */}
            <div className="sticky top-0 bg-white px-6 py-4 border-b flex justify-between items-center z-10" style={{ borderColor: '#FFD700' }}>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg" style={{ backgroundColor: '#FFFAF0' }}>
                  <ShoppingBag size={18} style={{ color: '#FF8C00' }} />
                </div>
                <h2 className="text-lg font-bold" style={{ color: '#333333' }}>
                  {editingIngredient ? 'Modifier l\'ingrédient' : 'Nouvel ingrédient'}
                </h2>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-gray-100 transition-colors"
                style={{ color: '#999999' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {/* Name */}
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>
                  Nom <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all"
                  style={{ borderColor: '#FFD700', color: '#333333' }}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="ex. Mozzarella"
                />
              </div>

              {/* Unit */}
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>
                  Unité de mesure <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    required
                    className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all appearance-none cursor-pointer"
                    style={{ borderColor: '#FFD700', color: '#333333' }}
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  >
                    <option value="kg">kilogrammes (kg)</option>
                    <option value="l">litres (L)</option>
                    <option value="piece">unités (pièce)</option>
                    <option value="g">grammes (g)</option>
                    <option value="ml">millilitres (ml)</option>
                  </select>
                  <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#999999' }} />
                </div>
              </div>

              {/* Suppliers */}
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>
                  Fournisseurs
                </label>
                <div
                  className="rounded-lg border p-3 max-h-[160px] overflow-y-auto"
                  style={{ borderColor: '#FFD700' }}
                >
                  <div className="space-y-2">
                    {suppliers.map((supplier) => (
                      <label
                        key={supplier.id}
                        className="flex items-center gap-3 p-2 rounded-lg cursor-pointer hover:bg-gray-50 transition-all border"
                        style={{ borderColor: '#FFFAF0' }}
                      >
                        <input
                          type="checkbox"
                          className="w-4 h-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500/20"
                          checked={formData.supplier_ids?.includes(supplier.id)}
                          onChange={(e) => {
                            const current = formData.supplier_ids || [];
                            const updated = e.target.checked
                              ? [...current, supplier.id]
                              : current.filter(id => id !== supplier.id);
                            setFormData({ ...formData, supplier_ids: updated });
                          }}
                        />
                        <span className="text-sm font-medium" style={{ color: '#333333' }}>{supplier.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <p className="text-xs mt-1" style={{ color: '#999999' }}>Associer les matériaux aux fournisseurs enregistrés</p>
              </div>

              {/* Supplement checkbox */}
              <div
                className="flex items-center gap-3 p-3 rounded-lg border"
                style={{ borderColor: '#FFD700', backgroundColor: '#FFFAF0' }}
              >
                <input
                  type="checkbox"
                  id="is-supplement-check"
                  className="w-4 h-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500 cursor-pointer"
                  checked={formData.is_supplement || false}
                  onChange={(e) => setFormData({ ...formData, is_supplement: e.target.checked })}
                />
                <label htmlFor="is-supplement-check" className="text-sm font-medium cursor-pointer select-none" style={{ color: '#333333' }}>
                  Cet ingrédient est un supplément (vendu en tant qu'extra)
                </label>
              </div>

              {/* Form Actions */}
              <div className="flex gap-3 pt-2 border-t" style={{ borderColor: '#FFD700' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 py-2 rounded-lg font-medium transition-all border"
                  style={{ borderColor: '#FFD700', color: '#333333' }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FFFAF0'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                  disabled={submitting}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-[2] px-4 py-2 rounded-lg font-semibold text-white transition-all flex items-center justify-center gap-2"
                  style={{ backgroundColor: '#FF8C00' }}
                  onMouseEnter={(e) => { if (!submitting) e.currentTarget.style.backgroundColor = '#E67E00'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FF8C00'; }}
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

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-lg border max-w-sm w-full p-6 text-center" style={{ borderColor: '#FFD700' }}>
            <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: '#FEE2E2' }}>
              <Trash2 size={28} className="text-red-500" />
            </div>
            <h2 className="text-xl font-bold mb-2" style={{ color: '#333333' }}>Confirmer la suppression</h2>
            <p className="mb-6 leading-relaxed" style={{ color: '#999999' }}>
              Cela supprimera définitivement cet ingrédient. Les recettes utilisant cet ingrédient peuvent être affectées.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 px-4 py-2 rounded-lg font-medium transition-all border"
                style={{ borderColor: '#FFD700', color: '#333333' }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FFFAF0'; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
              >
                Annuler
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                className="flex-1 px-4 py-2 bg-red-500 rounded-lg text-white font-semibold hover:bg-red-600 transition-all"
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
