import React, { useState, useEffect, useCallback } from 'react';
import { Search, RefreshCw, ChevronDown, ChevronLeft, ChevronRight, Plus, Edit, Trash2, Tag, X, Save, Loader2, AlertCircle, Package, Sparkles, ShoppingBag } from 'lucide-react';
import { getMenuItems, createMenuItem, patchMenuItem, deleteMenuItem } from '../../shared/api/menu-items';
import type { MenuItem, CreateMenuItemData, UpdateMenuItemData } from '../../shared/api/menu-items';
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "../../firebase";
import { FaUtensils } from 'react-icons/fa';
import { API, normalizeImageUrl } from '../../shared/api/API';
import { getResoldArticles } from '../../shared/api/resold-articles';
import type { ResoldArticle } from '../../shared/api/resold-articles';


export default function MenuProducts() {
  const [activeTab, setActiveTab] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('name');
  const [currentPage, setCurrentPage] = useState<number>(1);

  // API state
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [generatingDescription, setGeneratingDescription] = useState<boolean>(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);

  // Resold articles
  const [resoldArticles, setResoldArticles] = useState<ResoldArticle[]>([]);

  const [formData, setFormData] = useState<CreateMenuItemData>({
    name: '',
    description: '',
    price: 0,
    cost_price: 0,
    category: 'burger',
    image: '',
    featured: false,
    is_resold: false,
    resold_article: undefined,
  });


  const categories = ['All', 'burger', 'pizza', 'sandwich', 'plat', 'tacos', 'desserts', 'drinks', 'cafétéria', 'crêpes', 'entrées', 'machawi', 'gratin'];

  const categoryLabels: Record<string, string> = {
    'All': 'Tous',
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

  // Fetch menu items
  const fetchMenuItems = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getMenuItems();
      setMenuItems(data);
    } catch (err: any) {
      setError(err.message || 'Échec du chargement des articles du menu');
      console.error('Error fetching menu items:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);


  useEffect(() => {
    fetchMenuItems();
    // Fetch resold articles for the form selector
    getResoldArticles().then(setResoldArticles).catch(console.error);
  }, [fetchMenuItems]);

  // Filter and sort items
  const filteredItems = menuItems
    .filter(item => {
      const matchesTab = activeTab === 'All' || item.category === activeTab;
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.description || '').toLowerCase().includes(searchQuery.toLowerCase());
      return matchesTab && matchesSearch;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'price':
          return Number(a.price) - Number(b.price);
        case 'category':
          return a.category.localeCompare(b.category);
        case 'popular':
          return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
        default:
          return 0;
      }
    });

  const totalPages = Math.ceil(filteredItems.length / 6);
  const startIndex = (currentPage - 1) * 6;
  const paginatedItems = filteredItems.slice(startIndex, startIndex + 6);

  const getCategoryCount = (category: string) => {
    if (category === 'All') return menuItems.length;
    return menuItems.filter(item => item.category === category).length;
  };

  // Handle refresh
  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchMenuItems();
  };

  // Reset to page 1 when tab or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchQuery]);

  // Generate description from image using Claude API
  const generateDescriptionFromImage = async (file: File) => {
    try {
      setGeneratingDescription(true);

      // Convert file to base64
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = reader.result as string;
          resolve(result.split(',')[1]);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      // Determine media type
      const mediaType = file.type || 'image/jpeg';

      // Call Claude API
      const apiResponse = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "image",
                  source: {
                    type: "base64",
                    media_type: mediaType,
                    data: base64Data
                  }
                },
                {
                  type: "text",
                  text: `Vous êtes un expert culinaire pour un restaurant. Analysez cette image de plat et créez une description appétissante et professionnelle en français. La description doit :
- Être courte et percutante (2-3 phrases maximum)
- Mentionner les ingrédients principaux visibles
- Évoquer les saveurs et textures
- Donner envie au client de commander
- Être écrite dans un style chaleureux et gourmand

Donnez uniquement la description, sans introduction ni conclusion.`
                }
              ]
            }
          ]
        })
      });

      const data = await apiResponse.json();
      const description = data.content
        .filter((item: any) => item.type === "text")
        .map((item: any) => item.text)
        .join("\n")
        .trim();

      setFormData(prev => ({ ...prev, description }));

    } catch (error) {
      console.error('Error generating description:', error);
      setError("Échec de la génération de la description. Veuillez réessayer.");
    } finally {
      setGeneratingDescription(false);
    }
  };

  // Handle form submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    console.log('🚀 بدء عملية الحفظ...');

    try {
      setSubmitting(true);
      setError(null);

      const submitData: UpdateMenuItemData = {
        name: formData.name,
        description: formData.description,
        price: formData.price,
        cost_price: formData.cost_price,
        category: formData.category,
        featured: formData.featured,
        image: formData.image,
        is_resold: formData.is_resold,
        resold_article: formData.is_resold ? formData.resold_article : null,
      };

      console.log('📦 البيانات التي سيتم إرسالها:', submitData);
      console.log('🖼️ رابط الصورة:', submitData.image);
      console.log('📡 استدعاء API...');

      let result;
      if (editingItem) {
        console.log('✏️ تحديث منتج موجود ID:', editingItem.id);
        result = await patchMenuItem(editingItem.id, submitData);
      } else {
        console.log('➕ إنشاء منتج جديد');
        result = await createMenuItem(submitData);
      }

      console.log('🎉 نجحت العملية! النتيجة:', result);
      console.log('🖼️ الصورة في النتيجة:', result.image);

      // Reset form
      setFormData({
        name: '',
        description: '',
        price: 0,
        cost_price: 0,
        category: 'burger',
        image: '',
        featured: false,
        is_resold: false,
        resold_article: undefined,
      });
      setImagePreview(null);
      setUploadedFile(null);
      setEditingItem(null);
      setIsModalOpen(false);

      console.log('🔄 إعادة تحميل قائمة المنتجات...');
      await fetchMenuItems();
      console.log('✅ تم تحديث القائمة بنجاح!');

    } catch (err: any) {
      console.error('❌❌❌ خطأ في handleSubmit ❌❌❌');
      console.error('الخطأ:', err);
      console.error('رسالة الخطأ:', err.message);
      console.error('Stack:', err.stack);

      setError(err.message || "فشل حفظ المنتج");
    } finally {
      setSubmitting(false);
      console.log('🏁 انتهت عملية الحفظ');
    }
  };
  // Handle edit
  const handleEdit = (item: MenuItem) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      description: item.description || '',
      price: Number(item.price),
      cost_price: Number(item.cost_price || 0),
      category: item.category,
      image: item.image || '',
      featured: item.featured || false,
      is_resold: (item as any).is_resold || false,
      resold_article: (item as any).resold_article?.id || (item as any).resold_article || undefined,
    });
    setImagePreview(item.image || null);
    setIsModalOpen(true);
  };

  // Handle delete
  const handleDelete = async (id: number) => {
    try {
      setError(null);
      await deleteMenuItem(id);
      setDeleteConfirm(null);
      await fetchMenuItems();
    } catch (err: any) {
      setError(err.message || "Échec de la suppression de l'article du menu");
      console.error('Error deleting menu item:', err);
    }
  };


  // Handle image change

  const API_BASE_URL = API;

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setError(null);
      console.log('📤 بدء الرفع:', file.name);

      // عرض معاينة محلية فوراً
      const localPreview = URL.createObjectURL(file);
      setImagePreview(localPreview);

      // رفع الصورة إلى Firebase عبر Django Backend
      const formData = new FormData();
      formData.append('image', file);
      formData.append('timestamp', Date.now().toString());

      console.log('🚀 جاري الرفع إلى الخادم...');
      const uploadResponse = await fetch(`${API_BASE_URL}/menu-items/upload-image/`, {
        method: 'POST',
        body: formData,
        credentials: 'include', // مهم للكوكيز
      });

      if (!uploadResponse.ok) {
        const errorData = await uploadResponse.json();
        throw new Error(errorData.error || 'فشل رفع الصورة');
      }

      const uploadData = await uploadResponse.json();
      const imageUrl = uploadData.imageUrl;
      console.log('✅ تم رفع الصورة بنجاح:', imageUrl);

      // 🔥 المهم: احفظ رابط URL وليس الملف
      setFormData(prev => ({ ...prev, image: imageUrl }));
      setImagePreview(imageUrl);
      setUploadedFile(null); // امسح الملف لأننا الآن لدينا الرابط

    } catch (err: any) {
      console.error("❌ خطأ:", err);
      setError("خطأ في رفع الصورة: " + err.message);
      setImagePreview(null);
      setUploadedFile(null);
    }
  };

  // Open modal for new item
  const openNewModal = () => {
    setEditingItem(null);
    setFormData({
      name: '',
      description: '',
      price: 0,
      cost_price: 0,
      category: 'burger',
      image: '',
      featured: false,
      is_resold: false,
      resold_article: undefined,
    });
    setImagePreview(null);
    setUploadedFile(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
    setImagePreview(null);
    setUploadedFile(null);
    setFormData({
      name: '',
      description: '',
      price: 0,
      cost_price: 0,
      category: 'burger',
      image: '',
      featured: false,
      is_resold: false,
      resold_article: undefined,
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">

      {/* Header */}
      <div className="mb-6 lg:mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-2" style={{ color: '#FF8C00' }}>
              <FaUtensils /> Produits du menu
            </h1>
            <p className="text-sm sm:text-base" style={{ color: '#999999' }}>Gérez vos articles et produits du menu</p>
          </div>
          <button
            onClick={openNewModal}
            className="px-4 py-2 rounded-lg font-semibold text-white transition-all flex items-center gap-2 self-start sm:self-auto"
            style={{ backgroundColor: '#FF8C00' }}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#E67E00'; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FF8C00'; }}
          >
            <Plus size={18} />
            Ajouter un article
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
            placeholder="Rechercher dans votre menu..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border focus:outline-none transition-all"
            style={{ borderColor: '#FFD700', color: '#333333' }}
          />
        </div>

        {/* Sort */}
        <div className="relative">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="pl-4 pr-10 py-2 rounded-lg border focus:outline-none cursor-pointer appearance-none"
            style={{ borderColor: '#FFD700', color: '#333333' }}
          >
            <option value="name">Trier par : Nom</option>
            <option value="price">Trier par : Prix</option>
            <option value="category">Trier par : Catégorie</option>
            <option value="popular">Trier par : Popularité</option>
          </select>
          <ChevronDown
            size={18}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none"
            style={{ color: '#999999' }}
          />
        </div>

        {/* Refresh */}
        <button
          onClick={handleRefresh}
          disabled={refreshing || loading}
          className="px-4 py-2 rounded-lg border font-medium flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ borderColor: '#FFD700', color: '#FF8C00' }}
          onMouseEnter={(e) => {
            if (!refreshing) e.currentTarget.style.backgroundColor = '#FFFAF0';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
          }}
        >
          <RefreshCw size={18} className={refreshing || loading ? 'animate-spin' : ''} />
          {refreshing ? 'Actualisation...' : 'Actualiser'}
        </button>
      </div>

      {/* Category Tabs */}
      <div className="bg-white rounded-lg border mb-6 p-2 overflow-x-auto" style={{ borderColor: '#FFD700' }}>
        <div className="flex gap-2 min-w-max">
          {categories.map((category) => {
            const isActive = activeTab === category;
            return (
              <button
                key={category}
                onClick={() => setActiveTab(category)}
                className="px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2 whitespace-nowrap"
                style={{
                  backgroundColor: isActive ? '#FF8C00' : 'transparent',
                  color: isActive ? '#FFFFFF' : '#333333',
                }}
              >
                {categoryLabels[category]}
                <span
                  className="text-xs px-2 py-0.5 rounded-full font-bold"
                  style={{
                    backgroundColor: isActive ? 'rgba(255, 255, 255, 0.2)' : '#FFFAF0',
                    color: isActive ? '#FFFFFF' : '#FF8C00',
                  }}
                >
                  {getCategoryCount(category)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Loading State */}
      {loading && !refreshing && (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <RefreshCw size={32} className="animate-spin mx-auto mb-4" style={{ color: '#FF8C00' }} />
            <p style={{ color: '#999999' }}>Chargement des articles du menu...</p>
          </div>
        </div>
      )}

      {/* Menu Items Grid */}
      {!loading && (
        filteredItems.length === 0 ? (
          <div className="bg-white rounded-lg border p-12 text-center" style={{ borderColor: '#FFD700' }}>
            <Package size={48} className="mx-auto mb-4" style={{ color: '#999999' }} />
            <p className="text-lg font-medium mb-2" style={{ color: '#333333' }}>Aucun résultat trouvé</p>
            <p style={{ color: '#999999' }}>
              {searchQuery ? 'Essayez de modifier vos critères de recherche' : 'Aucun article dans cette catégorie'}
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-6">
              {paginatedItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-lg border overflow-hidden hover:shadow-lg transition-all duration-300"
                  style={{ borderColor: '#FFD700' }}
                >
                  {/* Card Image */}
                  <div className="h-48 bg-gray-100 relative overflow-hidden">
                    {item.image ? (
                      <img
                        src={normalizeImageUrl(item.image) || undefined}
                        alt={item.name}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center" style={{ backgroundColor: '#FFFAF0' }}>
                        <Package size={48} style={{ color: '#FFD700' }} />
                      </div>
                    )}
                    <div className="absolute top-3 left-3">
                      <span
                        className="px-3 py-1 rounded-full text-xs font-bold"
                        style={{ backgroundColor: 'rgba(255, 255, 255, 0.92)', color: '#333333', border: '1px solid #FFD700' }}
                      >
                        {categoryLabels[item.category] || item.category}
                      </span>
                    </div>
                    {item.featured && (
                      <div
                        className="absolute top-3 right-3 text-white text-xs font-bold uppercase tracking-wide px-3 py-1 rounded-full"
                        style={{ backgroundColor: '#FF8C00' }}
                      >
                        À la une
                      </div>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="p-5">
                    <h3 className="font-bold text-lg mb-1" style={{ color: '#333333' }}>{item.name}</h3>
                    <p className="text-sm mb-3 line-clamp-2 italic" style={{ color: '#999999', minHeight: '40px' }}>
                      {item.description || 'Une recette secrète de Nostalgie...'}
                    </p>

                    {item.extras && item.extras.length > 0 && (
                      <div className="mb-3 text-xs" style={{ color: '#666666' }}>
                        <span className="font-semibold" style={{ color: '#333333' }}>Suppléments : </span>
                        {item.extras.map(extra => `${extra.name} (+${Number(extra.price).toFixed(0)} DA)`).join(', ')}
                      </div>
                    )}

                    <div className="flex justify-between items-center pt-4 border-t" style={{ borderColor: '#FFFAF0' }}>
                      <span className="text-xl font-bold" style={{ color: '#FF8C00' }}>
                        {Number(item.price).toFixed(2)} <span className="text-sm font-semibold" style={{ color: '#FFB347' }}>DA</span>
                      </span>
                      <div className="flex gap-1">
                        <button
                          onClick={() => handleEdit(item)}
                          className="p-2 rounded-lg transition-all"
                          style={{ backgroundColor: '#EFF6FF', color: '#3B82F6' }}
                          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#DBEAFE'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#EFF6FF'; }}
                          title="Modifier"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(item.id)}
                          className="p-2 rounded-lg transition-all"
                          style={{ backgroundColor: '#FEE2E2', color: '#EF4444' }}
                          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FECACA'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FEE2E2'; }}
                          title="Supprimer"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="bg-white rounded-lg border p-4 flex items-center justify-between flex-wrap gap-4" style={{ borderColor: '#FFD700' }}>
                <p className="text-sm" style={{ color: '#999999' }}>
                  Page <strong style={{ color: '#FF8C00' }}>{currentPage}</strong> sur <strong style={{ color: '#333333' }}>{totalPages}</strong>
                </p>
                <div className="flex items-center gap-2">
                  <button
                    className="p-2 rounded-lg border transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ borderColor: '#FFD700', color: '#FF8C00' }}
                    disabled={currentPage === 1 || loading}
                    onClick={() => setCurrentPage(currentPage - 1)}
                  >
                    <ChevronLeft size={18} />
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      disabled={loading}
                      className="w-10 h-10 rounded-lg font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{
                        backgroundColor: currentPage === page ? '#FF8C00' : 'transparent',
                        color: currentPage === page ? '#FFFFFF' : '#333333',
                        border: `1px solid ${currentPage === page ? '#FF8C00' : '#FFD700'}`,
                      }}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    className="p-2 rounded-lg border transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ borderColor: '#FFD700', color: '#FF8C00' }}
                    disabled={currentPage === totalPages || loading}
                    onClick={() => setCurrentPage(currentPage + 1)}
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            )}
          </>
        )
      )}

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border max-w-2xl w-full max-h-[90vh] overflow-y-auto" style={{ borderColor: '#FFD700' }}>
            {/* Modal Header */}
            <div className="sticky top-0 bg-white px-6 py-4 border-b flex justify-between items-center z-10" style={{ borderColor: '#FFD700' }}>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg" style={{ backgroundColor: '#FFFAF0' }}>
                  <Plus size={20} style={{ color: '#FF8C00' }} />
                </div>
                <h2 className="text-xl font-bold" style={{ color: '#333333' }}>
                  {editingItem ? 'Modifier le produit' : 'Créer un nouveau produit'}
                </h2>
              </div>
              <button
                onClick={closeModal}
                className="p-1 rounded-lg transition-colors hover:bg-gray-100"
                style={{ color: '#999999' }}
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                {/* Name & Description */}
                <div className="md:col-span-2 space-y-4">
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
                      placeholder="ex. Burger Royal au Fromage"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>
                      Description
                      {generatingDescription && (
                        <span className="ml-2 text-xs" style={{ color: '#FF8C00' }}>
                          <Sparkles size={11} className="inline animate-pulse mr-1" />
                          Génération en cours...
                        </span>
                      )}
                    </label>
                    <textarea
                      className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all resize-none"
                      style={{ borderColor: '#FFD700', color: '#333333' }}
                      rows={3}
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Décrivez les saveurs, les ingrédients et la magie..."
                      disabled={generatingDescription}
                    />
                    {generatingDescription && (
                      <p className="text-xs mt-1 flex items-center gap-1" style={{ color: '#FF8C00' }}>
                        <Loader2 size={11} className="animate-spin" />
                        L'IA analyse votre image et génère une description appétissante...
                      </p>
                    )}
                  </div>
                </div>

                {/* Category & Featured */}
                <div className="space-y-4">
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium mb-1" style={{ color: '#333333' }}>
                      <Tag size={15} style={{ color: '#FF8C00' }} /> Catégorie <span className="text-red-500">*</span>
                    </label>
                    <select
                      required
                      className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all appearance-none cursor-pointer"
                      style={{ borderColor: '#FFD700', color: '#333333' }}
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    >
                      {categories.filter(c => c !== 'All').map(cat => (
                        <option key={cat} value={cat}>{categoryLabels[cat]}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-3 p-3 rounded-lg" style={{ backgroundColor: '#FFFAF0', border: '1px solid #FFD700' }}>
                    <input
                      type="checkbox"
                      id="featured-check"
                      className="w-5 h-5 cursor-pointer"
                      style={{ accentColor: '#FF8C00' }}
                      checked={formData.featured}
                      onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                    />
                    <label htmlFor="featured-check" className="text-sm font-medium cursor-pointer select-none" style={{ color: '#333333' }}>
                      Marquer comme vedette / Produit populaire
                    </label>
                  </div>
                </div>

                {/* Prices */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>
                      Prix de vente (DA)
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      step="0.01"
                      className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all font-bold"
                      style={{ borderColor: '#FFD700', color: '#FF8C00' }}
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                      placeholder="0,00"
                    />
                  </div>
                  <p className="text-xs italic" style={{ color: '#999999' }}>Saisissez les prix en dinar algérien (DA)</p>

                  {/* IS RESOLD TOGGLE */}
                  <div className="rounded-xl border-2 p-3 transition-all" style={{ borderColor: (formData as any).is_resold ? '#FF8C00' : '#E5E7EB', background: (formData as any).is_resold ? '#FEF3C7' : '#FAFAFA' }}>
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        id="is-resold-check"
                        className="w-5 h-5 cursor-pointer"
                        style={{ accentColor: '#FF8C00' }}
                        checked={(formData as any).is_resold || false}
                        onChange={(e) => setFormData({ ...formData, is_resold: e.target.checked, resold_article: undefined } as any)}
                      />
                      <label htmlFor="is-resold-check" className="text-sm font-semibold cursor-pointer flex items-center gap-2" style={{ color: '#374151' }}>
                        <ShoppingBag size={15} style={{ color: '#FF8C00' }} />
                        Article revendu (stock géré séparément)
                      </label>
                    </div>
                    {(formData as any).is_resold && (
                      <div className="mt-3">
                        <label className="block text-xs font-semibold mb-1.5" style={{ color: '#6B7280' }}>ARTICLE LIÉ *</label>
                        <select
                          required={(formData as any).is_resold}
                          className="w-full px-3 py-2.5 rounded-lg border text-sm outline-none"
                          style={{ borderColor: '#FF8C00', color: '#1F2937' }}
                          value={(formData as any).resold_article || ''}
                          onChange={(e) => setFormData({ ...formData, resold_article: e.target.value ? parseInt(e.target.value) : undefined } as any)}
                        >
                          <option value="">Sélectionner un article à revendre...</option>
                          {resoldArticles.map(art => (
                            <option key={art.id} value={art.id}>
                              {art.name} — {art.selling_price} DA / {art.unit || 'pièce'} (stock: {art.stock})
                            </option>
                          ))}
                        </select>
                        {resoldArticles.length === 0 && (
                          <p className="text-xs mt-1" style={{ color: '#EF4444' }}>Aucun article revendu disponible. Créez-en d'abord dans « Articles à revendre ».</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Image Section */}
                <div className="md:col-span-2">
                  <label className="flex items-center gap-2 text-sm font-medium mb-3" style={{ color: '#333333' }}>
                    Image du produit
                    {/* <span className="flex items-center gap-1 text-xs" style={{ color: '#FF8C00' }}>
                      <Sparkles size={11} />
                      Description auto-générée par IA
                    </span> */}
                  </label>
                  <div className="flex flex-col md:flex-row gap-5 items-start">
                    <div className="relative w-36 h-36 flex-shrink-0">
                      {imagePreview ? (
                        <>
                          <img
                            src={normalizeImageUrl(imagePreview) || undefined}
                            alt="Aperçu"
                            className="w-36 h-36 object-cover rounded-lg border"
                            style={{ borderColor: '#FFD700' }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setImagePreview(null);
                              setUploadedFile(null);
                              setFormData({ ...formData, image: '' });
                            }}
                            className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                          >
                            <X size={13} />
                          </button>
                        </>
                      ) : (
                        <div
                          className="w-36 h-36 rounded-lg border-2 border-dashed flex flex-col items-center justify-center gap-1"
                          style={{ borderColor: '#FFD700', backgroundColor: '#FFFAF0' }}
                        >
                          <Plus size={22} style={{ color: '#FFD700' }} />
                          <span className="text-xs font-medium" style={{ color: '#999999' }}>Aucune image</span>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 w-full">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                        className="hidden"
                        id="image-upload"
                        disabled={generatingDescription}
                      />
                      <label
                        htmlFor="image-upload"
                        className={`flex flex-col items-center justify-center w-full p-5 rounded-lg cursor-pointer transition-all ${generatingDescription ? 'opacity-50 cursor-not-allowed' : ''}`}
                        style={{ border: '2px dashed #FFD700', backgroundColor: '#FFFAF0' }}
                      >
                        <span className="text-sm font-semibold mb-1" style={{ color: '#FF8C00' }}>
                          {generatingDescription ? 'Traitement en cours...' : 'Cliquez pour téléverser la photo'}
                        </span>
                        <span className="text-xs" style={{ color: '#999999' }}>PNG, JPG ou WebP (Max. 5 Mo)</span>
                        <span className="text-xs mt-1 flex items-center gap-1" style={{ color: '#FF8C00' }}>
                          <Sparkles size={10} />
                          Description générée automatiquement
                        </span>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Existing extras preview (read-only) */}
                {editingItem && editingItem.extras && editingItem.extras.length > 0 && (
                  <div className="md:col-span-2 space-y-2 p-4 rounded-lg border" style={{ borderColor: '#FFD700', backgroundColor: '#FFFAF0' }}>
                    <h3 className="text-sm font-semibold" style={{ color: '#333333' }}>
                      Suppléments configurés pour ce produit
                    </h3>
                    <ul className="text-xs space-y-1" style={{ color: '#666666' }}>
                      {editingItem.extras.map(extra => (
                        <li key={extra.id} className="flex items-center justify-between">
                          <span>{extra.name}</span>
                          <span className="font-semibold" style={{ color: '#FF8C00' }}>
                            +{Number(extra.price).toFixed(0)} DA
                          </span>
                        </li>
                      ))}
                    </ul>
                    <p className="text-xs" style={{ color: '#999999' }}>
                      Ces suppléments apparaissent sur l&apos;interface client et sont ajoutés au prix de base.
                    </p>
                  </div>
                )}
              </div>

              {/* Form Actions */}
              <div className="flex gap-3 pt-4 border-t" style={{ borderColor: '#FFD700' }}>
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 px-4 py-2 rounded-lg font-medium transition-all border"
                  style={{ borderColor: '#FFD700', color: '#333333' }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FFFAF0'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                  disabled={submitting || generatingDescription}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-[2] px-4 py-2 rounded-lg font-semibold text-white transition-all flex items-center justify-center gap-2"
                  style={{ backgroundColor: '#FF8C00' }}
                  onMouseEnter={(e) => { if (!submitting) e.currentTarget.style.backgroundColor = '#E67E00'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FF8C00'; }}
                  disabled={submitting || generatingDescription}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Enregistrement en cours...
                    </>
                  ) : (
                    <>
                      <Save size={18} />
                      {editingItem ? 'Mettre à jour le produit' : 'Créer le produit'}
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
          <div className="bg-white rounded-lg border max-w-md w-full p-6 text-center" style={{ borderColor: '#FFD700' }}>
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
              style={{ backgroundColor: '#FEE2E2' }}
            >
              <Trash2 size={32} className="text-red-500" />
            </div>
            <h2 className="text-xl font-bold mb-2" style={{ color: '#333333' }}>Supprimer le produit ?</h2>
            <p className="mb-6 leading-relaxed" style={{ color: '#999999' }}>
              Êtes-vous sûr de vouloir supprimer cet article ? Cette action supprimera définitivement le produit de votre menu.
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
                Oui, supprimer
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}