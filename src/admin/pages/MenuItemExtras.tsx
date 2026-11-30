import React, { useState, useEffect } from 'react';
import {
  Search, RefreshCw, Plus, Edit, Trash2, X, Save, Loader2,
  AlertCircle, ChevronDown, PlusCircle,
} from 'lucide-react';
import {
  getMenuItemExtras, createMenuItemExtra, updateMenuItemExtra, deleteMenuItemExtra,
} from '../../shared/api/menu-item-extras';
import { getMenuItems } from '../../shared/api/menu-items';
import type { MenuItemExtra, CreateMenuItemExtraData } from '../../shared/api/menu-item-extras';
import { FaPlusCircle } from 'react-icons/fa';
import type { MenuItem } from '../../shared/api/menu-items';
import { getIngredients } from '../../shared/api/ingredients';
import type { Ingredient } from '../../shared/api/ingredients';

export default function MenuItemExtrasManagement() {
  const [extras, setExtras] = useState<MenuItemExtra[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingExtra, setEditingExtra] = useState<MenuItemExtra | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [formData, setFormData] = useState<{
    menu_item_id: number;
    name: string;
    price: number | string;
    ingredient: number | null;
    ingredient_quantity: number | string | null;
  }>({
    menu_item_id: 0,
    name: '',
    price: 0,
    ingredient: null,
    ingredient_quantity: null,
  });
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  // Get unique categories from menu items
  const categories = [...new Set(menuItems.map((item) => item.category))].sort();

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [extrasData, itemsData, ingredientsData] = await Promise.all([
        getMenuItemExtras(),
        getMenuItems(),
        getIngredients(),
      ]);
      setExtras(extrasData);
      setMenuItems(itemsData);
      setIngredients(ingredientsData.filter(i => i.is_supplement));
    } catch (err: any) {
      setError(err.message || 'Échec du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredExtras = extras.filter((extra) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      extra.name.toLowerCase().includes(q) ||
      (extra.menu_item_name || '').toLowerCase().includes(q);

    if (!matchesSearch) return false;

    if (categoryFilter !== 'all') {
      const parentItem = menuItems.find((item) => item.id === extra.menu_item_id);
      if (!parentItem || parentItem.category !== categoryFilter) return false;
    }

    return true;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCategory && !editingExtra) {
      setError('Veuillez sélectionner une catégorie');
      return;
    }
    if (!formData.name.trim()) {
      setError('Le nom du supplément est requis');
      return;
    }
    try {
      setSubmitting(true);
      setError(null);

      if (editingExtra) {
        await updateMenuItemExtra(editingExtra.id, {
          name: formData.name,
          price: Number(formData.price),
          ingredient: formData.ingredient,
          ingredient_quantity: formData.ingredient_quantity !== null ? Number(formData.ingredient_quantity) : null,
        });
      } else {
        const itemsInCategory = menuItems.filter(
          (item) => item.category === selectedCategory
        );

        if (itemsInCategory.length === 0) {
          setError('Aucun article trouvé dans cette catégorie');
          return;
        }

        await Promise.all(
          itemsInCategory.map(async (item) => {
            await createMenuItemExtra({
              menu_item_id: item.id,
              name: formData.name,
              price: Number(formData.price),
              ingredient: formData.ingredient,
              ingredient_quantity: formData.ingredient_quantity !== null ? Number(formData.ingredient_quantity) : null,
            });
          })
        );
      }

      resetForm();
      await fetchData();
    } catch (err: any) {
      setError(err.message || "Échec de l'enregistrement du supplément");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (extra: MenuItemExtra) => {
    setEditingExtra(extra);
    setFormData({
      menu_item_id: extra.menu_item_id,
      name: extra.name,
      price: extra.price,
      ingredient: extra.ingredient || null,
      ingredient_quantity: extra.ingredient_quantity !== undefined && extra.ingredient_quantity !== null ? extra.ingredient_quantity : null,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    try {
      setError(null);
      await deleteMenuItemExtra(id);
      setDeleteConfirm(null);
      await fetchData();
    } catch (err: any) {
      setError(err.message || 'Échec de la suppression du supplément');
    }
  };

  const resetForm = () => {
    setFormData({ menu_item_id: 0, name: '', price: 0, ingredient: null, ingredient_quantity: null });
    setSelectedCategory('');
    setEditingExtra(null);
    setIsModalOpen(false);
  };

  // Group extras by menu item for display
  const groupedExtras = filteredExtras.reduce<Record<string, MenuItemExtra[]>>((acc, extra) => {
    const key = extra.menu_item_name || 'Unknown';
    if (!acc[key]) acc[key] = [];
    acc[key].push(extra);
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">

      {/* Header */}
      <div className="mb-6 lg:mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-2" style={{ color: '#1E7FD8' }}>
              <FaPlusCircle /> Suppléments des articles
            </h1>
            <p className="text-sm sm:text-base" style={{ color: '#6B7A90' }}>
              Gérez les suppléments et extras payants pour vos produits du menu
            </p>
          </div>
          <button
            onClick={() => {
              setEditingExtra(null);
              setSelectedCategory('');
              setFormData({ menu_item_id: 0, name: '', price: 0, ingredient: null, ingredient_quantity: null });
              setIsModalOpen(true);
            }}
            className="px-4 py-2 rounded-lg font-semibold text-white transition-all flex items-center gap-2 self-start sm:self-auto"
            style={{ backgroundColor: '#1E7FD8' }}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#1769B8'; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#1E7FD8'; }}
          >
            <Plus size={18} />
            Ajouter un supplément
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
            placeholder="Rechercher par supplément ou article..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border focus:outline-none transition-all"
            style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
          />
        </div>

        {/* Category Filter Dropdown */}
        <div className="relative min-w-[180px]">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full pl-4 pr-10 py-2 rounded-lg border focus:outline-none transition-all appearance-none cursor-pointer text-sm font-semibold"
            style={{ borderColor: '#4DB3E6', color: '#1E7FD8', backgroundColor: '#FFFFFF' }}
          >
            <option value="all">Toutes les catégories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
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
            <p style={{ color: '#6B7A90' }}>Chargement des suppléments...</p>
          </div>
        </div>
      )}

      {/* Content */}
      {!loading && (
        filteredExtras.length === 0 ? (
          <div className="bg-white rounded-lg border p-12 text-center" style={{ borderColor: '#4DB3E6' }}>
            <PlusCircle size={48} className="mx-auto mb-4" style={{ color: '#6B7A90' }} />
            <p className="text-lg font-medium mb-2" style={{ color: '#1F2A44' }}>Aucun supplément trouvé</p>
            <p style={{ color: '#6B7A90' }}>
              {searchQuery
                ? 'Essayez de modifier vos critères de recherche'
                : 'Ajoutez des extras comme "Fromage supplémentaire", "Sauce piquante", etc.'}
            </p>
            {!searchQuery && (
              <button
                onClick={() => {
                  setEditingExtra(null);
                  setSelectedCategory('');
                  setFormData({ menu_item_id: 0, name: '', price: 0, ingredient: null, ingredient_quantity: null });
                  setIsModalOpen(true);
                }}
                className="mt-4 px-4 py-2 rounded-lg font-semibold text-white transition-all"
                style={{ backgroundColor: '#1E7FD8' }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#1769B8'; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#1E7FD8'; }}
              >
                Créer le premier supplément
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(groupedExtras).map(([itemName, itemExtras]) => (
              <div key={itemName} className="bg-white rounded-lg border overflow-hidden" style={{ borderColor: '#4DB3E6' }}>
                {/* Group Header */}
                <div
                  className="px-4 sm:px-6 py-3 sm:py-4 border-b flex items-center gap-3"
                  style={{ borderColor: '#4DB3E6', background: 'linear-gradient(135deg, #EAF3FD, #FFFFFF)' }}
                >
                  <div className="w-2 h-5 rounded-full" style={{ backgroundColor: '#1E7FD8' }} />
                  <h2 className="text-base sm:text-lg font-bold" style={{ color: '#1F2A44' }}>{itemName}</h2>
                  <span
                    className="ml-auto px-3 py-0.5 rounded-full text-xs font-bold"
                    style={{ backgroundColor: '#EAF3FD', color: '#1E7FD8', border: '1px solid #4DB3E6' }}
                  >
                    {itemExtras.length} supplément{itemExtras.length > 1 ? 's' : ''}
                  </span>
                </div>

                {/* Extras Table */}
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[500px]">
                    <thead style={{ background: 'linear-gradient(135deg, #EAF3FD, #FFFFFF)' }}>
                      <tr>
                        <th className="px-4 sm:px-6 py-3 text-left text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Nom du supplément</th>
                        <th className="px-4 sm:px-6 py-3 text-left text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Prix de vente</th>
                        <th className="px-4 sm:px-6 py-3 text-left text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Coût de production</th>
                        <th className="px-4 sm:px-6 py-3 text-left text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Ingrédient lié</th>
                        <th className="px-4 sm:px-6 py-3 text-right text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {itemExtras.map((extra) => (
                        <tr
                          key={extra.id}
                          className="border-t hover:bg-gray-50 transition-colors"
                          style={{ borderColor: '#EAF3FD' }}
                        >
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex items-center gap-2">
                              <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: '#4DB3E6' }} />
                              <span className="text-sm font-semibold" style={{ color: '#1F2A44' }}>
                                {extra.name}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <span className="font-bold text-sm" style={{ color: '#1E7FD8' }}>
                              +{Number(extra.price).toFixed(0)} <span className="text-xs font-semibold" style={{ color: '#4DB3E6' }}>DA</span>
                            </span>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <span className="text-sm font-medium" style={{ color: '#666666' }}>
                              {Number(extra.cost_price || 0).toFixed(2)} <span className="text-xs" style={{ color: '#6B7A90' }}>DA</span>
                            </span>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            {extra.ingredient ? (
                              <div className="flex flex-col">
                                <span className="text-sm font-semibold" style={{ color: '#1F2A44' }}>
                                  {ingredients.find((i) => i.id === extra.ingredient)?.name || `Ingrédient #${extra.ingredient}`}
                                </span>
                                {extra.ingredient_quantity && (
                                  <span className="text-xs font-medium" style={{ color: '#1E7FD8' }}>
                                    Qté: {extra.ingredient_quantity} {ingredients.find((i) => i.id === extra.ingredient)?.unit || ''}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs italic" style={{ color: '#6B7A90' }}>Aucun</span>
                            )}
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => handleEdit(extra)}
                                className="p-2 rounded-lg transition-all"
                                style={{ backgroundColor: '#EFF6FF', color: '#3B82F6' }}
                                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#DBEAFE'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#EFF6FF'; }}
                                title="Modifier"
                              >
                                <Edit size={16} />
                              </button>
                              <button
                                onClick={() => setDeleteConfirm(extra.id)}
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
            ))}
          </div>
        )
      )}

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg border max-w-md w-full max-h-[90vh] overflow-y-auto" style={{ borderColor: '#4DB3E6' }}>
            {/* Modal Header */}
            <div className="sticky top-0 bg-white px-6 py-4 border-b flex justify-between items-center z-10" style={{ borderColor: '#4DB3E6' }}>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg" style={{ backgroundColor: '#EAF3FD' }}>
                  <PlusCircle size={18} style={{ color: '#1E7FD8' }} />
                </div>
                <h2 className="text-lg font-bold" style={{ color: '#1F2A44' }}>
                  {editingExtra ? 'Modifier le supplément' : 'Nouveau supplément'}
                </h2>
              </div>
              <button
                onClick={resetForm}
                className="p-1 rounded-lg hover:bg-gray-100 transition-colors"
                style={{ color: '#6B7A90' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">

              {/* Category selector - only shown when adding new */}
              {!editingExtra && (
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: '#1F2A44' }}>
                    Catégorie <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      required
                      className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all appearance-none cursor-pointer"
                      style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                    >
                      <option value="">Sélectionner une catégorie...</option>
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                    <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#6B7A90' }} />
                  </div>
                  {selectedCategory && (
                    <p className="text-xs mt-1 font-medium" style={{ color: '#1E7FD8' }}>
                      ✓ Ce supplément sera ajouté à{' '}
                      <strong>{menuItems.filter((i) => i.category === selectedCategory).length}</strong>{' '}
                      article(s) de la catégorie "{selectedCategory}"
                    </p>
                  )}
                </div>
              )}

              {/* Extra name */}
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#1F2A44' }}>
                  Nom du supplément <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all"
                  style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="ex. Fromage supplémentaire, Sauce piquante..."
                />
              </div>

              {/* Prices */}
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1" style={{ color: '#1F2A44' }}>
                  Prix de vente (DA) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="1"
                  className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all font-bold"
                  style={{ borderColor: '#4DB3E6', color: '#1E7FD8' }}
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  placeholder="100"
                />
              </div>

              {/* Linked Ingredient */}
              <div className="pt-4 border-t space-y-4" style={{ borderColor: '#4DB3E6' }}>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: '#1F2A44' }}>
                    Ingrédient d'inventaire lié
                  </label>
                  <div className="relative">
                    <select
                      className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all appearance-none cursor-pointer"
                      style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                      value={formData.ingredient || ''}
                      onChange={(e) => setFormData({ ...formData, ingredient: e.target.value ? Number(e.target.value) : null })}
                    >
                      <option value="">-- Aucun ingrédient lié --</option>
                      {ingredients.map((ing) => (
                        <option key={ing.id} value={ing.id}>
                          {ing.name} ({ing.unit})
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#6B7A90' }} />
                  </div>
                  <p className="text-xs mt-1" style={{ color: '#6B7A90' }}>
                    Associez un ingrédient pour mettre à jour le stock automatiquement.
                  </p>
                </div>

                {formData.ingredient && (
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#1F2A44' }}>
                      Quantité utilisée <span className="text-red-500">*</span>
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        required={!!formData.ingredient}
                        min="0"
                        step="0.01"
                        className="flex-1 px-4 py-2 rounded-lg border focus:outline-none transition-all font-bold"
                        style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                        value={formData.ingredient_quantity ?? ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '' || /^[0-9]*\.?[0-9]*$/.test(val)) {
                            setFormData({
                              ...formData,
                              ingredient_quantity: val === '' ? null : val
                            });
                          }
                        }}
                        placeholder="Ex: 50"
                      />
                      <span
                        className="px-3 py-2 rounded-lg border font-semibold text-sm"
                        style={{ borderColor: '#4DB3E6', color: '#666666', backgroundColor: '#EAF3FD' }}
                      >
                        {ingredients.find((i) => i.id === formData.ingredient)?.unit || ''}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Preview */}
              {formData.name && Number(formData.price) > 0 && (
                <div className="p-3 rounded-lg border" style={{ borderColor: '#4DB3E6', backgroundColor: '#EAF3FD' }}>
                  <p className="text-xs font-bold uppercase mb-1" style={{ color: '#1E7FD8' }}>Aperçu</p>
                  <p className="text-sm font-semibold" style={{ color: '#1F2A44' }}>
                    {formData.name}{' '}
                    <span style={{ color: '#1E7FD8' }}>+{formData.price} DA</span>
                  </p>
                </div>
              )}

              {/* Form Actions */}
              <div className="flex gap-3 pt-2 border-t" style={{ borderColor: '#4DB3E6' }}>
                <button
                  type="button"
                  onClick={resetForm}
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

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-lg border max-w-sm w-full p-6 text-center" style={{ borderColor: '#4DB3E6' }}>
            <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: '#FEE2E2' }}>
              <Trash2 size={28} className="text-red-500" />
            </div>
            <h2 className="text-xl font-bold mb-2" style={{ color: '#1F2A44' }}>Supprimer le supplément ?</h2>
            <p className="mb-6 leading-relaxed" style={{ color: '#6B7A90' }}>
              Cela supprimera définitivement ce supplément. Les commandes existantes ne seront pas affectées.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 px-4 py-2 rounded-lg font-medium transition-all border"
                style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#EAF3FD'; }}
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