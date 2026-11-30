import React, { useState, useEffect, useCallback } from 'react';
import { Search, RefreshCw, Plus, Edit, Trash2, X, Save, Loader2, AlertCircle, CreditCard, User, Phone, Star, Package, ChevronDown } from 'lucide-react';
import { getClientsFidele, createClientFidele, updateClientFidele, deleteClientFidele } from '../../shared/api/clients-fidele';
import type { ClientFidele, CreateClientFideleData } from '../../shared/api/clients-fidele';
import { FaStar } from 'react-icons/fa';

export default function LoyalCustomersManagement() {
    const [clients, setClients] = useState<ClientFidele[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
    const [editingClient, setEditingClient] = useState<ClientFidele | null>(null);
    const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
    const [submitting, setSubmitting] = useState<boolean>(false);

    const [formData, setFormData] = useState<CreateClientFideleData>({
        name: '',
        phone: '',
    });

    // Fetch clients
    const fetchClients = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await getClientsFidele();
            setClients(data);
        } catch (err: any) {
            setError(err.message || 'Échec du chargement des clients fidèles');
            console.error('Error fetching clients:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchClients();
    }, [fetchClients]);

    // Filter clients
    const filteredClients = clients.filter((client) =>
        client.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        client.phone.includes(searchQuery) ||
        client.loyalty_card_number.includes(searchQuery)
    );

    // Handle form submit
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setSubmitting(true);
            setError(null);

            if (editingClient) {
                await updateClientFidele(editingClient.id, formData);
            } else {
                await createClientFidele(formData);
            }

            // Reset form and close modal
            setFormData({ name: '', phone: '' });
            setEditingClient(null);
            setIsModalOpen(false);

            await fetchClients();
        } catch (err: any) {
            setError(err.message || "Échec de l'enregistrement du client fidèle");
            console.error('Error saving client:', err);
        } finally {
            setSubmitting(false);
        }
    };

    // Handle edit
    const handleEdit = (client: ClientFidele) => {
        setEditingClient(client);
        setFormData({
            name: client.name,
            phone: client.phone,
        });
        setIsModalOpen(true);
    };

    // Handle delete
    const handleDelete = async (id: number) => {
        try {
            setError(null);
            await deleteClientFidele(id);
            setDeleteConfirm(null);
            await fetchClients();
        } catch (err: any) {
            setError(err.message || 'Échec de la suppression du client fidèle');
            console.error('Error deleting client:', err);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">

            {/* Header */}
            <div className="mb-6 lg:mb-8">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-2" style={{ color: '#1E7FD8' }}>
                            <FaStar /> Clients fidèles
                        </h1>
                        <p className="text-sm sm:text-base" style={{ color: '#6B7A90' }}>Gérez vos clients réguliers et votre programme de fidélité</p>
                    </div>
                    <div className="flex items-center gap-3 self-start sm:self-auto">
                        <button
                            onClick={fetchClients}
                            disabled={loading}
                            className="px-4 py-2 rounded-lg border font-medium flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            style={{ borderColor: '#4DB3E6', color: '#1E7FD8' }}
                            onMouseEnter={(e) => { if (!loading) e.currentTarget.style.backgroundColor = '#EAF3FD'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                        >
                            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
                            Actualiser
                        </button>
                        <button
                            onClick={() => { setEditingClient(null); setFormData({ name: '', phone: '' }); setIsModalOpen(true); }}
                            className="px-4 py-2 rounded-lg font-semibold text-white transition-all flex items-center gap-2"
                            style={{ backgroundColor: '#1E7FD8' }}
                            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#1769B8'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#1E7FD8'; }}
                        >
                            <Plus size={18} />
                            Ajouter
                        </button>
                    </div>
                </div>
            </div>

            {/* Error Message */}
            {error && (
                <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
                    <AlertCircle size={20} className="text-red-600 flex-shrink-0" />
                    <div>
                        <p className="text-red-800 font-medium">Erreur</p>
                        <p className="text-red-600 text-sm">{error}</p>
                    </div>
                    <button
                        onClick={() => setError(null)}
                        className="ml-auto p-1.5 rounded-lg text-red-400 hover:bg-red-100 transition-colors"
                    >
                        <X size={16} />
                    </button>
                </div>
            )}

            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <div className="bg-white rounded-lg border p-4" style={{ borderColor: '#4DB3E6' }}>
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-lg" style={{ backgroundColor: '#EAF3FD' }}>
                            <User size={20} style={{ color: '#1E7FD8' }} />
                        </div>
                        <div>
                            <p className="text-xs font-medium" style={{ color: '#6B7A90' }}>Total des clients fidèles</p>
                            <p className="text-xl font-bold" style={{ color: '#1F2A44' }}>{clients.length}</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white rounded-lg border p-4" style={{ borderColor: '#4DB3E6' }}>
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-lg" style={{ backgroundColor: '#EAF3FD' }}>
                            <CreditCard size={20} style={{ color: '#1E7FD8' }} />
                        </div>
                        <div>
                            <p className="text-xs font-medium" style={{ color: '#6B7A90' }}>Cartes de fidélité actives</p>
                            <p className="text-xl font-bold" style={{ color: '#1E7FD8' }}>
                                {clients.filter(c => c.loyalty_card_number).length}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Filters Bar */}
            <div className="bg-white rounded-lg border p-4 mb-6 flex flex-wrap items-center gap-4" style={{ borderColor: '#4DB3E6' }}>
                <div className="relative flex-1 min-w-[200px]">
                    <Search
                        size={20}
                        className="absolute left-3 top-1/2 transform -translate-y-1/2"
                        style={{ color: '#6B7A90' }}
                    />
                    <input
                        type="text"
                        placeholder="Rechercher par nom, téléphone ou numéro de carte..."
                        className="w-full pl-10 pr-4 py-2 rounded-lg border focus:outline-none transition-all"
                        style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            </div>

            {/* Loading State */}
            {loading && clients.length === 0 ? (
                <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                        <RefreshCw size={32} className="animate-spin mx-auto mb-4" style={{ color: '#1E7FD8' }} />
                        <p style={{ color: '#6B7A90' }}>Chargement des clients...</p>
                    </div>
                </div>
            ) : filteredClients.length === 0 ? (
                <div className="bg-white rounded-lg border p-12 text-center" style={{ borderColor: '#4DB3E6' }}>
                    <Package size={48} className="mx-auto mb-4" style={{ color: '#6B7A90' }} />
                    <p className="text-lg font-medium mb-2" style={{ color: '#1F2A44' }}>Aucun client trouvé</p>
                    <p style={{ color: '#6B7A90' }}>
                        {searchQuery ? 'Essayez de modifier vos critères de recherche' : 'Aucun client fidèle pour le moment'}
                    </p>
                </div>
            ) : (
                /* Table */
                <div className="bg-white rounded-lg border overflow-hidden" style={{ borderColor: '#4DB3E6' }}>
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead style={{ background: 'linear-gradient(135deg, #EAF3FD, #FFFFFF)' }}>
                                <tr>
                                    <th className="px-3 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Client</th>
                                    <th className="px-3 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Carte de fidélité</th>
                                    <th className="px-3 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Total dépensé</th>
                                    <th className="px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredClients.map((client) => (
                                    <tr
                                        key={client.id}
                                        className="border-t hover:bg-gray-50 transition-colors group"
                                        style={{ borderColor: '#EAF3FD' }}
                                    >
                                        <td className="px-3 sm:px-6 py-3 sm:py-4">
                                            <div className="flex items-center gap-3">
                                                <div
                                                    className="w-9 h-9 rounded-lg flex items-center justify-center font-bold text-sm"
                                                    style={{ backgroundColor: '#EAF3FD', color: '#1E7FD8' }}
                                                >
                                                    {client.name.charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <p className="font-semibold text-sm" style={{ color: '#1F2A44' }}>{client.name}</p>
                                                    <div className="flex items-center gap-1 text-xs" style={{ color: '#6B7A90' }}>
                                                        <Phone size={10} />
                                                        {client.phone}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-3 sm:px-6 py-3 sm:py-4">
                                            <div
                                                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold w-fit"
                                                style={{ backgroundColor: '#EAF3FD', color: '#1E7FD8', border: '1px solid #4DB3E6' }}
                                            >
                                                <CreditCard size={12} />
                                                <span className="font-mono tracking-wider">{client.loyalty_card_number}</span>
                                            </div>
                                        </td>
                                        <td className="px-3 sm:px-6 py-3 sm:py-4">
                                            <span className="font-semibold text-sm" style={{ color: '#10B981' }}>
                                                DZD {Number(client.total_spent).toFixed(2)}
                                            </span>
                                        </td>
                                        <td className="px-3 sm:px-6 py-3 sm:py-4">
                                            <div className="flex items-center justify-end gap-1">
                                                <button
                                                    onClick={() => handleEdit(client)}
                                                    className="p-2 rounded-lg transition-all"
                                                    style={{ color: '#6B7A90' }}
                                                    onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#EAF3FD'; e.currentTarget.style.color = '#1E7FD8'; }}
                                                    onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#6B7A90'; }}
                                                    title="Modifier"
                                                >
                                                    <Edit size={16} />
                                                </button>
                                                <button
                                                    onClick={() => setDeleteConfirm(client.id)}
                                                    className="p-2 rounded-lg transition-all text-red-400 hover:text-red-600 hover:bg-red-50"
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
            )}

            {/* Add/Edit Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/50" onClick={() => setIsModalOpen(false)}></div>
                    <div className="relative bg-white rounded-lg border w-full max-w-md" style={{ borderColor: '#4DB3E6' }}>
                        {/* Modal Header */}
                        <div className="p-4 flex items-center justify-between border-b" style={{ borderColor: '#EAF3FD' }}>
                            <div>
                                <h3 className="text-lg font-bold" style={{ color: '#1F2A44' }}>
                                    {editingClient ? 'Modifier le client' : 'Ajouter un client fidèle'}
                                </h3>
                                <p className="text-xs" style={{ color: '#6B7A90' }}>
                                    {editingClient ? 'Mettre à jour les informations' : 'Créer un nouveau profil de fidélité'}
                                </p>
                            </div>
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="p-1.5 rounded-lg transition-colors"
                                style={{ color: '#6B7A90' }}
                                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#EAF3FD'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-4 space-y-4">
                            <div>
                                <label className="block text-sm font-medium mb-1" style={{ color: '#1F2A44' }}>Nom complet</label>
                                <input
                                    required
                                    type="text"
                                    className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all"
                                    style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                                    placeholder="ex. John Doe"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1" style={{ color: '#1F2A44' }}>Numéro de téléphone</label>
                                <input
                                    required
                                    type="tel"
                                    className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all font-mono"
                                    style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                                    placeholder="ex. 05XXXXXXXX"
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                />
                            </div>

                            {!editingClient && (
                                <div className="p-3 rounded-lg flex items-start gap-3" style={{ backgroundColor: '#EAF3FD', border: '1px solid #4DB3E6' }}>
                                    <CreditCard size={16} className="mt-0.5 flex-shrink-0" style={{ color: '#1E7FD8' }} />
                                    <p className="text-xs" style={{ color: '#666666' }}>
                                        Un numéro de carte de fidélité unique à 8 chiffres sera <span className="font-semibold" style={{ color: '#1E7FD8' }}>généré automatiquement</span> pour ce client.
                                    </p>
                                </div>
                            )}

                            {/* Modal buttons */}
                            <div className="flex items-center gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="flex-1 py-2 rounded-lg border font-medium transition-all"
                                    style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                                    onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#EAF3FD'; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                                >
                                    Annuler
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="flex-1 py-2 rounded-lg font-semibold text-white transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                                    style={{ backgroundColor: '#1E7FD8' }}
                                    onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#1769B8'; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#1E7FD8'; }}
                                >
                                    {submitting ? <RefreshCw size={16} className="animate-spin" /> : <Save size={16} />}
                                    {editingClient ? 'Mettre à jour' : 'Créer'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {deleteConfirm && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/50" onClick={() => setDeleteConfirm(null)}></div>
                    <div className="relative bg-white rounded-lg border w-full max-w-sm p-6 text-center" style={{ borderColor: '#4DB3E6' }}>
                        <div className="w-16 h-16 rounded-lg flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: '#FEE2E2' }}>
                            <Trash2 size={28} className="text-red-500" />
                        </div>
                        <h3 className="text-lg font-bold mb-2" style={{ color: '#1F2A44' }}>Êtes-vous sûr ?</h3>
                        <p className="text-sm mb-6" style={{ color: '#6B7A90' }}>
                            Cela supprimera définitivement le profil de fidélité de ce client. Cette action est irréversible.
                        </p>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setDeleteConfirm(null)}
                                className="flex-1 py-2 rounded-lg border font-medium transition-all"
                                style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#EAF3FD'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                            >
                                Annuler
                            </button>
                            <button
                                onClick={() => handleDelete(deleteConfirm)}
                                className="flex-1 py-2 rounded-lg font-semibold text-white bg-red-600 hover:bg-red-700 transition-all"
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
