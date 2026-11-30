import React, { useState, useEffect, useCallback } from 'react';
import { Package2, Plus, Search, Edit2, Trash2, X, Save, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import {
  getResoldArticles,
  createResoldArticle,
  patchResoldArticle,
  deleteResoldArticle,
} from '../../shared/api/resold-articles';
import type { ResoldArticle, CreateResoldArticleData, UpdateResoldArticleData } from '../../shared/api/resold-articles';
import { getSuppliers } from '../../shared/api/suppliers';
import type { Supplier } from '../../shared/api/suppliers';

const UNITS = ['pièce', 'bouteille', 'canette', 'sachet', 'boite', 'kg', 'l', 'unité'];
const CATEGORIES = ['Boissons', 'Snacks', 'Confiserie', 'Tabac', 'Épicerie', 'Hygiène', 'Autres'];

const emptyForm = (): CreateResoldArticleData => ({
  name: '',
  category: 'Boissons',
  purchase_price: 0,
  selling_price: 0,
  stock: 0,
  unit: 'pièce',
  suppliers: [],
});

export default function ResoldArticlesManagement() {
  const [articles, setArticles] = useState<ResoldArticle[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<ResoldArticle | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [formData, setFormData] = useState<CreateResoldArticleData>(emptyForm());

  // Fetch all
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [arts, sups] = await Promise.all([getResoldArticles(), getSuppliers()]);
      setArticles(arts);
      setSuppliers(sups);
    } catch (err: any) {
      setError(err.message || 'Échec du chargement des articles');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const filtered = articles.filter(a =>
    a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (a.category || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  // KPIs
  const totalStock = articles.reduce((s, a) => s + Number(a.stock || 0), 0);
  const totalValue = articles.reduce((s, a) => s + Number(a.stock || 0) * Number(a.selling_price || 0), 0);
  const lowStock = articles.filter(a => Number(a.stock || 0) < 20).length;

  // Open new
  const openNewModal = () => {
    setEditingArticle(null);
    setFormData(emptyForm());
    setIsModalOpen(true);
  };

  // Open edit
  const openEdit = (article: ResoldArticle) => {
    setEditingArticle(article);
    setFormData({
      name: article.name,
      category: article.category,
      purchase_price: Number(article.purchase_price),
      selling_price: Number(article.selling_price),
      stock: Number(article.stock || 0),
      unit: article.unit || 'pièce',
      suppliers: article.suppliers || [],
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingArticle(null);
    setFormData(emptyForm());
  };

  // Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError(null);
      if (editingArticle) {
        await patchResoldArticle(editingArticle.id, formData as UpdateResoldArticleData);
      } else {
        await createResoldArticle(formData);
      }
      closeModal();
      await fetchData();
    } catch (err: any) {
      setError(err.message || 'Échec de l\'enregistrement');
    } finally {
      setSubmitting(false);
    }
  };

  // Delete
  const handleDelete = async (id: number) => {
    try {
      setError(null);
      await deleteResoldArticle(id);
      setDeleteConfirm(null);
      await fetchData();
    } catch (err: any) {
      setError(err.message || 'Échec de la suppression');
    }
  };

  const getStockColor = (stock: number) => {
    if (stock < 10) return '#EF4444';
    if (stock < 30) return '#F59E0B';
    return '#10B981';
  };

  return (
    <div className="min-h-screen p-6" style={{ background: '#F9FAFB' }}>

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center shadow-sm" style={{ background: 'linear-gradient(135deg, #FEF3C7, #FDE68A)' }}>
            <Package2 size={22} style={{ color: '#D97706' }} />
          </div>
          <div>
            <h1 className="text-xl font-bold" style={{ color: '#1F2937', fontFamily: 'Poppins, sans-serif' }}>
              Articles à revendre
            </h1>
            <p className="text-sm" style={{ color: '#6B7280' }}>
              Gérez vos produits revendus directement en caisse
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchData}
            disabled={loading}
            className="p-2.5 rounded-xl border transition-all hover:bg-gray-50 active:scale-95"
            style={{ borderColor: '#E5E7EB' }}
            title="Rafraîchir"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} style={{ color: '#6B7280' }} />
          </button>
          <button
            onClick={openNewModal}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-semibold transition-all hover:opacity-90 active:scale-95 shadow-md"
            style={{ background: 'linear-gradient(135deg, #FF8C00, #FF6B00)' }}
          >
            <Plus size={16} />
            Ajouter un article
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
          <AlertCircle size={18} className="text-red-500 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-red-800 text-sm font-medium">{error}</p>
          </div>
          <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600 transition-colors">
            <X size={16} />
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Articles total', value: articles.length, sub: 'références en stock', color: '#3B82F6', bg: '#EFF6FF', icon: '📦' },
          { label: 'Stock total', value: totalStock.toLocaleString(), sub: 'unités disponibles', color: '#10B981', bg: '#ECFDF5', icon: '🗃️' },
          { label: 'Valeur totale', value: `${totalValue.toLocaleString('fr-DZ')} DA`, sub: 'au prix de vente', color: '#FF8C00', bg: '#FEF3C7', icon: '💰' },
        ].map((card, i) => (
          <div key={i} className="rounded-2xl p-4 border shadow-sm" style={{ background: '#FFFFFF', borderColor: '#E5E7EB' }}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium" style={{ color: '#6B7280' }}>{card.label}</span>
              <span className="w-8 h-8 rounded-xl flex items-center justify-center text-base" style={{ background: card.bg }}>
                {card.icon}
              </span>
            </div>
            <div className="text-2xl font-bold" style={{ color: '#1F2937' }}>{card.value}</div>
            <div className="text-xs mt-1 flex items-center gap-1" style={{ color: '#9CA3AF' }}>
              {lowStock > 0 && i === 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-xs font-semibold mr-1" style={{ background: '#FEF2F2', color: '#EF4444' }}>
                  ⚠ {lowStock} bas
                </span>
              )}
              {card.sub}
            </div>
          </div>
        ))}
      </div>

      {/* Search bar */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#9CA3AF' }} />
          <input
            type="text"
            placeholder="Rechercher un article ou une catégorie..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm outline-none"
            style={{ borderColor: '#E5E7EB', color: '#1F2937', background: '#FFFFFF' }}
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border overflow-hidden shadow-sm" style={{ background: '#FFFFFF', borderColor: '#E5E7EB' }}>
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={28} className="animate-spin" style={{ color: '#FF8C00' }} />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20" style={{ color: '#9CA3AF' }}>
            <Package2 size={40} className="mx-auto mb-3 opacity-30" />
            <p className="font-medium">Aucun article trouvé</p>
            <p className="text-sm mt-1">Cliquez sur « Ajouter un article » pour commencer</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
                {['Article', 'Catégorie', 'Fournisseurs', 'Prix achat', 'Prix vente', 'Stock', 'Actions'].map(h => (
                  <th key={h} className="text-left px-4 py-3 font-semibold" style={{ color: '#6B7280', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((article, idx) => (
                <tr
                  key={article.id}
                  className="transition-colors hover:bg-orange-50/40 group"
                  style={{ borderBottom: idx < filtered.length - 1 ? '1px solid #F3F4F6' : 'none' }}
                >
                  <td className="px-4 py-3">
                    <div className="font-semibold" style={{ color: '#1F2937' }}>{article.name}</div>
                    <div className="text-xs mt-0.5" style={{ color: '#9CA3AF' }}>{article.unit || '—'}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium" style={{ background: '#FEF3C7', color: '#92400E' }}>
                      {article.category || '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs" style={{ color: '#6B7280' }}>
                    {article.suppliers_list && article.suppliers_list.length > 0
                      ? article.suppliers_list.join(', ')
                      : <span style={{ color: '#D1D5DB' }}>—</span>}
                  </td>
                  <td className="px-4 py-3 font-medium" style={{ color: '#374151' }}>
                    {Number(article.purchase_price).toLocaleString('fr-DZ')} DA
                  </td>
                  <td className="px-4 py-3 font-semibold" style={{ color: '#FF8C00' }}>
                    {Number(article.selling_price).toLocaleString('fr-DZ')} DA
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-bold text-base" style={{ color: getStockColor(Number(article.stock || 0)) }}>
                      {Number(article.stock || 0)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => openEdit(article)}
                        className="p-1.5 rounded-lg transition-all hover:bg-orange-50 active:scale-95"
                        style={{ color: '#FF8C00' }}
                        title="Modifier"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        onClick={() => setDeleteConfirm(article.id)}
                        className="p-1.5 rounded-lg transition-all hover:bg-red-50 active:scale-95"
                        style={{ color: '#EF4444' }}
                        title="Supprimer"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-white px-6 py-4 border-b flex justify-between items-center rounded-t-2xl" style={{ borderColor: '#F3F4F6' }}>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: '#FEF3C7' }}>
                  <Package2 size={18} style={{ color: '#D97706' }} />
                </div>
                <h2 className="text-lg font-bold" style={{ color: '#1F2937' }}>
                  {editingArticle ? 'Modifier l\'article' : 'Ajouter un article à revendre'}
                </h2>
              </div>
              <button onClick={closeModal} className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors" style={{ color: '#9CA3AF' }}>
                <X size={18} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Name */}
              <div>
                <label className="block text-sm font-semibold mb-1.5" style={{ color: '#374151' }}>
                  Nom <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-orange-400/30"
                  style={{ borderColor: '#E5E7EB', color: '#1F2937' }}
                  placeholder="ex. Coca-Cola 33cl"
                />
              </div>

              {/* Category + Unit */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold mb-1.5" style={{ color: '#374151' }}>
                    Catégorie
                  </label>
                  <select
                    value={formData.category}
                    onChange={e => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border text-sm outline-none appearance-none focus:ring-2 focus:ring-orange-400/30"
                    style={{ borderColor: '#E5E7EB', color: '#1F2937' }}
                  >
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5" style={{ color: '#374151' }}>
                    Unité
                  </label>
                  <select
                    value={formData.unit}
                    onChange={e => setFormData({ ...formData, unit: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border text-sm outline-none appearance-none focus:ring-2 focus:ring-orange-400/30"
                    style={{ borderColor: '#E5E7EB', color: '#1F2937' }}
                  >
                    {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
              </div>

              {/* Stock (non-modifiable) */}
              <div>
                <label className="block text-sm font-semibold mb-1.5" style={{ color: '#374151' }}>
                  Stock
                </label>
                <input
                  type="number"
                  disabled
                  value={formData.stock || 0}
                  className="w-full px-4 py-2.5 rounded-xl border text-sm bg-gray-100 cursor-not-allowed"
                  style={{ borderColor: '#E5E7EB', color: '#6B7280' }}
                />
                <p className="text-xs mt-1" style={{ color: '#9CA3AF' }}>
                  Le stock et le prix d'achat sont gérés automatiquement par les transactions fournisseurs.
                </p>
              </div>

              {/* Suppliers */}
              <div>
                <label className="block text-sm font-semibold mb-1.5" style={{ color: '#374151' }}>
                  Fournisseurs
                </label>
                <select
                  multiple
                  value={(formData.suppliers || []).map(String)}
                  onChange={e => {
                    const selected = Array.from(e.target.selectedOptions).map(o => parseInt(o.value));
                    setFormData({ ...formData, suppliers: selected });
                  }}
                  className="w-full px-4 py-2.5 rounded-xl border text-sm outline-none"
                  style={{ borderColor: '#E5E7EB', color: '#1F2937', height: '100px' }}
                >
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                <p className="text-xs mt-1" style={{ color: '#9CA3AF' }}>Maintenez Ctrl pour sélectionner plusieurs fournisseurs</p>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 py-2.5 rounded-xl border text-sm font-medium transition-all hover:bg-gray-50"
                  style={{ borderColor: '#E5E7EB', color: '#374151' }}
                  disabled={submitting}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-[2] py-2.5 rounded-xl text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all hover:opacity-90 shadow-md"
                  style={{ background: 'linear-gradient(135deg, #FF8C00, #FF6B00)' }}
                  disabled={submitting}
                >
                  {submitting ? (
                    <><Loader2 size={16} className="animate-spin" /> Enregistrement...</>
                  ) : (
                    <><Save size={16} /> {editingArticle ? 'Mettre à jour' : 'Créer l\'article'}</>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm text-center">
            <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
              <Trash2 size={24} className="text-red-500" />
            </div>
            <h3 className="text-lg font-bold mb-2" style={{ color: '#1F2937' }}>Supprimer l'article ?</h3>
            <p className="text-sm mb-6" style={{ color: '#6B7280' }}>
              Cette action est irréversible et supprimera définitivement cet article.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-2.5 rounded-xl border text-sm font-medium hover:bg-gray-50 transition-all"
                style={{ borderColor: '#E5E7EB', color: '#374151' }}
              >
                Annuler
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-sm font-semibold hover:bg-red-600 transition-all"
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
