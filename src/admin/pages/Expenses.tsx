import { useState, useEffect, useMemo, useCallback } from 'react';
import {
    DollarSign,
    Users,
    Trash2,
    Zap,
    Wrench,
    Activity,
    Plus,
    Search,
    Edit2,
    Trash,
    X,
    PieChart as PieChartIcon,
    TrendingDown,
    Info,
    Package,
    Building2,
    Calendar,
    RefreshCw,
    AlertCircle,
    ChevronDown
} from 'lucide-react';
import {
    PieChart, Pie, Cell, ResponsiveContainer, Tooltip as ReTooltip, Legend,
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
    BarChart, Bar
} from 'recharts';
import { FaMoneyBillWave } from 'react-icons/fa';
import {
    getExpenses,
    createExpense,
    updateExpense,
    deleteExpense,
    getExpenseAnalytics,
    type Expense,
    type ExpenseAnalytics,
    type ExpenseCategory
} from '../../shared/api/expenses';
import { getIngredients, type Ingredient } from '../../shared/api/ingredients';
import { getAllStaff, type StaffMember } from '../../shared/api/staff';

const CATEGORIES: { value: ExpenseCategory; label: string; icon: any; color: string }[] = [
    { value: 'staff', label: 'Personnel', icon: Users, color: '#4F46E5' },
    { value: 'waste', label: 'Gaspillage/Perte', icon: Trash2, color: '#EF4444' },
    { value: 'utilities', label: 'Charges', icon: Zap, color: '#F59E0B' },
    { value: 'repairs', label: 'Réparations', icon: Wrench, color: '#8B5CF6' },
    { value: 'operational', label: 'Coûts journaliers', icon: Activity, color: '#10B981' },
    { value: 'other', label: 'Autre', icon: Info, color: '#6B7280' },
];

