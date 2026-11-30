import React, { useState, useEffect } from 'react';
import { Search, RefreshCw, Plus, Edit, Trash2, X, Save, Loader2, AlertCircle, Cookie, ChevronDown } from 'lucide-react';
import { getMenuItemSizes, createMenuItemSize, updateMenuItemSize, deleteMenuItemSize } from '../../shared/api/menu-item-sizes';
import { getMenuItems } from '../../shared/api/menu-items';
import { getIngredients } from '../../shared/api/ingredients';
import { getMenuItemSizeIngredients, createMenuItemSizeIngredient, updateMenuItemSizeIngredient, deleteMenuItemSizeIngredient } from '../../shared/api/menu-item-size-ingredients';
import type { MenuItemSize, CreateMenuItemSizeData } from '../../shared/api/menu-item-sizes';
import type { MenuItem } from '../../shared/api/menu-items';
import type { Ingredient } from '../../shared/api/ingredients';
import type { MenuItemSizeIngredient, CreateMenuItemSizeIngredientData } from '../../shared/api/menu-item-size-ingredients';
import { FaMugHot } from 'react-icons/fa';

export default function MenuItemSizesManagement() {
  const [sizes, setSizes] = useState<MenuItemSize[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sizeFilter, setSizeFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const categoryLabels: Record<string, string> = {
    'all': 'Toutes les catégories',
    'burger': 'Burger',
    'pizza': 'Pizza',
    'sandwich': 'Sandwich & Spéciaux',
    'plat': 'Plat',
    'tacos': 'Tacos',
    'desserts': 'Desserts',
    'drinks': 'Boissons',
    'cafétéria': 'Cafétéria',
    'crêpes': 'Crêpes',
    'entrées': 'Entrées',
    'machawi': 'Machawi',
    'gratin': 'Gratin',
  };
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingSize, setEditingSize] = useState<MenuItemSize | null>(null);
  const [formData, setFormData] = useState<CreateMenuItemSizeData>({
    menu_item_id: 0,
    size: 'M',
    price: 0,
    cost_price: 0,
  });
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  // Ingredients management state
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [selectedSizeForIngredients, setSelectedSizeForIngredients] = useState<MenuItemSize | null>(null);
  const [sizeIngredients, setSizeIngredients] = useState<MenuItemSizeIngredient[]>([]);
  const [isIngredientsModalOpen, setIsIngredientsModalOpen] = useState<boolean>(false);
  const [isIngredientFormOpen, setIsIngredientFormOpen] = useState<boolean>(false);
  const [editingSizeIngredient, setEditingSizeIngredient] = useState<MenuItemSizeIngredient | null>(null);
  const [ingredientFormData, setIngredientFormData] = useState<CreateMenuItemSizeIngredientData>({
    size_id: 0,
    ingredient_id: 0,
    quantity: 0,
  });
  const [submittingIngredient, setSubmittingIngredient] = useState<boolean>(false);
  const [deleteIngredientConfirm, setDeleteIngredientConfirm] = useState<number | null>(null);

  // Fetch sizes and menu items
  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [sizesData, itemsData, ingredientsData] = await Promise.all([
        getMenuItemSizes(),
        getMenuItems(),
        getIngredients(),
      ]);
      setSizes(sizesData);
      setMenuItems(itemsData);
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

  // Filter sizes
  const filteredSizes = sizes.filter((size) => {
    const parentItem = menuItems.find(
      item => item.id === (size.menu_item || size.menu_item_id)
    );
    const noCategoryTaille = ['cafétéria', 'drinks', 'desserts'];
    const hideTaille = parentItem && noCategoryTaille.includes(parentItem.category);

    const sizeValue = hideTaille ? 'none' : size.size;

    const menuItemName = size.menu_item_name || '';
    const matchesSearch = menuItemName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      size.size.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesSizeFilter = sizeFilter === 'all' || sizeValue === sizeFilter;
    const matchesCategoryFilter = categoryFilter === 'all' || (parentItem && parentItem.category === categoryFilter);

    return matchesSearch && matchesSizeFilter && matchesCategoryFilter;
  });

  // Handle form submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.menu_item_id === 0) {
      setError("Veuillez sélectionner un article du menu");
      return;
    }
    try {
      setSubmitting(true);
      setError(null);

      if (editingSize) {
        await updateMenuItemSize(editingSize.id, formData);
      } else {
        await createMenuItemSize(formData);
      }

      setFormData({ menu_item_id: 0, size: 'M', price: 0, cost_price: 0 });
      setEditingSize(null);
      setIsModalOpen(false);
      await fetchData();
    } catch (err: any) {
      setError(err.message || 'Échec de l\'enregistrement de la taille');
      console.error('Error saving size:', err);
    } finally {
      setSubmitting(false);
    }
  };

  // Handle edit
  const handleEdit = (size: MenuItemSize) => {
    setEditingSize(size);
    setFormData({
      menu_item_id: size.menu_item || size.menu_item_id || 0,
      size: size.size,
      price: size.price,
      cost_price: size.cost_price || 0,
    });
    setIsModalOpen(true);
  };

  // Handle delete
  const handleDelete = async (id: number) => {
    try {
      setError(null);
      await deleteMenuItemSize(id);
      setDeleteConfirm(null);
      await fetchData();
    } catch (err: any) {
      setError(err.message || 'Échec de la suppression de la taille');
      console.error('Error deleting size:', err);
    }
  };

  // Open modal for new size
  const openNewModal = () => {
    setEditingSize(null);
    setFormData({ menu_item_id: 0, size: 'M', price: 0, cost_price: 0 });
    setIsModalOpen(true);
  };

  // Handle open ingredients modal
  const handleManageIngredients = async (size: MenuItemSize) => {
    try {
      setSelectedSizeForIngredients(size);
      setError(null);
      const ingredients = await getMenuItemSizeIngredients(size.id);
      setSizeIngredients(ingredients);
      setIsIngredientsModalOpen(true);
    } catch (err: any) {
      setError(err.message || 'Échec du chargement des ingrédients');
      console.error('Error fetching size ingredients:', err);
    }
  };

  // Fetch size ingredients
  const fetchSizeIngredients = async () => {
    if (!selectedSizeForIngredients) return;
    try {
      const ingredients = await getMenuItemSizeIngredients(selectedSizeForIngredients.id);
      setSizeIngredients(ingredients);
    } catch (err: any) {
      setError(err.message || 'Échec du chargement des ingrédients');
      console.error('Error fetching size ingredients:', err);
    }
  };

  // Handle ingredient form submit
  const handleIngredientSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSizeForIngredients || ingredientFormData.ingredient_id === 0) {
      setError('Veuillez sélectionner un ingrédient');
      return;
    }
    try {
      setSubmittingIngredient(true);
      setError(null);

      if (editingSizeIngredient) {
        await updateMenuItemSizeIngredient(editingSizeIngredient.id, ingredientFormData);
      } else {
        await createMenuItemSizeIngredient({
          ...ingredientFormData,
          size_id: selectedSizeForIngredients.id,
        });
      }

      setIngredientFormData({ size_id: 0, ingredient_id: 0, quantity: 0 });
      setEditingSizeIngredient(null);
      setIsIngredientFormOpen(false);
      await fetchSizeIngredients();
    } catch (err: any) {
      setError(err.message || 'Échec de l\'enregistrement de l\'ingrédient');
      console.error('Error saving ingredient:', err);
    } finally {
      setSubmittingIngredient(false);
    }
  };

  // Handle edit ingredient
  const handleEditIngredient = (sizeIngredient: MenuItemSizeIngredient) => {
    setEditingSizeIngredient(sizeIngredient);
    setIngredientFormData({
      size_id: sizeIngredient.size_id || selectedSizeForIngredients?.id || 0,
      ingredient_id: sizeIngredient.ingredient_id || sizeIngredient.ingredient.id,
      quantity: sizeIngredient.quantity,
    });
    setIsIngredientFormOpen(true);
  };

  // Handle delete ingredient
  const handleDeleteIngredient = async (id: number) => {
    try {
      setError(null);
      await deleteMenuItemSizeIngredient(id);
      setDeleteIngredientConfirm(null);
      await fetchSizeIngredients();
    } catch (err: any) {
      setError(err.message || 'Échec de la suppression de l\'ingrédient');
      console.error('Error deleting ingredient:', err);
    }
  };

  // Open new ingredient form
  const openNewIngredientForm = () => {
    setEditingSizeIngredient(null);
    setIngredientFormData({
      size_id: selectedSizeForIngredients?.id || 0,
      ingredient_id: 0,
      quantity: 0,
    });
    setIsIngredientFormOpen(true);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">

      {/* Header */}
      <div className="mb-6 lg:mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-2" style={{ color: '#1E7FD8' }}>
              <FaMugHot /> Tailles des articles
            </h1>
            <p className="text-sm sm:text-base" style={{ color: '#6B7A90' }}>
              Configurez les portions et les prix de vos articles de menu
            </p>
          </div>
          <button
            onClick={openNewModal}
            className="px-4 py-2 rounded-lg font-semibold text-white transition-all flex items-center gap-2 self-start sm:self-auto"
            style={{ backgroundColor: '#1E7FD8' }}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#1769B8'; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#1E7FD8'; }}
          >
            <Plus size={18} />
            Ajouter une taille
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
      <div className="bg-white rounded-lg border p-4 mb-6 flex flex-col lg:flex-row lg:items-center gap-4" style={{ borderColor: '#4DB3E6' }}>
        {/* Search */}
        <div className="relative flex-1 min-w-[250px]">
          <Search
            size={20}
            className="absolute left-3 top-1/2 transform -translate-y-1/2"
            style={{ color: '#6B7A90' }}
          />
          <input
            type="text"
            placeholder="Rechercher par nom d'article ou de taille..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border focus:outline-none transition-all"
            style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
          />
        </div>

        {/* Size Filter Dropdown */}
        <div className="relative min-w-[180px]">
          <select
            value={sizeFilter}
            onChange={(e) => setSizeFilter(e.target.value)}
            className="w-full pl-4 pr-10 py-2 rounded-lg border focus:outline-none transition-all appearance-none cursor-pointer text-sm font-semibold"
            style={{ borderColor: '#4DB3E6', color: '#1E7FD8', backgroundColor: '#FFFFFF' }}
          >
            <option value="all">Toutes les tailles</option>
            <option value="M">Moyen (M)</option>
            <option value="L">Grand (L)</option>
            <option value="Mega">Méga</option>
            <option value="none">Sans taille</option>
          </select>
          <ChevronDown
            size={18}
            className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: '#1E7FD8' }}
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
            {Object.entries(categoryLabels).map(([key, value]) => (
              <option key={key} value={key}>{value}</option>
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
          className="px-4 py-2 rounded-lg border font-medium flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed ml-auto"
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
            <p style={{ color: '#6B7A90' }}>Chargement des tailles...</p>
          </div>
        </div>
      )}

      {/* Sizes Table */}
      {!loading && (
        filteredSizes.length === 0 ? (
          <div className="bg-white rounded-lg border p-12 text-center" style={{ borderColor: '#4DB3E6' }}>
            <Search size={48} className="mx-auto mb-4" style={{ color: '#6B7A90' }} />
            <p className="text-lg font-medium mb-2" style={{ color: '#1F2A44' }}>Aucune configuration de taille trouvée</p>
            <p style={{ color: '#6B7A90' }}>
              {searchQuery ? 'Essayez de modifier vos critères de recherche' : 'Aucune taille configurée pour l\'instant'}
            </p>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="mt-4 px-4 py-2 rounded-lg border font-medium transition-all"
                style={{ borderColor: '#4DB3E6', color: '#1E7FD8' }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#EAF3FD'; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
              >
                Effacer la recherche
              </button>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-lg border overflow-hidden" style={{ borderColor: '#4DB3E6' }}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead style={{ background: 'linear-gradient(135deg, #EAF3FD, #FFFFFF)' }}>
                  <tr>
                    <th className="px-4 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Article</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Taille</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Prix de vente</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Coût de production</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSizes.map((size) => {
                    const parentItem = menuItems.find(
                      item => item.id === (size.menu_item || size.menu_item_id)
                    );
                    return (
                      <tr
                        key={size.id}
                        className="border-t hover:bg-gray-50 transition-colors"
                        style={{ borderColor: '#EAF3FD' }}
                      >
                        <td className="px-4 sm:px-6 py-3 sm:py-4">
                          <div className="flex flex-col">
                            <span className="font-semibold text-sm" style={{ color: '#1F2A44' }}>
                              {size.menu_item_name || 'Article générique'}
                            </span>
                            {parentItem && (
                              <span className="text-xs mt-0.5 font-medium" style={{ color: '#6B7A90' }}>
                                {categoryLabels[parentItem.category] || parentItem.category}
                              </span>
                            )}
                          </div>
                        </td>

                      <td className="px-4 sm:px-6 py-3 sm:py-4">
                        {(() => {
                          const parentItem = menuItems.find(
                            item => item.id === (size.menu_item || size.menu_item_id)
                          );
                          const noCategoryTaille = ['cafétéria', 'drinks', 'desserts'];
                          const hideTaille = parentItem && noCategoryTaille.includes(parentItem.category);

                          return hideTaille ? (
                            <span className="text-sm italic" style={{ color: '#6B7A90' }}>—</span>
                          ) : (
                            <span
                              className="px-3 py-1 rounded-full text-xs font-bold uppercase"
                              style={{ backgroundColor: '#EAF3FD', color: '#1E7FD8', border: '1px solid #4DB3E6' }}
                            >
                              {size.size}
                            </span>
                          );
                        })()}
                      </td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4">
                        <span className="font-bold text-sm" style={{ color: '#1E7FD8' }}>
                          {Number(size.price).toFixed(2)} <span className="text-xs font-semibold" style={{ color: '#4DB3E6' }}>DA</span>
                        </span>
                      </td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4">
                        <span className="text-sm font-medium" style={{ color: '#666666' }}>
                          {Number(size.cost_price || 0).toFixed(2)} <span className="text-xs" style={{ color: '#6B7A90' }}>DA</span>
                        </span>
                      </td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => handleManageIngredients(size)}
                            className="p-2 rounded-lg transition-all"
                            style={{ backgroundColor: '#ECFDF5', color: '#059669' }}
                            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#D1FAE5'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#ECFDF5'; }}
                            title="Gérer les ingrédients"
                          >
                            <Cookie size={16} />
                          </button>
                          <button
                            onClick={() => handleEdit(size)}
                            className="p-2 rounded-lg transition-all"
                            style={{ backgroundColor: '#EFF6FF', color: '#3B82F6' }}
                            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#DBEAFE'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#EFF6FF'; }}
                            title="Modifier"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(size.id)}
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
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {/* Add/Edit Size Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg border max-w-md w-full" style={{ borderColor: '#4DB3E6' }}>
            {/* Modal Header */}
            <div className="px-6 py-4 border-b flex justify-between items-center" style={{ borderColor: '#4DB3E6' }}>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg" style={{ backgroundColor: '#EAF3FD' }}>
                  <Save size={18} style={{ color: '#1E7FD8' }} />
                </div>
                <h2 className="text-lg font-bold" style={{ color: '#1F2A44' }}>
                  {editingSize ? 'Modifier la configuration' : 'Définir une nouvelle taille'}
                </h2>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-gray-100 transition-colors"
                style={{ color: '#6B7A90' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {/* Menu Item Select */}
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#1F2A44' }}>
                  Article parent <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    required
                    className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all appearance-none cursor-pointer"
                    style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                    value={formData.menu_item_id}
                    onChange={(e) => {
                      const newItemId = parseInt(e.target.value);
                      const standardSizes = ['M', 'L', 'Mega'];
                      const usedSizes = sizes
                        .filter(s =>
                          (s.menu_item === newItemId || s.menu_item_id === newItemId) &&
                          (!editingSize || s.id !== editingSize.id)
                        )
                        .map(s => s.size);
                      const availableSizes = standardSizes.filter(s => !usedSizes.includes(s as any));
                      let newSize = formData.size;
                      if (!availableSizes.includes(newSize as string) && availableSizes.length > 0) {
                        newSize = availableSizes[0] as any;
                      }
                      setFormData({ ...formData, menu_item_id: newItemId, size: newSize });
                    }}
                  >
                    <option value={0}>Sélectionner un produit...</option>
                    {menuItems.map((item) => (
                      <option key={item.id} value={item.id}>{item.name}</option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#6B7A90' }} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Size Select */}
                <div className="relative">
                  <label className="block text-sm font-medium mb-1" style={{ color: '#1F2A44' }}>
                    Taille <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      required
                      className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all appearance-none cursor-pointer uppercase"
                      style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                      value={formData.size}
                      onChange={(e) => setFormData({ ...formData, size: e.target.value as CreateMenuItemSizeData['size'] })}
                    >
                      {(() => {
                        const standardSizes = [
                          { value: 'M', label: 'Moyen' },
                          { value: 'L', label: 'Grand' },
                          { value: 'Mega', label: 'Méga' }
                        ];
                        const usedSizes = sizes
                          .filter(s =>
                            (s.menu_item === formData.menu_item_id || s.menu_item_id === formData.menu_item_id) &&
                            (!editingSize || s.id !== editingSize.id)
                          )
                          .map(s => s.size);
                        const availableSizes = standardSizes.filter(s => !usedSizes.includes(s.value));
                        return availableSizes.length > 0 ? (
                          availableSizes.map(opt => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))
                        ) : (
                          <option value="" disabled>Plus de tailles disponibles</option>
                        );
                      })()}
                    </select>
                    <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#6B7A90' }} />
                  </div>
                  {(() => {
                    const usedSizesCount = sizes.filter(s =>
                      (s.menu_item === formData.menu_item_id || s.menu_item_id === formData.menu_item_id) &&
                      (!editingSize || s.id !== editingSize.id)
                    ).length;
                    if (usedSizesCount >= 3 && formData.menu_item_id !== 0) {
                      return (
                        <p className="text-xs mt-1 flex items-center gap-1" style={{ color: '#1E7FD8' }}>
                          <AlertCircle size={10} /> Toutes les tailles sont configurées
                        </p>
                      );
                    }
                    return null;
                  })()}
                </div>

                {/* Sale Price */}
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: '#1F2A44' }}>
                    Prix de vente (DA)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all font-bold"
                    style={{ borderColor: '#4DB3E6', color: '#1E7FD8' }}
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                    placeholder="0.00"
                  />
                </div>
              </div>



              {/* Form Actions */}
              <div className="flex gap-3 pt-2 border-t" style={{ borderColor: '#4DB3E6' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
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
            <h2 className="text-xl font-bold mb-2" style={{ color: '#1F2A44' }}>Supprimer la taille ?</h2>
            <p className="mb-6 leading-relaxed" style={{ color: '#6B7A90' }}>
              Cela supprimera définitivement cette taille de portion et sa recette d'ingrédients du système.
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

      {/* Ingredients Management Modal */}
      {isIngredientsModalOpen && selectedSizeForIngredients && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg border max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col" style={{ borderColor: '#4DB3E6' }}>
            {/* Modal Header */}
            <div className="px-6 py-4 border-b flex justify-between items-start" style={{ borderColor: '#4DB3E6', background: 'linear-gradient(135deg, #EAF3FD, #FFFFFF)' }}>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className="px-3 py-0.5 rounded-full text-xs font-bold uppercase"
                    style={{ backgroundColor: '#EAF3FD', color: '#1E7FD8', border: '1px solid #4DB3E6' }}
                  >
                    Recette
                  </span>
                  <span style={{ color: '#6B7A90' }}>/</span>
                  <span className="text-sm font-bold uppercase" style={{ color: '#6B7A90' }}>{selectedSizeForIngredients.size}</span>
                </div>
                <h2 className="text-xl font-bold" style={{ color: '#1F2A44' }}>
                  {selectedSizeForIngredients.menu_item_name}
                </h2>
                <p className="text-sm mt-0.5" style={{ color: '#6B7A90' }}>Composition des ingrédients pour cette taille</p>
              </div>
              <button
                onClick={() => {
                  setIsIngredientsModalOpen(false);
                  setSelectedSizeForIngredients(null);
                  setSizeIngredients([]);
                  setIsIngredientFormOpen(false);
                }}
                className="p-1 rounded-lg hover:bg-gray-100 transition-colors"
                style={{ color: '#6B7A90' }}
              >
                <X size={22} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {/* Ingredients Header */}
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg" style={{ backgroundColor: '#EAF3FD' }}>
                    <Cookie size={20} style={{ color: '#1E7FD8' }} />
                  </div>
                  <div>
                    <h3 className="font-semibold" style={{ color: '#1F2A44' }}>Ingrédients actifs</h3>
                    <p className="text-xs" style={{ color: '#6B7A90' }}>{sizeIngredients.length} ingrédient(s) listé(s)</p>
                  </div>
                </div>
                <button
                  onClick={openNewIngredientForm}
                  className="px-4 py-2 rounded-lg font-medium text-white transition-all flex items-center gap-2"
                  style={{ backgroundColor: '#1E7FD8' }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#1769B8'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#1E7FD8'; }}
                >
                  <Plus size={16} />
                  Ajouter un ingrédient
                </button>
              </div>

              {/* Ingredients List */}
              {sizeIngredients.length === 0 ? (
                <div className="bg-white rounded-lg border p-10 text-center" style={{ borderColor: '#4DB3E6' }}>
                  <Cookie size={40} className="mx-auto mb-3" style={{ color: '#6B7A90' }} />
                  <p className="font-medium" style={{ color: '#1F2A44' }}>Aucun ingrédient défini</p>
                  <p className="text-sm mt-1" style={{ color: '#6B7A90' }}>Ajoutez des ingrédients pour configurer la recette.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {sizeIngredients.map((sizeIngredient) => (
                    <div
                      key={sizeIngredient.id}
                      className="bg-white rounded-lg border p-4 hover:shadow-lg transition-all"
                      style={{ borderColor: '#4DB3E6' }}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-bold mb-1" style={{ color: '#1F2A44' }}>{sizeIngredient.ingredient.name}</h4>
                          <div className="flex items-baseline gap-1">
                            <span className="text-xl font-bold" style={{ color: '#1E7FD8' }}>{Number(sizeIngredient.quantity).toFixed(2)}</span>
                            <span className="text-xs font-semibold uppercase" style={{ color: '#6B7A90' }}>{sizeIngredient.ingredient.unit}</span>
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => handleEditIngredient(sizeIngredient)}
                            className="p-2 rounded-lg transition-all"
                            style={{ backgroundColor: '#EFF6FF', color: '#3B82F6' }}
                            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#DBEAFE'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#EFF6FF'; }}
                          >
                            <Edit size={15} />
                          </button>
                          <button
                            onClick={() => setDeleteIngredientConfirm(sizeIngredient.id)}
                            className="p-2 rounded-lg transition-all"
                            style={{ backgroundColor: '#FEE2E2', color: '#EF4444' }}
                            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FECACA'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FEE2E2'; }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t flex justify-end" style={{ borderColor: '#4DB3E6' }}>
              <button
                onClick={() => setIsIngredientsModalOpen(false)}
                className="px-6 py-2 rounded-lg border font-medium transition-all"
                style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#EAF3FD'; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Ingredient Modal */}
      {isIngredientFormOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[70] p-4">
          <div className="bg-white rounded-lg border max-w-sm w-full" style={{ borderColor: '#4DB3E6' }}>
            <div className="px-6 py-4 border-b flex justify-between items-center" style={{ borderColor: '#4DB3E6' }}>
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg" style={{ backgroundColor: '#EAF3FD' }}>
                  <Plus size={16} style={{ color: '#1E7FD8' }} />
                </div>
                <h3 className="font-bold" style={{ color: '#1F2A44' }}>
                  {editingSizeIngredient ? 'Modifier le ratio' : 'Ajouter un composant'}
                </h3>
              </div>
              <button
                onClick={() => setIsIngredientFormOpen(false)}
                className="p-1 rounded-lg hover:bg-gray-100 transition-colors"
                style={{ color: '#6B7A90' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleIngredientSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#1F2A44' }}>
                  Ingrédient <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    required
                    className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all appearance-none cursor-pointer"
                    style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                    value={ingredientFormData.ingredient_id}
                    onChange={(e) => setIngredientFormData({ ...ingredientFormData, ingredient_id: parseInt(e.target.value) })}
                    disabled={editingSizeIngredient !== null}
                  >
                    <option value={0}>Choisir un ingrédient...</option>
                    {ingredients.map((ingredient) => (
                      <option key={ingredient.id} value={ingredient.id}>
                        {ingredient.name} ({ingredient.unit})
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#6B7A90' }} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#1F2A44' }}>
                  Quantité <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all font-bold"
                  style={{ borderColor: '#4DB3E6', color: '#1E7FD8' }}
                  value={ingredientFormData.quantity}
                  onChange={(e) => setIngredientFormData({ ...ingredientFormData, quantity: parseFloat(e.target.value) || 0 })}
                  placeholder="0.00"
                />
              </div>

              <div className="flex gap-3 pt-2 border-t" style={{ borderColor: '#4DB3E6' }}>
                <button
                  type="button"
                  onClick={() => setIsIngredientFormOpen(false)}
                  className="flex-1 px-4 py-2 rounded-lg font-medium transition-all border"
                  style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#EAF3FD'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-[2] px-4 py-2 rounded-lg font-semibold text-white transition-all flex items-center justify-center gap-2"
                  style={{ backgroundColor: '#1E7FD8' }}
                  onMouseEnter={(e) => { if (!submittingIngredient) e.currentTarget.style.backgroundColor = '#1769B8'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#1E7FD8'; }}
                  disabled={submittingIngredient}
                >
                  {submittingIngredient ? <Loader2 size={16} className="animate-spin" /> : 'Confirmer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Ingredient Delete Confirmation */}
      {deleteIngredientConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[80] p-4">
          <div className="bg-white rounded-lg border max-w-xs w-full p-6 text-center" style={{ borderColor: '#4DB3E6' }}>
            <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: '#FEE2E2' }}>
              <Trash2 size={24} className="text-red-500" />
            </div>
            <h3 className="text-lg font-bold mb-2" style={{ color: '#1F2A44' }}>Supprimer l'ingrédient ?</h3>
            <p className="text-sm mb-5" style={{ color: '#6B7A90' }}>Cela modifiera le ratio de la recette pour cette taille.</p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteIngredientConfirm(null)}
                className="flex-1 px-3 py-2 rounded-lg font-medium transition-all border text-sm"
                style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#EAF3FD'; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
              >
                Annuler
              </button>
              <button
                onClick={() => handleDeleteIngredient(deleteIngredientConfirm)}
                className="flex-1 px-3 py-2 bg-red-500 rounded-lg text-white font-semibold hover:bg-red-600 transition-all text-sm"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
