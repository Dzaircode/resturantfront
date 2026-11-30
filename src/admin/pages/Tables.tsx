import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Trash2, Search, RefreshCw, AlertCircle, X, MapPin, Users } from 'lucide-react';
import { FaTable } from 'react-icons/fa';
import { getTables, createTable, updateTable, deleteTable, type Table, type CreateTableData } from '../../shared/api/tables';

export default function TablesManagement() {
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingTable, setEditingTable] = useState<Table | null>(null);
  const [formData, setFormData] = useState<CreateTableData>({
    number: '',
    capacity: 4,
    is_available: true,
    location: '',
    notes: '',
  });

  // Fetch tables
  const fetchTables = useCallback(async () => {
    try {
      setError(null);
      const data = await getTables();
      setTables(data);
    } catch (err: any) {
      const errorMessage = err.message || 'Échec du chargement des tables';
      setError(errorMessage);
      console.error('Error fetching tables:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchTables();
  }, [fetchTables]);

  // Handle refresh
  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchTables();
  };

  // Handle create/edit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setError(null);
      if (editingTable) {
        await updateTable(editingTable.id, formData);
      } else {
        await createTable(formData);
      }
      setIsModalOpen(false);
      setEditingTable(null);
      setFormData({ number: '', capacity: 4, is_available: true, location: '', notes: '' });
      await fetchTables();
    } catch (err: any) {
      setError(err.message || 'Échec de l\'enregistrement de la table');
      console.error('Error saving table:', err);
    }
  };

  // Handle edit
  const handleEdit = (table: Table) => {
    setEditingTable(table);
    setFormData({
      number: table.number,
      capacity: table.capacity,
      is_available: table.is_available,
      location: table.location,
      notes: table.notes,
    });
    setIsModalOpen(true);
  };

  // Handle delete
  const handleDelete = async (tableId: number) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cette table ? Cette action est irréversible.")) {
      return;
    }
    try {
      setError(null);
      await deleteTable(tableId);
      await fetchTables();
    } catch (err: any) {
      setError(err.message || 'Échec de la suppression de la table');
      console.error('Error deleting table:', err);
    }
  };

  // Filter tables
  const filteredTables = tables.filter(table =>
    table.number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (table.location && table.location.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6 lg:mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-2" style={{ color: '#FF8C00' }}>
              <FaTable /> Gestion des tables
            </h1>
            <p className="text-sm sm:text-base" style={{ color: '#999999' }}>
              Gérez les tables du restaurant et leur disponibilité
            </p>
          </div>
          <button
            onClick={() => {
              setEditingTable(null);
              setFormData({ number: '', capacity: 4, is_available: true, location: '', notes: '' });
              setIsModalOpen(true);
            }}
            className="px-4 py-2 rounded-lg font-semibold text-white transition-all flex items-center gap-2 self-start sm:self-auto"
            style={{ backgroundColor: '#FF8C00' }}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#E67E00'; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FF8C00'; }}
          >
            <Plus size={18} />
            Ajouter une table
          </button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
          <AlertCircle size={20} className="text-red-600 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-red-800 font-medium">Erreur lors du chargement des tables</p>
            <p className="text-red-600 text-sm">{error}</p>
          </div>
          <button
            onClick={handleRefresh}
            className="ml-auto px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            Réessayer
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
            placeholder="Rechercher par numéro de table ou emplacement..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border focus:outline-none transition-all"
            style={{ borderColor: '#FFD700', color: '#333333' }}
          />
        </div>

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
          {refreshing ? 'Actualisation...' : 'Actualiser'}
        </button>
      </div>

      {/* Loading State */}
      {loading && !refreshing && (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <RefreshCw size={32} className="animate-spin mx-auto mb-4" style={{ color: '#FF8C00' }} />
            <p style={{ color: '#999999' }}>Chargement des tables...</p>
          </div>
        </div>
      )}

      {/* Tables Grid */}
      {!loading && (
        filteredTables.length === 0 ? (
          <div className="bg-white rounded-lg border p-12 text-center" style={{ borderColor: '#FFD700' }}>
            <MapPin size={48} className="mx-auto mb-4" style={{ color: '#999999' }} />
            <p className="text-lg font-medium mb-2" style={{ color: '#333333' }}>Aucune table trouvée</p>
            <p style={{ color: '#999999' }}>
              {searchQuery ? "Essayez d'ajuster votre recherche" : 'Commencez par ajouter votre première table'}
            </p>
            {!searchQuery && (
              <button
                onClick={() => setIsModalOpen(true)}
                className="mt-4 px-6 py-2 rounded-lg font-semibold text-white transition-all flex items-center gap-2 mx-auto"
                style={{ backgroundColor: '#FF8C00' }}
              >
                <Plus size={18} />
                Ajouter une table
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {filteredTables.map((table) => (
              <div
                key={table.id}
                className="bg-white rounded-lg border p-6 hover:shadow-lg transition-all"
                style={{ borderColor: '#FFD700' }}
              >
                {/* Card Header */}
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-bold mb-1" style={{ color: '#333333' }}>
                      Table {table.number}
                    </h3>
                    {table.location && (
                      <p className="text-sm flex items-center gap-1" style={{ color: '#999999' }}>
                        <MapPin size={14} />
                        {table.location}
                      </p>
                    )}
                  </div>
                  <span
                    className="px-3 py-1 rounded-full text-xs font-semibold"
                    style={
                      table.is_available
                        ? { backgroundColor: '#ECFDF5', color: '#059669', border: '1px solid #10B981' }
                        : { backgroundColor: '#FEF2F2', color: '#DC2626', border: '1px solid #FCA5A5' }
                    }
                  >
                    {table.is_available ? 'Disponible' : 'Occupée'}
                  </span>
                </div>

                {/* Card Info */}
                <div className="space-y-2 mb-4 pb-4 border-b" style={{ borderColor: '#FFFAF0' }}>
                  <div className="flex items-center gap-2 text-sm" style={{ color: '#666666' }}>
                    <Users size={16} style={{ color: '#FF8C00' }} />
                    <span>Capacité : <strong style={{ color: '#333333' }}>{table.capacity}</strong> personnes</span>
                  </div>
                  {table.notes && (
                    <p className="text-sm line-clamp-2" style={{ color: '#666666' }}>{table.notes}</p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(table)}
                    className="flex-1 px-3 py-2 rounded-lg font-medium transition-all flex items-center justify-center gap-2 text-sm"
                    style={{ backgroundColor: '#FEF3C7', color: '#92400E' }}
                    onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FDE68A'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FEF3C7'; }}
                  >
                    <Edit2 size={15} />
                    Modifier
                  </button>
                  <button
                    onClick={() => handleDelete(table.id)}
                    className="px-3 py-2 rounded-lg font-medium transition-all flex items-center justify-center"
                    style={{ backgroundColor: '#FEE2E2', color: '#991B1B' }}
                    onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FECACA'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FEE2E2'; }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* Create/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border max-w-md w-full p-6 max-h-[90vh] overflow-y-auto" style={{ borderColor: '#FFD700' }}>
            {/* Modal Header */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold" style={{ color: '#333333' }}>
                {editingTable ? 'Modifier la table' : 'Ajouter une nouvelle table'}
              </h2>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setEditingTable(null);
                  setFormData({ number: '', capacity: 4, is_available: true, location: '', notes: '' });
                }}
                className="p-1 rounded-lg transition-colors hover:bg-gray-100"
                style={{ color: '#999999' }}
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>
                  Numéro de table <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.number}
                  onChange={(e) => setFormData({ ...formData, number: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all"
                  style={{ borderColor: '#FFD700', color: '#333333' }}
                  placeholder="ex. 1, 2, VIP-1"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>
                  Capacité
                </label>
                <input
                  type="number"
                  min="1"
                  value={formData.capacity || 4}
                  onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) || 4 })}
                  className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all"
                  style={{ borderColor: '#FFD700', color: '#333333' }}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>
                  Emplacement
                </label>
                <input
                  type="text"
                  value={formData.location || ''}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all"
                  style={{ borderColor: '#FFD700', color: '#333333' }}
                  placeholder="ex. Fenêtre, Terrasse, Salle principale"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>
                  Notes
                </label>
                <textarea
                  value={formData.notes || ''}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all"
                  style={{ borderColor: '#FFD700', color: '#333333' }}
                  rows={3}
                  placeholder="Informations supplémentaires sur cette table..."
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_available"
                  checked={formData.is_available ?? true}
                  onChange={(e) => setFormData({ ...formData, is_available: e.target.checked })}
                  className="w-5 h-5 rounded"
                  style={{ accentColor: '#FF8C00' }}
                />
                <label htmlFor="is_available" className="text-sm font-medium" style={{ color: '#333333' }}>
                  Table disponible
                </label>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingTable(null);
                    setFormData({ number: '', capacity: 4, is_available: true, location: '', notes: '' });
                  }}
                  className="flex-1 px-4 py-2 rounded-lg font-medium transition-all border"
                  style={{ borderColor: '#FFD700', color: '#333333' }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FFFAF0'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 rounded-lg font-semibold text-white transition-all"
                  style={{ backgroundColor: '#FF8C00' }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#E67E00'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FF8C00'; }}
                >
                  {editingTable ? 'Mettre à jour' : 'Ajouter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