export default function ExpensesDashboard() {
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [analytics, setAnalytics] = useState<ExpenseAnalytics | null>(null);
    const [loading, setLoading] = useState(true);
    const [dateRange, setDateRange] = useState('Ce mois-ci');
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string>('Toutes les catégories');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
    const [ingredients, setIngredients] = useState<Ingredient[]>([]);
    const [staff, setStaff] = useState<StaffMember[]>([]);

    // Form State
    const [formData, setFormData] = useState<Omit<Expense, 'id' | 'created_at' | 'updated_at'>>({
        category: 'operational',
        title: '',
        amount: 0,
        ingredient: undefined,
        quantity: undefined,
        staff_member: undefined,
        notes: '',
        date: new Date().toISOString().split('T')[0],
    });

    // Map date range to days
    const getDaysFromRange = (range: string): number => {
        switch (range) {
            case "Aujourd'hui": return 1;
            case 'Hier': return 1;
            case '7 derniers jours': return 7;
            case 'Ce mois-ci': return 30;
            case 'Mois dernier': return 30;
            case 'Cette année': return 365;
            default: return 30;
        }
    };

    const fetchData = useCallback(async (isRefresh = false) => {
        try {
            if (!isRefresh) setLoading(true);
            console.log('--- Expenses Dashboard Loading START ---');

            const days = getDaysFromRange(dateRange);
            const results = await Promise.allSettled([
                getExpenses(),
                getExpenseAnalytics(days),
                getIngredients(),
                getAllStaff()
            ]);

            const expensesRes = results[0];
            const analyticsRes = results[1];
            const ingredientsRes = results[2];

            if (expensesRes.status === 'fulfilled') {
                setExpenses(Array.isArray(expensesRes.value) ? expensesRes.value : []);
            } else {
                console.error('Failed to load expenses:', expensesRes.reason);
            }

            if (analyticsRes.status === 'fulfilled') {
                setAnalytics(analyticsRes.value);
            } else {
                console.error('Failed to load analytics:', analyticsRes.reason);
            }

            if (ingredientsRes.status === 'fulfilled') {
                setIngredients(Array.isArray(ingredientsRes.value) ? ingredientsRes.value : []);
            } else {
                console.error('Failed to load ingredients:', ingredientsRes.reason);
            }

            const staffRes = results[3];
            if (staffRes.status === 'fulfilled') {
                setStaff(Array.isArray(staffRes.value) ? staffRes.value : []);
            } else {
                console.error('Failed to load staff:', staffRes.reason);
            }

            console.log('--- Expenses Dashboard Loading END ---');
        } catch (error) {
            console.error('CRITICAL: Unexpected error in fetchData:', error);
        } finally {
            setLoading(false);
        }
    }, [dateRange]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleOpenModal = (expense?: Expense) => {
        if (expense) {
            setEditingExpense(expense);
            setFormData({
                category: expense.category,
                title: expense.title,
                amount: expense.amount,
                ingredient: expense.ingredient,
                quantity: expense.quantity,
                staff_member: expense.staff_member,
                notes: expense.notes,
                date: expense.date,
            });
        } else {
            setEditingExpense(null);
            setFormData({
                category: 'operational',
                title: '',
                amount: 0,
                ingredient: undefined,
                quantity: undefined,
                staff_member: undefined,
                notes: '',
                date: new Date().toISOString().split('T')[0],
            });
        }
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingExpense(null);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingExpense) {
                await updateExpense(editingExpense.id, formData);
            } else {
                await createExpense(formData);
            }
            handleCloseModal();
            fetchData();
        } catch (error: any) {
            console.error('Error saving expense:', error);
            alert(error.response?.data?.error || error.message || "Échec de l'enregistrement de la dépense");
        }
    };

    const handleDelete = async (id: number) => {
        if (window.confirm('Voulez-vous vraiment supprimer cette dépense ?')) {
            try {
                await deleteExpense(id);
                fetchData();
            } catch (error) {
                console.error('Error deleting expense:', error);
            }
        }
    };

    const filteredExpenses = useMemo(() => {
        return expenses.filter(exp => {
            const matchesSearch = exp.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                exp.notes.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesCategory = selectedCategory === 'Toutes les catégories' || exp.category === selectedCategory;
            return matchesSearch && matchesCategory;
        });
    }, [expenses, searchTerm, selectedCategory]);

    if (loading && !analytics && expenses.length === 0) {
        return (
            <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
                <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                        <RefreshCw size={32} className="animate-spin mx-auto mb-4" style={{ color: '#1E7FD8' }} />
                        <p style={{ color: '#6B7A90' }}>Chargement des données de dépenses...</p>
                    </div>
                </div>
            </div>
        );
    }

    const COLORS = CATEGORIES.reduce((acc, cat) => ({ ...acc, [cat.value]: cat.color }), {} as any);

    return (
        <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">

            {/* Header */}
            <div className="mb-6 lg:mb-8">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-2" style={{ color: '#1E7FD8' }}>
                            <FaMoneyBillWave /> Analyse des dépenses
                        </h1>
                        <p className="text-sm sm:text-base" style={{ color: '#6B7A90' }}>Surveillez et gérez les dépenses du restaurant</p>
                    </div>
                    <div className="flex items-center gap-3 self-start sm:self-auto">
                        <button
                            onClick={() => fetchData(true)}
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
                            Actualiser
                        </button>
                        <button
                            onClick={() => handleOpenModal()}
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

            {/* Date Range Filter Bar */}
            <div className="bg-white rounded-lg border p-4 mb-6 flex flex-wrap items-center gap-4" style={{ borderColor: '#4DB3E6' }}>
                <div className="flex items-center gap-2">
                    <Calendar size={16} style={{ color: '#1E7FD8' }} />
                    <span className="text-sm font-medium" style={{ color: '#1F2A44' }}>Période :</span>
                </div>
                <div className="relative">
                    <select
                        className="pl-4 pr-10 py-2 rounded-lg border focus:outline-none cursor-pointer appearance-none text-sm font-medium"
                        style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                        value={dateRange}
                        onChange={(e) => setDateRange(e.target.value)}
                    >
                        <option>Aujourd'hui</option>
                        <option>Hier</option>
                        <option>7 derniers jours</option>
                        <option>Ce mois-ci</option>
                        <option>Mois dernier</option>
                        <option>Cette année</option>
                    </select>
                    <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#6B7A90' }} />
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <SummaryCard title="Dépenses totales" value={analytics?.summary.total || 0} icon={DollarSign} trend="Loss" />
                <SummaryCard title="Coûts du personnel" value={analytics?.summary.staff || 0} icon={Users} />
                <SummaryCard title="Gaspillage d'ingrédients" value={analytics?.summary.waste || 0} icon={Trash2} />
                <SummaryCard title="Charges" value={analytics?.summary.utilities || 0} icon={Zap} />
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
                {/* Pie Chart */}
                <div className="bg-white rounded-lg border p-6" style={{ borderColor: '#4DB3E6' }}>
                    <h2 className="text-base font-bold mb-4 flex items-center gap-2" style={{ color: '#1F2A44' }}>
                        <PieChartIcon size={18} style={{ color: '#1E7FD8' }} />
                        Dépenses par catégorie
                    </h2>
                    <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={analytics?.categories || []}
                                    dataKey="amount"
                                    nameKey="category"
                                    cx="50%"
                                    cy="50%"
                                    outerRadius={100}
                                    innerRadius={60}
                                    paddingAngle={5}
                                >
                                    {analytics?.categories.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[entry.category] || '#6B7280'} />
                                    ))}
                                </Pie>
                                <ReTooltip
                                    formatter={(value: number) => `${value.toFixed(2)} DA`}
                                    contentStyle={{ borderRadius: '8px', border: '1px solid #4DB3E6', boxShadow: 'none' }}
                                />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Area Chart */}
                <div className="bg-white rounded-lg border p-6" style={{ borderColor: '#4DB3E6' }}>
                    <h2 className="text-base font-bold mb-4 flex items-center gap-2" style={{ color: '#1F2A44' }}>
                        <TrendingDown size={18} style={{ color: '#EF4444' }} />
                        Tendances des dépenses
                    </h2>
                    <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={analytics?.timeseries || []}>
                                <defs>
                                    <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#EF4444" stopOpacity={0.1} />
                                        <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6B7280' }} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6B7280' }} />
                                <Tooltip
                                    formatter={(value: number) => `${value.toFixed(2)} DA`}
                                    contentStyle={{ borderRadius: '8px', border: '1px solid #4DB3E6', boxShadow: 'none' }}
                                />
                                <Area type="monotone" dataKey="amount" stroke="#EF4444" strokeWidth={3} fillOpacity={1} fill="url(#colorAmount)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Supplier & Ingredient Insights */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
                {/* Top Purchased Ingredients */}
                <div className="bg-white rounded-lg border p-6" style={{ borderColor: '#4DB3E6' }}>
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-base font-bold flex items-center gap-2" style={{ color: '#1F2A44' }}>
                            <Package size={18} style={{ color: '#3B82F6' }} />
                            Ingrédients les plus achetés
                        </h2>
                        <span
                            className="px-2 py-0.5 rounded-full text-xs font-semibold"
                            style={{ backgroundColor: '#EFF6FF', color: '#3B82F6', border: '1px solid #BFDBFE' }}
                        >
                            Info
                        </span>
                    </div>
                    <div className="h-[280px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart layout="vertical" data={analytics?.top_ingredients || []}>
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F3F4F6" />
                                <XAxis type="number" hide />
                                <YAxis dataKey="name" type="category" width={100} axisLine={false} tickLine={false} />
                                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #4DB3E6', boxShadow: 'none' }} />
                                <Bar dataKey="quantity" fill="#3B82F6" radius={[0, 4, 4, 0]} barSize={20} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                    <p className="text-xs mt-3 italic" style={{ color: '#6B7A90' }}>* Ces données reflètent les achats d'inventaire et ne sont pas incluses dans le total des dépenses.</p>
                </div>

                {/* Top Suppliers */}
                <div className="bg-white rounded-lg border p-6" style={{ borderColor: '#4DB3E6' }}>
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-base font-bold flex items-center gap-2" style={{ color: '#1F2A44' }}>
                            <Building2 size={18} style={{ color: '#10B981' }} />
                            Fournisseurs principaux (fréquence)
                        </h2>
                        <span
                            className="px-2 py-0.5 rounded-full text-xs font-semibold"
                            style={{ backgroundColor: '#ECFDF5', color: '#10B981', border: '1px solid #A7F3D0' }}
                        >
                            Info
                        </span>
                    </div>
                    <div className="h-[280px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart layout="vertical" data={analytics?.top_suppliers || []}>
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F3F4F6" />
                                <XAxis type="number" hide />
                                <YAxis dataKey="name" type="category" width={100} axisLine={false} tickLine={false} />
                                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #4DB3E6', boxShadow: 'none' }} />
                                <Bar dataKey="transactions" fill="#10B981" radius={[0, 4, 4, 0]} barSize={20} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Expenses Table */}
            <div className="bg-white rounded-lg border overflow-hidden" style={{ borderColor: '#4DB3E6' }}>
                {/* Table header with search & filter */}
                <div className="p-4 flex flex-wrap items-center gap-4 border-b" style={{ borderColor: '#EAF3FD' }}>
                    <h2 className="text-base font-bold" style={{ color: '#1F2A44' }}>Historique des dépenses</h2>
                    <div className="flex-1" />
                    <div className="relative flex-1 min-w-[200px]">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#6B7A90' }} />
                        <input
                            type="text"
                            placeholder="Rechercher une dépense..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 rounded-lg border focus:outline-none transition-all text-sm"
                            style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                        />
                    </div>
                    <div className="relative">
                        <select
                            value={selectedCategory}
                            onChange={(e) => setSelectedCategory(e.target.value)}
                            className="pl-4 pr-10 py-2 rounded-lg border focus:outline-none cursor-pointer appearance-none text-sm"
                            style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                        >
                            <option value="Toutes les catégories">Toutes les catégories</option>
                            {CATEGORIES.map(cat => <option key={cat.value} value={cat.value}>{cat.label}</option>)}
                        </select>
                        <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#6B7A90' }} />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead style={{ background: 'linear-gradient(135deg, #EAF3FD, #FFFFFF)' }}>
                            <tr>
                                <th className="px-4 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Date</th>
                                <th className="px-4 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Dépense</th>
                                <th className="px-4 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Catégorie</th>
                                <th className="px-4 sm:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Montant</th>
                                <th className="px-4 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm font-semibold" style={{ color: '#1E7FD8' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredExpenses.map((expense) => {
                                const category = CATEGORIES.find(c => c.value === expense.category);
                                const Icon = category?.icon || Info;
                                return (
                                    <tr
                                        key={expense.id}
                                        className="border-t hover:bg-gray-50 transition-colors"
                                        style={{ borderColor: '#EAF3FD' }}
                                    >
                                        <td className="px-4 sm:px-6 py-3 sm:py-4">
                                            <span className="text-sm font-medium" style={{ color: '#1F2A44' }}>
                                                {new Date(expense.date).toLocaleDateString()}
                                            </span>
                                        </td>
                                        <td className="px-4 sm:px-6 py-3 sm:py-4">
                                            <div>
                                                <p className="font-semibold text-sm" style={{ color: '#1F2A44' }}>{expense.title}</p>
                                                {expense.category === 'waste' && expense.ingredient && (
                                                    <p className="text-xs" style={{ color: '#1E7FD8' }}>
                                                        Gaspillé : {expense.quantity} {ingredients.find(i => i.id === expense.ingredient)?.unit || 'unités'} de {ingredients.find(i => i.id === expense.ingredient)?.name}
                                                    </p>
                                                )}
                                                {expense.category === 'staff' && expense.staff_member && (
                                                    <p className="text-xs" style={{ color: '#3B82F6' }}>
                                                        Personnel : {staff.find(s => s.id === expense.staff_member)?.name} ({staff.find(s => s.id === expense.staff_member)?.role})
                                                    </p>
                                                )}
                                                {expense.notes && (
                                                    <p className="text-xs line-clamp-1" style={{ color: '#6B7A90' }}>{expense.notes}</p>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-4 sm:px-6 py-3 sm:py-4">
                                            <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold border ${getCategoryStyles(expense.category)}`}>
                                                <Icon size={12} />
                                                {category?.label}
                                            </span>
                                        </td>
                                        <td className="px-4 sm:px-6 py-3 sm:py-4">
                                            <span className="font-bold text-sm text-red-600">{Number(expense.amount).toFixed(2)} DA</span>
                                        </td>
                                        <td className="px-4 sm:px-6 py-3 sm:py-4 text-right">
                                            <div className="flex items-center justify-end gap-1">
                                                <button
                                                    onClick={() => handleOpenModal(expense)}
                                                    className="p-2 rounded-lg transition-all"
                                                    style={{ color: '#6B7A90' }}
                                                    onMouseEnter={(e) => { e.currentTarget.style.color = '#1E7FD8'; e.currentTarget.style.backgroundColor = '#EAF3FD'; }}
                                                    onMouseLeave={(e) => { e.currentTarget.style.color = '#6B7A90'; e.currentTarget.style.backgroundColor = 'transparent'; }}
                                                >
                                                    <Edit2 size={16} />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(expense.id)}
                                                    className="p-2 rounded-lg transition-all text-gray-400 hover:text-red-500 hover:bg-red-50"
                                                >
                                                    <Trash size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    {filteredExpenses.length === 0 && (
                        <div className="py-12 text-center">
                            <Package size={48} className="mx-auto mb-4" style={{ color: '#6B7A90' }} />
                            <p className="text-lg font-medium mb-2" style={{ color: '#1F2A44' }}>Aucune dépense trouvée</p>
                            <p style={{ color: '#6B7A90' }}>Aucune dépense ne correspond à vos critères de recherche</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/50" onClick={handleCloseModal}></div>
                    <div className="relative bg-white rounded-lg border w-full max-w-md max-h-[90vh] overflow-y-auto" style={{ borderColor: '#4DB3E6' }}>
                        {/* Modal Header */}
                        <div className="p-4 flex items-center justify-between border-b" style={{ borderColor: '#EAF3FD' }}>
                            <h3 className="text-lg font-bold" style={{ color: '#1F2A44' }}>
                                {editingExpense ? 'Modifier la dépense' : 'Ajouter une nouvelle dépense'}
                            </h3>
                            <button
                                onClick={handleCloseModal}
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
                                <label className="block text-sm font-medium mb-1" style={{ color: '#1F2A44' }}>Titre</label>
                                <input
                                    required
                                    type="text"
                                    value={formData.title}
                                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                                    className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all"
                                    style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                                    placeholder="ex. Salaires du personnel - Déc"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1" style={{ color: '#1F2A44' }}>Montant (DA)</label>
                                    <input
                                        required
                                        type="number"
                                        step="0.01"
                                        value={formData.amount}
                                        onChange={e => setFormData({ ...formData, amount: Number(e.target.value) })}
                                        className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all text-red-600 font-bold"
                                        style={{ borderColor: '#4DB3E6' }}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1" style={{ color: '#1F2A44' }}>Date</label>
                                    <input
                                        required
                                        type="date"
                                        value={formData.date}
                                        onChange={e => setFormData({ ...formData, date: e.target.value })}
                                        className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all"
                                        style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1" style={{ color: '#1F2A44' }}>Catégorie</label>
                                <div className="relative">
                                    <select
                                        value={formData.category}
                                        onChange={e => setFormData({ ...formData, category: e.target.value as any })}
                                        className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all appearance-none cursor-pointer"
                                        style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                                    >
                                        {CATEGORIES.map(cat => <option key={cat.value} value={cat.value}>{cat.label}</option>)}
                                    </select>
                                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#6B7A90' }} />
                                </div>
                            </div>

                            {formData.category === 'waste' && (
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium mb-1" style={{ color: '#1F2A44' }}>Ingrédient</label>
                                        <select
                                            required
                                            value={formData.ingredient || ''}
                                            onChange={e => setFormData({ ...formData, ingredient: Number(e.target.value) })}
                                            className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all appearance-none cursor-pointer"
                                            style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                                        >
                                            <option value="">Sélectionner</option>
                                            {ingredients.map(ing => (
                                                <option key={ing.id} value={ing.id}>{ing.name} ({ing.unit})</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1" style={{ color: '#1F2A44' }}>Quantité gaspillée</label>
                                        <input
                                            required
                                            type="number"
                                            step="0.01"
                                            value={formData.quantity || ''}
                                            onChange={e => setFormData({ ...formData, quantity: Number(e.target.value) })}
                                            className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all"
                                            style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                                            placeholder="ex. 5.0"
                                        />
                                    </div>
                                </div>
                            )}

                            {formData.category === 'staff' && (
                                <div>
                                    <label className="block text-sm font-medium mb-1" style={{ color: '#1F2A44' }}>Membre du personnel</label>
                                    <select
                                        required
                                        value={formData.staff_member || ''}
                                        onChange={e => setFormData({ ...formData, staff_member: Number(e.target.value) })}
                                        className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all appearance-none cursor-pointer"
                                        style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                                    >
                                        <option value="">Sélectionner</option>
                                        {staff.map(member => (
                                            <option key={member.id} value={member.id}>
                                                {member.name} - {member.role}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-medium mb-1" style={{ color: '#1F2A44' }}>Notes</label>
                                <textarea
                                    value={formData.notes}
                                    onChange={e => setFormData({ ...formData, notes: e.target.value })}
                                    className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all h-20 resize-none"
                                    style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                                    placeholder="Détails optionnels..."
                                />
                            </div>

                            {/* Modal buttons */}
                            <div className="flex items-center gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={handleCloseModal}
                                    className="flex-1 py-2 rounded-lg border font-medium transition-all"
                                    style={{ borderColor: '#4DB3E6', color: '#1F2A44' }}
                                    onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#EAF3FD'; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                                >
                                    Annuler
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 py-2 rounded-lg font-semibold text-white transition-all"
                                    style={{ backgroundColor: '#1E7FD8' }}
                                    onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#1769B8'; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#1E7FD8'; }}
                                >
                                    {editingExpense ? 'Mettre à jour' : 'Enregistrer'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

interface SummaryCardProps {
    title: string;
    value: number;
    icon: any;
    trend?: string;
}

function SummaryCard({ title, value, icon: Icon, trend }: SummaryCardProps) {
    return (
        <div className="bg-white rounded-lg border p-4" style={{ borderColor: '#4DB3E6' }}>
            <div className="flex items-center gap-3 mb-2">
                <div className="p-2.5 rounded-lg" style={{ backgroundColor: '#EAF3FD' }}>
                    <Icon size={20} style={{ color: '#1E7FD8' }} />
                </div>
                <div>
                    <p className="text-xs font-medium" style={{ color: '#6B7A90' }}>{title}</p>
                    <p className="text-xl font-bold" style={{ color: '#1F2A44' }}>{value.toLocaleString()} DA</p>
                </div>
            </div>
            {trend && (
                <div className="flex items-center gap-1.5 mt-1">
                    <span className="px-2 py-0.5 rounded text-xs font-semibold bg-red-50 text-red-600">DÉBIT</span>
                    <span className="text-xs" style={{ color: '#6B7A90' }}>Total dépensé</span>
                </div>
            )}
        </div>
    );
}

function getCategoryStyles(category: string) {
    switch (category) {
        case 'staff': return 'bg-blue-50 text-blue-600 border-blue-100';
        case 'waste': return 'bg-red-50 text-red-600 border-red-100';
        case 'utilities': return 'bg-amber-50 text-amber-600 border-amber-100';
        case 'repairs': return 'bg-purple-50 text-purple-600 border-purple-100';
        case 'operational': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
        default: return 'bg-gray-50 text-gray-600 border-gray-100';
    }
}
