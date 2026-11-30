import { useState, useEffect } from 'react';
import { Plus, Minus, ShoppingCart, X, Loader2, CheckCircle, Table as TableIcon, Search, Package, Zap, AlertCircle } from 'lucide-react';
import { getTablesStatus, createOfflineOrder, type TableStatus, type CreateOrderItem } from '../../shared/api/cashier';
import { getMenuItems, getPublicPromotions, type MenuItem, type Promotion } from '../../shared/api/menu-items';
import { normalizeImageUrl } from '../../shared/api/API';

interface CartItem extends CreateOrderItem {
  name: string;
  sizeName?: string;
  price: number;
  total: number;
  extras?: any[];
  isExisting?: boolean;
}

interface ExtrasModalProps {
  item: MenuItem;
  sizeId?: number;
  onClose: () => void;
  onAdd: (extras: any[]) => void;
}

function ExtrasModal({ item, sizeId: _sizeId, onClose, onAdd }: ExtrasModalProps) {
  const [selectedExtras, setSelectedExtras] = useState<any[]>([]);

  const toggleExtra = (extra: any) => {
    if (selectedExtras.find(e => e.id === extra.id)) {
      setSelectedExtras(selectedExtras.filter(e => e.id !== extra.id));
    } else {
      setSelectedExtras([...selectedExtras, extra]);
    }
  };

  const totalExtras = selectedExtras.reduce((sum, e) => sum + Number(e.price), 0);

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 animate-in zoom-in duration-200">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold text-gray-800">Suppléments pour {item.name}</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X size={20} className="text-gray-400" />
          </button>
        </div>

        <div className="space-y-3 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
          {item.extras && item.extras.length > 0 ? (
            item.extras.map(extra => (
              <label key={extra.id} className={`flex items-center justify-between p-3 rounded-xl border-2 cursor-pointer transition-all ${selectedExtras.find(e => e.id === extra.id) ? 'border-orange-500 bg-orange-50' : 'border-gray-100 hover:border-orange-200'}`}>
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={!!selectedExtras.find(e => e.id === extra.id)}
                    onChange={() => toggleExtra(extra)}
                    className="w-5 h-5 text-orange-600 rounded focus:ring-orange-500"
                  />
                  <span className="font-semibold text-gray-700">{extra.name}</span>
                </div>
                <span className="font-bold text-orange-600">+{Number(extra.price).toFixed(2)} DA</span>
              </label>
            ))
          ) : (
            <p className="text-center text-gray-500 py-4">Aucun supplément disponible</p>
          )}
        </div>

        <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between">
          <div className="text-sm text-gray-500">
            Total: <span className="font-bold text-orange-600">{totalExtras.toFixed(2)} DA</span>
          </div>
          <button
            onClick={() => onAdd(selectedExtras)}
            className="px-6 py-2 bg-orange-500 text-white rounded-xl font-bold hover:bg-orange-600 shadow-lg shadow-orange-500/30 transition-all hover:-translate-y-0.5"
          >
            Ajouter au panier
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ManualOrderEntry() {
  const [tables, setTables] = useState<TableStatus[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [selectedTable, setSelectedTable] = useState<number | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isImported, setIsImported] = useState(false);
  const [pendingItemForExtras, setPendingItemForExtras] = useState<{ item: MenuItem, sizeId?: number } | null>(null);

  const selectTable = (table: TableStatus) => {
    setSelectedTable(table.id);
    setIsImported(false);

    const existingItems = table.active_order?.items || [];
    setCart(existingItems.map(existingItem => {
      const extras = existingItem.extras || [];
      const extrasTotal = extras.reduce((sum: number, extra: any) => sum + Number(extra.price || 0), 0);
      const unitTotal = Number(existingItem.price);

      return {
        item_id: existingItem.item.id,
        size_id: existingItem.size?.id || null,
        quantity: existingItem.quantity,
        name: existingItem.item.name,
        sizeName: existingItem.size?.size,
        price: Math.max(0, unitTotal - extrasTotal),
        total: unitTotal * existingItem.quantity,
        extras,
        isExisting: true,
      };
    }));
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [tablesData, menuData, promotionsData] = await Promise.all([
          getTablesStatus(),
          getMenuItems(),
          getPublicPromotions()
        ]);
        setTables(tablesData.tables);
        setMenuItems(menuData);
        setPromotions(promotionsData);
      } catch (err: any) {
        setError(err.message || 'Échec du chargement des données');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const categories = Array.from(
    new Set(menuItems.map(item => item.category).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  const formatCategory = (category: string) =>
    category.charAt(0).toUpperCase() + category.slice(1);

  const filteredMenuItems = menuItems.filter(item => {
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const boxes = promotions.filter(promo =>
    promo.promotion_type === 'combo_fixed_price' &&
    promo.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const discountPromos = promotions.filter(promo =>
    promo.promotion_type !== 'combo_fixed_price'
  );

  const getItemPriceInfo = (item: MenuItem, sizeId?: number): { originalPrice: number, bestPrice: number, applicablePromo: Promotion | null } => {
    const originalPrice = sizeId
      ? Number(item.sizes?.find(s => s.id === sizeId)?.price || item.price)
      : Number(item.price);

    let bestPrice = originalPrice;
    let applicablePromo: Promotion | null = null;

    discountPromos.forEach(promo => {
      const isApplicable = sizeId
        ? promo.applicable_sizes.includes(sizeId)
        : promo.applicable_items.includes(item.id);

      if (isApplicable) {
        let promoPrice = originalPrice;
        if (promo.promotion_type === 'percentage') {
          promoPrice = originalPrice * (1 - Number(promo.value) / 100);
        } else if (promo.promotion_type === 'fixed_amount') {
          promoPrice = Math.max(0, originalPrice - Number(promo.value));
        }

        if (promoPrice < bestPrice) {
          bestPrice = promoPrice;
          applicablePromo = promo;
        }
      }
    });

    return { originalPrice, bestPrice, applicablePromo };
  };

  const addToCart = (item: MenuItem, sizeId?: number, overridePrice?: number, promoName?: string, selectedExtras?: any[]) => {
    if (item.extras && item.extras.length > 0 && !selectedExtras && !promoName) {
      setPendingItemForExtras({ item, sizeId });
      return;
    }

    const { originalPrice, bestPrice, applicablePromo } = getItemPriceInfo(item, sizeId);
    const basePrice = overridePrice !== undefined ? overridePrice : bestPrice;
    const extrasTotal = selectedExtras ? selectedExtras.reduce((sum: number, e: any) => sum + Number(e.price), 0) : 0;
    const price = basePrice;

    const size = sizeId ? item.sizes?.find((s: any) => s.id === sizeId) : null;
    const sizeName = size ? size.size : undefined;

    const effectivePromoName = promoName || (bestPrice < originalPrice ? applicablePromo?.name : undefined);
    const displayName = effectivePromoName ? `[${effectivePromoName}] ${item.name}` : item.name;

    const existingItemIndex = cart.findIndex(
      cartItem => cartItem.item_id === item.id &&
        cartItem.size_id === (sizeId || null) &&
        cartItem.price === price &&
        cartItem.name === displayName &&
        JSON.stringify(cartItem.extras) === JSON.stringify(selectedExtras || [])
    );

    if (existingItemIndex >= 0) {
      const updatedCart = [...cart];
      updatedCart[existingItemIndex].quantity += 1;
      const itemExtrasTotal = updatedCart[existingItemIndex].extras ? updatedCart[existingItemIndex].extras.reduce((sum: number, e: any) => sum + Number(e.price), 0) : 0;
      updatedCart[existingItemIndex].total = (updatedCart[existingItemIndex].price + itemExtrasTotal) * updatedCart[existingItemIndex].quantity;
      setCart(updatedCart);
    } else {
      const newItem: CartItem = {
        item_id: item.id,
        size_id: sizeId || null,
        quantity: 1,
        name: displayName,
        sizeName,
        price,
        total: price + extrasTotal,
        extras: selectedExtras || []
      };
      setCart([...cart, newItem]);
    }
  };

  const addPromotionToCart = (promo: Promotion) => {
    if (promo.promotion_type !== 'combo_fixed_price' || !promo.combo_items.length) return;

    const comboValue = Number(promo.value);
    const comboItems = promo.combo_items;

    let originalTotal = 0;
    const processedItems = comboItems.map(ci => {
      const menuItem = menuItems.find(m => m.id === ci.menu_item);
      if (!menuItem) return null;
      const size = ci.menu_item_size ? menuItem.sizes?.find(s => s.id === ci.menu_item_size) : null;
      const originalPrice = size ? Number(size.price) : Number(menuItem.price);
      originalTotal += originalPrice * ci.quantity;
      return { menuItem, sizeId: ci.menu_item_size, quantity: ci.quantity, originalPrice };
    }).filter(Boolean);

    if (!processedItems.length) return;

    let distributedSum = 0;
    processedItems.forEach((pi, idx) => {
      if (!pi) return;
      let itemPrice;
      if (idx === processedItems.length - 1) {
        itemPrice = (comboValue - distributedSum) / pi.quantity;
      } else {
        const ratio = (pi.originalPrice * pi.quantity) / originalTotal;
        const allocatedValue = comboValue * ratio;
        itemPrice = allocatedValue / pi.quantity;
        distributedSum += itemPrice * pi.quantity;
      }
      for (let i = 0; i < pi.quantity; i++) {
        addToCart(pi.menuItem, pi.sizeId || undefined, itemPrice, promo.name);
      }
    });
  };

  const updateQuantity = (index: number, delta: number) => {
    const updatedCart = [...cart];
    updatedCart[index].quantity = Math.max(1, updatedCart[index].quantity + delta);
    const extrasTotal = updatedCart[index].extras ? updatedCart[index].extras.reduce((sum: number, e: any) => sum + Number(e.price), 0) : 0;
    updatedCart[index].total = (updatedCart[index].price + extrasTotal) * updatedCart[index].quantity;
    setCart(updatedCart);
  };

  const removeFromCart = (index: number) => {
    setCart(cart.filter((_, i) => i !== index));
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.total, 0);

  const handleSubmit = async () => {
    if (!isImported && !selectedTable) {
      setError('Veuillez sélectionner une table ou marquer comme Commande Importée');
      return;
    }
    const newCartItems = cart.filter(item => !item.isExisting);
    if (newCartItems.length === 0) {
      setError('Veuillez ajouter au moins un article au panier');
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(false);

    try {
      const orderItems: CreateOrderItem[] = newCartItems.map(item => ({
        item_id: item.item_id,
        size_id: item.size_id,
        quantity: item.quantity,
        price: item.price,
        extras: item.extras
      }));

      await createOfflineOrder({
        table_id: isImported ? null : selectedTable,
        items: orderItems,
        is_imported: isImported
      });

      setSuccess(true);
      setCart([]);
      setSelectedTable(null);
      setIsImported(false);

      try {
        const tablesData = await getTablesStatus();
        setTables(tablesData.tables);
      } catch (refreshErr) {
        console.error('Failed to refresh tables:', refreshErr);
      }

      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message || 'Échec de la création de la commande');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-50 to-orange-50/20">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-orange-500 mx-auto mb-4" />
          <p className="text-gray-500 font-medium">Chargement des données...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-orange-50/20 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-1">
          <div className="p-2.5 bg-orange-100 rounded-xl">
            <ShoppingCart className="w-6 h-6 text-orange-600" strokeWidth={2.5} />
          </div>
          <h2 className="text-3xl lg:text-4xl font-bold text-gray-800 tracking-tight">Saisie Manuelle de Commande</h2>
        </div>
        <p className="text-gray-500 font-medium mt-1 ml-14">Créer des commandes manuellement pour les tables</p>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mb-6 bg-red-50 border-2 border-red-200 text-red-700 px-6 py-4 rounded-2xl flex items-center gap-3 animate-in slide-in-from-top duration-200">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p className="font-semibold">{error}</p>
          <button onClick={() => setError(null)} className="ml-auto p-1 hover:bg-red-100 rounded-full">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Success Toast */}
      {success && (
        <div className="fixed bottom-8 right-8 bg-green-500 text-white px-8 py-4 rounded-2xl shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom duration-300 z-50 shadow-green-500/30">
          <CheckCircle size={24} />
          <span className="font-bold text-lg">Commande créée avec succès !</span>
        </div>
      )}

      {pendingItemForExtras && (
        <ExtrasModal
          item={pendingItemForExtras.item}
          sizeId={pendingItemForExtras.sizeId}
          onClose={() => setPendingItemForExtras(null)}
          onAdd={(extras) => {
            addToCart(pendingItemForExtras.item, pendingItemForExtras.sizeId, undefined, undefined, extras);
            setPendingItemForExtras(null);
          }}
        />
      )}

      <div className="grid grid-cols-1 gap-6">
        {/* Left Column: Table Selection & Menu Items */}
        <div className="min-w-0 space-y-6">

          {/* Table Selection Card */}
          <div className="bg-white rounded-2xl shadow-lg border-2 border-gray-100 p-6">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-gray-100 rounded-xl">
                  <TableIcon size={18} className="text-gray-600" strokeWidth={2.5} />
                </div>
                <h3 className="text-xl font-bold text-gray-800">Sélectionner une Table</h3>
              </div>
              <label className="flex items-center gap-2 cursor-pointer bg-blue-50 px-4 py-2 rounded-xl border-2 border-blue-200 hover:bg-blue-100 transition-all">
                <input
                  type="checkbox"
                  checked={isImported}
                  onChange={(e) => {
                    setIsImported(e.target.checked);
                    if (e.target.checked) {
                      setSelectedTable(null);
                      setCart([]);
                    }
                  }}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                />
                <span className="text-sm font-bold text-blue-700">Commande Importée</span>
              </label>
            </div>

            {!isImported ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {tables.map((table) => {
                  const isSelected = selectedTable === table.id;
                  const isOccupied = !table.is_available;
                  return (
                    <button
                      key={table.id}
                      onClick={() => selectTable(table)}
                      className={`p-4 rounded-2xl border-2 transition-all duration-200 group ${
                        isSelected
                          ? 'border-orange-500 bg-gradient-to-br from-orange-50 to-amber-50 shadow-lg shadow-orange-200/50 scale-105'
                          : isOccupied
                            ? 'border-red-200 bg-gradient-to-br from-red-50 to-rose-50 hover:border-red-300 hover:shadow-md'
                            : 'border-green-200 bg-gradient-to-br from-green-50 to-emerald-50 hover:border-green-300 hover:shadow-md'
                      }`}
                    >
                      <div className="text-center">
                        <div className={`p-2 rounded-xl mx-auto w-fit mb-2 ${isSelected ? 'bg-orange-100' : isOccupied ? 'bg-red-100' : 'bg-green-100'}`}>
                          <TableIcon size={16} className={isSelected ? 'text-orange-600' : isOccupied ? 'text-red-600' : 'text-green-600'} strokeWidth={2.5} />
                        </div>
                        <div className={`font-bold text-base ${isSelected ? 'text-orange-700' : 'text-gray-800'}`}>
                          Table {table.number}
                        </div>
                        <div className="text-xs mt-1 font-semibold">
                          {isOccupied
                            ? <span className="text-red-600">Occupée</span>
                            : <span className="text-green-600">Disponible</span>}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="bg-blue-50 border-2 border-blue-100 p-8 rounded-2xl text-center">
                <div className="p-3 bg-blue-100 rounded-2xl w-fit mx-auto mb-3">
                  <Package size={24} className="text-blue-600" />
                </div>
                <p className="text-blue-700 font-bold">Mode commande importée activé</p>
                <p className="text-blue-600 text-sm mt-1">Aucune sélection de table requise.</p>
              </div>
            )}

            {!isImported && selectedTable && (() => {
              const table = tables.find(t => t.id === selectedTable);
              return (
                <div className={`mt-4 p-4 rounded-2xl flex items-center gap-3 border-2 ${table?.is_available
                  ? 'bg-orange-50 text-orange-800 border-orange-200'
                  : 'bg-red-50 text-red-800 border-red-200'
                  }`}>
                  <TableIcon size={18} className="shrink-0" />
                  <span className="font-bold">
                    {table?.is_available
                      ? `Nouvelle Commande : Table ${table?.number}`
                      : `Ajout à la Table ${table?.number} : Les nouveaux articles seront ajoutés à la commande ouverte actuelle`}
                  </span>
                </div>
              );
            })()}
          </div>

          {/* Menu Items Card */}
          <div className="bg-white rounded-2xl shadow-lg border-2 border-gray-100 p-6">
            <div className="flex items-center gap-2 mb-5">
              <div className="p-2 bg-orange-100 rounded-xl">
                <Package size={18} className="text-orange-600" strokeWidth={2.5} />
              </div>
              <h3 className="text-xl font-bold text-gray-800">Articles du Menu & Promotions</h3>
            </div>

            <div className="mb-5 overflow-x-auto pb-1">
              <div className="flex min-w-max gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-4 py-2 rounded-xl border-2 font-bold text-sm transition-all ${
                    selectedCategory === 'all'
                      ? 'bg-orange-500 border-orange-500 text-white shadow-md shadow-orange-200'
                      : 'bg-white border-gray-200 text-gray-600 hover:border-orange-300 hover:text-orange-600'
                  }`}
                >
                  Toutes
                </button>
                {categories.map(category => (
                  <button
                    type="button"
                    key={category}
                    onClick={() => setSelectedCategory(category)}
                    className={`px-4 py-2 rounded-xl border-2 font-bold text-sm transition-all ${
                      selectedCategory === category
                        ? 'bg-orange-500 border-orange-500 text-white shadow-md shadow-orange-200'
                        : 'bg-white border-gray-200 text-gray-600 hover:border-orange-300 hover:text-orange-600'
                    }`}
                  >
                    {formatCategory(category)}
                  </button>
                ))}
              </div>
            </div>

            {/* Search */}
            <div className="relative mb-6">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Rechercher des produits ou promotions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-4 py-3 border-2 border-gray-100 rounded-2xl focus:border-orange-300 outline-none transition-all bg-gray-50 focus:bg-white placeholder:text-gray-400 font-medium"
              />
            </div>

            {/* Boxes (Combos) */}
            {boxes.length > 0 && (
              <div className="mb-8">
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-1.5 bg-blue-100 rounded-lg">
                    <Zap size={14} className="text-blue-600" strokeWidth={2.5} />
                  </div>
                  <h4 className="text-base font-bold text-blue-800">Combos & Menus</h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {boxes.map((promo) => (
                    <div key={promo.id} className="border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-4 hover:shadow-md hover:border-blue-300 transition-all relative overflow-hidden">
                      <div className="absolute top-0 right-0 bg-blue-500 text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl">
                        MENU
                      </div>
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h4 className="font-bold text-blue-900">{promo.name}</h4>
                          <p className="text-sm text-blue-700 mt-1 line-clamp-2">{promo.description}</p>
                        </div>
                        <span className="font-black text-blue-700 text-lg ml-2">{Number(promo.value).toFixed(2)} DA</span>
                      </div>
                      <button
                        onClick={() => addPromotionToCart(promo)}
                        className="w-full mt-1 px-4 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-bold shadow-md shadow-blue-500/20"
                      >
                        Ajouter le Menu
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Products Header */}
            <div className="flex items-center gap-2 mb-4">
              <div className="p-1.5 bg-orange-100 rounded-lg">
                <ShoppingCart size={14} className="text-orange-600" strokeWidth={2.5} />
              </div>
              <h4 className="text-base font-bold text-gray-800">Tous les Produits</h4>
            </div>

            <div className="w-full min-w-0 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[520px] overflow-y-auto pr-1 custom-scrollbar">
              {filteredMenuItems.map((item) => {
                const { originalPrice, bestPrice } = getItemPriceInfo(item);
                const hasDiscount = bestPrice < originalPrice;

                return (
                  <div key={item.id} className="min-w-0 border-2 border-gray-100 rounded-2xl overflow-hidden hover:border-orange-300 hover:shadow-lg transition-all bg-white group">
                    {/* Product image */}
                    <div className="relative h-36 bg-gradient-to-br from-orange-50 to-amber-50 overflow-hidden">
                      {item.image ? (
                        <img
                          src={normalizeImageUrl(item.image) || undefined}
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                            (e.currentTarget.nextSibling as HTMLElement).style.display = 'flex';
                          }}
                        />
                      ) : null}
                      {/* Fallback placeholder (shown when no image or load error) */}
                      <div
                        className={`absolute inset-0 flex items-center justify-center ${item.image ? 'hidden' : 'flex'}`}
                      >
                        <div className="text-center">
                          <Package size={32} className="text-orange-200 mx-auto mb-1" />
                          <span className="text-[10px] text-orange-300 font-semibold">Pas d'image</span>
                        </div>
                      </div>
                      {/* Price badge overlaid on image */}
                      <div className="absolute top-2 right-2 flex flex-col items-end gap-1">
                        {hasDiscount && (
                          <span className="bg-white/90 backdrop-blur-sm text-gray-400 text-[10px] font-bold px-2 py-0.5 rounded-full line-through shadow-sm">
                            {originalPrice.toFixed(2)} DA
                          </span>
                        )}
                        <span className={`text-sm font-black px-2.5 py-1 rounded-full shadow-md backdrop-blur-sm ${hasDiscount ? 'bg-red-500 text-white' : 'bg-orange-500 text-white'}`}>
                          {bestPrice.toFixed(2)} DA
                        </span>
                      </div>
                    </div>

                    {/* Product info */}
                    <div className="p-3">
                      <h4 className="font-bold text-gray-800 text-sm leading-tight">{item.name}</h4>
                      {item.description && (
                        <p className="text-[11px] text-gray-500 mt-0.5 line-clamp-1">{item.description}</p>
                      )}

                      {item.sizes && item.sizes.length > 0 ? (
                        <div className="space-y-1.5 mt-2.5">
                          {item.sizes.map((size) => {
                            const { originalPrice: sOrig, bestPrice: sBest } = getItemPriceInfo(item, size.id);
                            const sDiscount = sBest < sOrig;
                            return (
                              <div key={size.id} className="flex justify-between items-center bg-gray-50 rounded-xl px-2.5 py-1.5">
                                <span className="text-xs font-semibold text-gray-700">{size.size}</span>
                                <div className="flex items-center gap-2">
                                  <div className="text-right">
                                    {sDiscount && <div className="text-[9px] text-gray-400 line-through">{sOrig.toFixed(2)} DA</div>}
                                    <span className={`text-xs font-bold ${sDiscount ? 'text-red-500' : 'text-gray-700'}`}>{sBest.toFixed(2)} DA</span>
                                  </div>
                                  <button
                                    onClick={() => addToCart(item, size.id)}
                                    className="w-7 h-7 bg-orange-500 text-white rounded-lg hover:bg-orange-600 text-sm font-black transition-all shadow-sm flex items-center justify-center"
                                  >
                                    +
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <button
                          onClick={() => addToCart(item)}
                          className="w-full mt-2.5 px-3 py-2 bg-orange-500 text-white rounded-xl hover:bg-orange-600 transition-all font-bold text-xs shadow-sm hover:shadow-orange-300/40 flex items-center justify-center gap-1.5"
                        >
                          <Plus size={13} /> Ajouter au Panier
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {filteredMenuItems.length === 0 && (
                <div className="col-span-full text-center py-10 text-gray-400">
                  <Search size={40} className="mx-auto mb-3 opacity-40" />
                  <p className="font-medium">Aucun article trouvé</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Cart */}
        <div className="w-full">
          <div className="bg-white rounded-2xl shadow-lg border-2 border-gray-100 p-6 sticky top-4">
            <div className="flex items-center gap-2 mb-5">
              <div className="p-2 bg-orange-100 rounded-xl relative">
                <ShoppingCart size={18} className="text-orange-600" strokeWidth={2.5} />
                {cart.length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-orange-500 rounded-full text-[10px] flex items-center justify-center text-white font-bold">
                    {cart.reduce((s, i) => s + i.quantity, 0)}
                  </span>
                )}
              </div>
              <h3 className="text-xl font-bold text-gray-800">Panier</h3>
            </div>

            {cart.length === 0 ? (
              <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-2xl">
                <ShoppingCart size={40} className="mx-auto mb-3 text-gray-300" />
                <p className="text-gray-400 font-medium">Le panier est vide</p>
                <p className="text-gray-300 text-sm mt-1">Ajoutez des articles depuis le menu</p>
              </div>
            ) : (
              <>
                <div className="space-y-3 mb-4 max-h-96 overflow-y-auto pr-1 custom-scrollbar">
                  {cart.map((item, index) => {
                    const baseItemPrice = item.price;

                    return (
                      <div key={index} className="border-2 border-gray-100 rounded-2xl p-3 hover:border-orange-100 transition-all">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex-1">
                            <div className="font-bold text-gray-800 text-sm leading-tight">{item.name}</div>
                            {item.isExisting && (
                              <span className="inline-block bg-blue-100 text-blue-700 text-[10px] font-bold px-2 py-0.5 rounded-md mt-1">
                                Déjà dans la commande
                              </span>
                            )}
                            {item.sizeName && (
                              <span className="inline-block bg-gray-100 text-gray-600 text-[10px] font-bold px-2 py-0.5 rounded-md mt-1">
                                {item.sizeName}
                              </span>
                            )}
                            {item.extras && item.extras.length > 0 && (
                              <div className="mt-1.5 space-y-1">
                                {item.extras.map((extra: any, eIdx: number) => (
                                  <div key={eIdx} className="flex justify-between items-center bg-orange-50 px-2 py-1 rounded-lg border border-orange-100">
                                    <span className="text-orange-700 text-[10px] font-bold">+ {extra.name}</span>
                                    <span className="text-orange-600 text-[10px] font-black">+{Number(extra.price).toFixed(2)} DA</span>
                                  </div>
                                ))}
                              </div>
                            )}
                            <div className="text-xs text-gray-500 mt-1.5 font-medium">
                              Base: {baseItemPrice.toFixed(2)} DA × {item.quantity}
                            </div>
                          </div>
                          {!item.isExisting && (
                            <button
                              onClick={() => removeFromCart(index)}
                              className="p-1.5 bg-red-50 text-red-500 hover:bg-red-100 rounded-lg ml-2 shrink-0 transition-colors"
                            >
                              <X size={14} />
                            </button>
                          )}
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => updateQuantity(index, -1)}
                              disabled={item.isExisting}
                              className="p-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                            >
                              <Minus size={14} className="text-gray-600" />
                            </button>
                            <span className="font-bold text-gray-800 w-6 text-center">{item.quantity}</span>
                            <button
                              onClick={() => updateQuantity(index, 1)}
                              disabled={item.isExisting}
                              className="p-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                            >
                              <Plus size={14} className="text-gray-600" />
                            </button>
                          </div>
                          <span className="font-black text-orange-600">{item.total.toFixed(2)} DA</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Totals */}
                <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-2xl p-4 border-2 border-orange-200 mb-4">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-bold text-gray-700">Total</span>
                    <span className="text-2xl font-black text-orange-600">{cartTotal.toFixed(2)} DA</span>
                  </div>
                </div>

                <button
                  onClick={handleSubmit}
                  disabled={(!isImported && !selectedTable) || cart.length === 0 || submitting}
                  className="w-full px-4 py-4 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-2xl hover:from-orange-600 hover:to-amber-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-black text-lg shadow-xl shadow-orange-400/30 hover:shadow-2xl hover:shadow-orange-400/40 hover:-translate-y-0.5 active:translate-y-0"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Création de la Commande...
                    </>
                  ) : (
                    <>
                      <CheckCircle size={20} />
                      Créer la Commande
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}