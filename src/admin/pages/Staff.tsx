import React, { useState, useEffect } from 'react';
import { Search, RefreshCw, ChevronDown, ChevronLeft, ChevronRight, Edit, Trash2, Phone, Calendar, Clock, User, UserPlus, Loader2, X, Package, AlertCircle } from 'lucide-react';
import { getAllStaff, createStaff, updateStaff, deleteStaff } from '../../shared/api/staff';
import type { StaffMember, CreateStaffData } from '../../shared/api/staff';
import { API } from '../../shared/api/API';
import { FaUsers } from 'react-icons/fa';

interface StaffMemberDisplay {
  id: number;
  name: string;
  role: string;
  phone: string;
  hireDate: string;
  status: 'Active' | 'On Leave' | 'Terminated';
  department: string;
  workHours: string;
  avatar: string;
  hasAccount: boolean;
  username?: string;
}

// Map basic roles to departments
const roleToDepartment: Record<string, string> = {
  'admin': 'Direction',
  'cashier': 'Service',
  'waiter': 'Service',
  'cook': 'Cuisine'
};

export default function StaffManagement() {
  const [activeTab, setActiveTab] = useState<string>('Tous');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('name');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [showEditModal, setShowEditModal] = useState<boolean>(false);
  const [editingStaff, setEditingStaff] = useState<StaffMemberDisplay | null>(null);
  const [staff, setStaff] = useState<StaffMemberDisplay[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [formData, setFormData] = useState<CreateStaffData & { confirmPassword?: string }>({
    name: '',
    role: 'cook',
    has_account: false,
    username: '',
    password: '',
    phone: '',
    address: '',
    image: '',
    confirmPassword: ''
  });
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [passwordStrength, setPasswordStrength] = useState<number>(0);

  // Convert backend staff member to display format
  const convertToDisplay = (member: StaffMember): StaffMemberDisplay => {
    let imageUrl = 'https://placehold.co/100x100';
    if (member.image) {
      if (member.image.startsWith('http://') || member.image.startsWith('https://')) {
        imageUrl = member.image;
      } else if (member.image.startsWith('/')) {
        imageUrl = `${API}${member.image}`;
      } else {
        imageUrl = `${API}/media/${member.image}`;
      }
    }

    return {
      id: member.id,
      name: member.name,
      role: member.role,
      phone: member.phone || 'N/A',
      hireDate: member.is_active ? new Date().toISOString().split('T')[0] : 'N/A',
      status: member.is_active ? 'Active' : 'Terminated',
      department: roleToDepartment[member.role.toLowerCase()] || 'Other',
      workHours: 'Shift Basis',
      avatar: imageUrl,
      hasAccount: !!member.user,
      username: member.username
    };
  };

  // Fetch staff from API
  const fetchStaff = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getAllStaff();
      const displayData = data.map(convertToDisplay);
      setStaff(displayData);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Échec de la récupération des employés');
      console.error('Erreur récupération employés:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  const tabs = ['Tous', 'Cuisine', 'Service', 'Bar', 'Direction'];

  const filteredStaff = staff.filter((member: StaffMemberDisplay) => {
    const matchesTab = activeTab === 'Tous' || member.department === activeTab;
    const matchesSearch = member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.role.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });

  // Sort staff
  const sortedStaff = [...filteredStaff].sort((a, b) => {
    switch (sortBy) {
      case 'name':
        return a.name.localeCompare(b.name);
      case 'role':
        return a.role.localeCompare(b.role);
      case 'hireDate':
        return new Date(b.hireDate).getTime() - new Date(a.hireDate).getTime();
      case 'department':
        return a.department.localeCompare(b.department);
      default:
        return 0;
    }
  });

  const totalPages = Math.ceil(sortedStaff.length / 6);
  const startIndex = (currentPage - 1) * 6;
  const paginatedStaff = sortedStaff.slice(startIndex, startIndex + 6);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Active': return { bg: '#D1FAE5', text: '#10B981', border: '#6EE7B7' };
      case 'On Leave': return { bg: '#FEF3C7', text: '#F59E0B', border: '#FCD34D' };
      case 'Terminated': return { bg: '#FEE2E2', text: '#EF4444', border: '#FCA5A5' };
      default: return { bg: '#F3F4F6', text: '#6B7280', border: '#D1D5DB' };
    }
  };

  const getDepartmentCount = (department: string) => {
    if (department === 'Tous') return staff.length;
    return staff.filter(member => member.department === department).length;
  };

  // Validate form fields
  const validateField = (name: string, value: any) => {
    const errors: Record<string, string> = { ...validationErrors };

    switch (name) {
      case 'name':
        if (!value || value.trim() === '') {
          errors.name = 'Le nom complet est obligatoire';
        } else {
          delete errors.name;
        }
        break;
      case 'username':
        if (formData.has_account) {
          if (!value || value.trim() === '') {
            errors.username = "Le nom d'utilisateur est obligatoire";
          } else if (value.length < 3) {
            errors.username = "Le nom d'utilisateur doit comporter au moins 3 caractères";
          } else {
            delete errors.username;
          }
        } else {
          delete errors.username;
        }
        break;
      case 'password':
        if (formData.has_account && (!editingStaff || value)) {
          if (!value || value.trim() === '') {
            errors.password = 'Le mot de passe est obligatoire';
          } else if (value.length < 6) {
            errors.password = 'Le mot de passe doit comporter au moins 6 caractères';
          } else {
            delete errors.password;
          }
          // Calculate password strength
          let strength = 0;
          if (value.length >= 6) strength++;
          if (value.length >= 8) strength++;
          if (/[a-z]/.test(value) && /[A-Z]/.test(value)) strength++;
          if (/\d/.test(value)) strength++;
          if (/[^a-zA-Z0-9]/.test(value)) strength++;
          setPasswordStrength(strength);
        } else {
          delete errors.password;
        }
        break;
      case 'confirmPassword':
        if (formData.has_account && formData.password !== value) {
          errors.confirmPassword = 'Les mots de passe ne correspondent pas';
        } else {
          delete errors.confirmPassword;
        }
        break;
      case 'phone':
        if (value && !/^[\d\s\-\+\(\)]+$/.test(value)) {
          errors.phone = 'Veuillez entrer un numéro de téléphone valide';
        } else {
          delete errors.phone;
        }
        break;
    }

    setValidationErrors(errors);
  };

  const handleAddStaff = async () => {
    // Validate all fields
    validateField('name', formData.name);
    if (formData.has_account) {
      validateField('username', formData.username);
      validateField('password', formData.password);
      validateField('confirmPassword', formData.confirmPassword);
    }
    if (formData.phone) validateField('phone', formData.phone);

    // Check if there are any errors
    if (Object.keys(validationErrors).length > 0 || !formData.name) {
      setError('Veuillez corriger les erreurs dans le formulaire');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const { confirmPassword, ...staffData } = formData;
      await createStaff(staffData);
      setShowAddModal(false);
      resetForm();
      setImagePreview(null);
      setValidationErrors({});
      setPasswordStrength(0);
      fetchStaff();
    } catch (err: any) {
      const errorMessage = err.response?.data?.error ||
        err.response?.data?.username?.[0] ||
        "Échec de la création de l'employé";
      setError(errorMessage);
      console.error('Erreur création personnel:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleEditStaff = async () => {
  if (!editingStaff) return;

  // Validate password fields if password is being changed
  if (formData.password) {
    validateField('password', formData.password);
    validateField('confirmPassword', formData.confirmPassword);

    if (formData.password !== formData.confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return;
    }

    if (Object.keys(validationErrors).length > 0) {
      setError('Veuillez corriger les erreurs dans le formulaire');
      return;
    }
  }

  // Validate phone if provided
  if (formData.phone) {
    validateField('phone', formData.phone);
    if (validationErrors.phone) {
      setError('Veuillez corriger les erreurs dans le formulaire');
      return;
    }
  }

  try {
    setLoading(true);
    setError('');
    
    console.log('🚀 بدء تحديث Staff...');
    
    const updateData: any = {
      name: formData.name,
      role: formData.role,
      phone: formData.phone,
      address: formData.address
    };

    // 🔥 إرسال الصورة كـ URL string
    if (formData.image) updateData.image = formData.image;
    
    if (formData.password && formData.password === formData.confirmPassword) {
      updateData.password = formData.password;
    }

    console.log('📦 بيانات التحديث:', updateData);

    await updateStaff(editingStaff.id, updateData);
    
    console.log('✅ تم تحديث Staff بنجاح!');
    
    setShowEditModal(false);
    setEditingStaff(null);
    resetForm();
    setImagePreview(null);
    setValidationErrors({});
    setPasswordStrength(0);
    fetchStaff();
  } catch (err: any) {
    setError(err.response?.data?.error || "Échec de la mise à jour de l'employé");
    console.error('❌ Erreur mise à jour personnel:', err);
  } finally {
    setLoading(false);
  }
};

  const handleDeleteStaff = async (id: number) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cet employé ?')) {
      return;
    }

    try {
      setLoading(true);
      setError('');
      await deleteStaff(id);
      fetchStaff();
    } catch (err: any) {
      setError(err.response?.data?.error || "Échec de la suppression de l'employé");
      console.error('Erreur suppression personnel:', err);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      role: '',
      has_account: false,
      username: '',
      password: '',
      phone: '',
      address: '',
      image: '',
      confirmPassword: ''
    });
    setError('');
    setImagePreview(null);
    setValidationErrors({});
    setPasswordStrength(0);
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (!file) return;

  try {
    setError('');
    console.log('📤 بدء رفع صورة Staff:', file.name);
    
    // عرض معاينة محلية فوراً
    const localPreview = URL.createObjectURL(file);
    setImagePreview(localPreview);

    // رفع الصورة إلى Firebase عبر Django Backend
    const formData = new FormData();
    formData.append('image', file);
    formData.append('timestamp', Date.now().toString());

    console.log('🚀 جاري الرفع إلى الخادم...');
    const uploadResponse = await fetch(`${API}/staff/upload-image/`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
    });

    if (!uploadResponse.ok) {
      const errorData = await uploadResponse.json();
      throw new Error(errorData.error || 'فشل رفع الصورة');
    }

    const uploadData = await uploadResponse.json();
    const imageUrl = uploadData.imageUrl;
    console.log('✅ تم رفع صورة Staff بنجاح:', imageUrl);

    // 🔥 المهم: احفظ رابط URL وليس الملف
    setFormData(prev => ({ ...prev, image: imageUrl }));
    setImagePreview(imageUrl);
    
  } catch (err: any) {
    console.error("❌ خطأ:", err);
    setError("خطأ في رفع الصورة: " + err.message);
    setImagePreview(null);
  }
};

  const getPasswordStrengthColor = () => {
    if (passwordStrength <= 2) return '#EF4444'; // red
    if (passwordStrength <= 3) return '#F59E0B'; // orange
    return '#10B981'; // green
  };

  const getPasswordStrengthText = () => {
    if (passwordStrength <= 2) return 'Faible';
    if (passwordStrength <= 3) return 'Moyenne';
    return 'Forte';
  };

  const openEditModal = (member: StaffMemberDisplay) => {
    setEditingStaff(member);
    setFormData({
      name: member.name,
      role: member.role,
      has_account: member.hasAccount,
      username: member.username || '',
      password: '',
      phone: member.phone !== 'N/A' ? member.phone : '',
      address: '',
      image: '',
      confirmPassword: ''
    });
    setImagePreview(member.avatar);
    setValidationErrors({});
    setPasswordStrength(0);
    setShowEditModal(true);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">

      {/* Header */}
      <div className="mb-6 lg:mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-2" style={{ color: '#FF8C00' }}>
              <FaUsers /> Gestion du personnel
            </h1>
            <p className="text-sm sm:text-base" style={{ color: '#999999' }}>Gérez votre équipe et les comptes utilisateurs</p>
          </div>
          <div className="flex items-center gap-3 self-start sm:self-auto">
            <button
              onClick={fetchStaff}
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
              Actualiser
            </button>
            <button
              onClick={() => { resetForm(); setShowAddModal(true); }}
              className="px-4 py-2 rounded-lg font-semibold text-white transition-all flex items-center gap-2"
              style={{ backgroundColor: '#FF8C00' }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#E67E00'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FF8C00'; }}
            >
              <UserPlus size={18} />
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
            onClick={() => setError('')}
            className="ml-auto p-1.5 rounded-lg text-red-400 hover:bg-red-100 transition-colors"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white rounded-lg border mb-6 p-2" style={{ borderColor: '#FFD700' }}>
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => { setActiveTab(tab); setCurrentPage(1); }}
              className="px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2"
              style={{
                backgroundColor: activeTab === tab ? '#FF8C00' : 'transparent',
                color: activeTab === tab ? '#FFFFFF' : '#333333',
              }}
            >
              {tab}
              <span
                className="text-xs px-2 py-0.5 rounded-full font-bold"
                style={{
                  backgroundColor: activeTab === tab ? 'rgba(255, 255, 255, 0.2)' : '#FFFAF0',
                  color: activeTab === tab ? '#FFFFFF' : '#FF8C00'
                }}
              >
                {getDepartmentCount(tab)}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-lg border p-4 mb-6 flex flex-wrap items-center gap-4" style={{ borderColor: '#FFD700' }}>
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search
            size={20}
            className="absolute left-3 top-1/2 transform -translate-y-1/2"
            style={{ color: '#999999' }}
          />
          <input
            type="text"
            placeholder="Rechercher par nom ou poste..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border focus:outline-none transition-all"
            style={{ borderColor: '#FFD700', color: '#333333' }}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Sort */}
        <div className="relative">
          <select
            className="pl-4 pr-10 py-2 rounded-lg border focus:outline-none cursor-pointer appearance-none"
            style={{ borderColor: '#FFD700', color: '#333333' }}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="name">Trier par : Nom</option>
            <option value="role">Trier par : Poste</option>
            <option value="hireDate">Trier par : Date</option>
            <option value="department">Trier par : Département</option>
          </select>
          <ChevronDown
            size={18}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none"
            style={{ color: '#999999' }}
          />
        </div>
      </div>

      {/* Loading State */}
      {loading && staff.length === 0 ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <RefreshCw size={32} className="animate-spin mx-auto mb-4" style={{ color: '#FF8C00' }} />
            <p style={{ color: '#999999' }}>Chargement du personnel...</p>
          </div>
        </div>
      ) : (
        <>
          {/* Staff Cards */}
          {paginatedStaff.length === 0 && !loading ? (
            <div className="bg-white rounded-lg border p-12 text-center" style={{ borderColor: '#FFD700' }}>
              <Package size={48} className="mx-auto mb-4" style={{ color: '#999999' }} />
              <p className="text-lg font-medium mb-2" style={{ color: '#333333' }}>Aucun employé trouvé</p>
              <p style={{ color: '#999999' }}>
                {searchQuery ? 'Essayez de modifier vos critères de recherche' : 'Aucun employé dans ce département'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
              {paginatedStaff.map((member) => {
                const statusColor = getStatusColor(member.status);
                return (
                  <div
                    key={member.id}
                    className="bg-white rounded-lg border hover:shadow-lg transition-all"
                    style={{ borderColor: '#FFD700' }}
                  >
                    <div className="p-4 flex">
                      <div className="mr-4">
                        <img
                          src={member.avatar}
                          alt={member.name}
                          className="w-16 h-16 rounded-lg object-cover"
                          style={{ border: '2px solid #FFFAF0' }}
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.src = 'https://placehold.co/100x100';
                          }}
                        />
                      </div>
                      <div className="flex-grow">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-bold text-base" style={{ color: '#333333' }}>{member.name}</h3>
                            <p className="text-sm" style={{ color: '#FF8C00' }}>{member.role}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <span
                              className="text-xs px-2 py-0.5 rounded-full font-semibold"
                              style={{
                                backgroundColor: statusColor.bg,
                                color: statusColor.text,
                                border: `1px solid ${statusColor.border}`
                              }}
                            >
                              {member.status}
                            </span>
                            {member.hasAccount && (
                              <span
                                className="text-xs px-2 py-0.5 rounded-full font-semibold"
                                style={{ backgroundColor: '#EFF6FF', color: '#3B82F6', border: '1px solid #BFDBFE' }}
                              >
                                🔐 Compte actif
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {member.hasAccount && member.username && (
                            <div className="flex items-center text-xs gap-1" style={{ color: '#999999' }}>
                              <User size={12} />
                              <span className="truncate">@{member.username}</span>
                            </div>
                          )}
                          <div className="flex items-center text-xs gap-1" style={{ color: '#999999' }}>
                            <Phone size={12} />
                            <span>{member.phone}</span>
                          </div>
                          <div className="flex items-center text-xs gap-1" style={{ color: '#999999' }}>
                            <Calendar size={12} />
                            <span>Dépt : {member.department}</span>
                          </div>
                          <div className="flex items-center text-xs gap-1" style={{ color: '#999999' }}>
                            <Clock size={12} />
                            <span>{member.workHours}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="border-t p-3 flex justify-end gap-2" style={{ borderColor: '#FFFAF0', backgroundColor: '#FAFAFA' }}>
                      <button
                        className="flex items-center text-sm px-3 py-1.5 rounded-lg transition-all"
                        style={{ color: '#FF8C00' }}
                        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FFFAF0'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                        onClick={() => openEditModal(member)}
                      >
                        <Edit size={14} className="mr-1" /> Modifier
                      </button>
                      <button
                        className="flex items-center text-sm px-3 py-1.5 rounded-lg transition-all text-red-500 hover:bg-red-50"
                        onClick={() => handleDeleteStaff(member.id)}
                      >
                        <Trash2 size={14} className="mr-1" /> Supprimer
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="bg-white rounded-lg border p-4 flex items-center justify-between flex-wrap gap-4" style={{ borderColor: '#FFD700' }}>
              <p className="text-sm" style={{ color: '#999999' }}>
                Affichage de {startIndex + 1} à {Math.min(startIndex + 6, sortedStaff.length)} sur {sortedStaff.length} employés
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg border transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ borderColor: '#FFD700', color: '#FF8C00' }}
                >
                  <ChevronLeft size={18} />
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className="w-10 h-10 rounded-lg font-medium transition-all"
                    style={{
                      backgroundColor: currentPage === page ? '#FF8C00' : 'transparent',
                      color: currentPage === page ? '#FFFFFF' : '#333333',
                      border: `1px solid ${currentPage === page ? '#FF8C00' : '#FFD700'}`
                    }}
                  >
                    {page}
                  </button>
                ))}

                <button
                  onClick={() => setCurrentPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-lg border transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ borderColor: '#FFD700', color: '#FF8C00' }}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Add Staff Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => { setShowAddModal(false); resetForm(); }}></div>
          <div className="relative bg-white rounded-lg border w-full max-w-2xl max-h-[90vh] overflow-y-auto" style={{ borderColor: '#FFD700' }}>
            {/* Modal Header */}
            <div className="sticky top-0 bg-white p-4 flex items-center justify-between border-b z-10" style={{ borderColor: '#FFFAF0' }}>
              <h3 className="text-lg font-bold" style={{ color: '#333333' }}>Ajouter un employé</h3>
              <button
                onClick={() => { setShowAddModal(false); resetForm(); }}
                className="p-1.5 rounded-lg transition-colors"
                style={{ color: '#999999' }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FFFAF0'; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-4">
              {error && (
                <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3 flex items-center gap-2">
                  <AlertCircle size={16} className="text-red-600 flex-shrink-0" />
                  <p className="text-red-600 text-sm">{error}</p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Left Column */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>
                      Nom complet <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all"
                      style={{ borderColor: validationErrors.name ? '#EF4444' : '#FFD700', color: '#333333' }}
                      placeholder="Saisir le nom complet"
                      value={formData.name}
                      onChange={(e) => {
                        setFormData({ ...formData, name: e.target.value });
                        validateField('name', e.target.value);
                      }}
                      onBlur={(e) => validateField('name', e.target.value)}
                    />
                    {validationErrors.name && (
                      <p className="text-red-500 text-xs mt-1">{validationErrors.name}</p>
                    )}
                  </div>

                  <div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.has_account}
                        onChange={(e) => setFormData({ ...formData, has_account: e.target.checked, role: 'cashier' })}
                        className="w-4 h-4 rounded"
                        style={{ accentColor: '#FF8C00' }}
                      />
                      <span className="text-sm font-medium" style={{ color: '#333333' }}>Créer un compte utilisateur</span>
                    </label>
                    <p className="text-xs mt-1 ml-6" style={{ color: '#999999' }}>Cochez si l'employé a besoin d'un accès au système</p>
                  </div>

                  {formData.has_account && (
                    <>
                      <div>
                        <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>
                          Nom d'utilisateur <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all"
                          style={{ borderColor: validationErrors.username ? '#EF4444' : '#FFD700', color: '#333333' }}
                          placeholder="Saisir le nom d'utilisateur"
                          value={formData.username}
                          onChange={(e) => {
                            setFormData({ ...formData, username: e.target.value });
                            validateField('username', e.target.value);
                          }}
                          onBlur={(e) => validateField('username', e.target.value)}
                        />
                        {validationErrors.username && (
                          <p className="text-red-500 text-xs mt-1">{validationErrors.username}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>
                          Mot de passe <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="password"
                          className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all"
                          style={{ borderColor: validationErrors.password ? '#EF4444' : '#FFD700', color: '#333333' }}
                          placeholder="Saisir le mot de passe"
                          value={formData.password}
                          onChange={(e) => {
                            setFormData({ ...formData, password: e.target.value });
                            validateField('password', e.target.value);
                          }}
                          onBlur={(e) => validateField('password', e.target.value)}
                        />
                        {formData.password && (
                          <div className="mt-2">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs" style={{ color: '#999999' }}>Robustesse :</span>
                              <span className="text-xs font-medium" style={{ color: getPasswordStrengthColor() }}>
                                {getPasswordStrengthText()}
                              </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-1.5">
                              <div
                                className="h-1.5 rounded-full transition-all"
                                style={{
                                  width: `${(passwordStrength / 5) * 100}%`,
                                  backgroundColor: getPasswordStrengthColor()
                                }}
                              />
                            </div>
                          </div>
                        )}
                        {validationErrors.password && (
                          <p className="text-red-500 text-xs mt-1">{validationErrors.password}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>
                          Confirmer le mot de passe <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="password"
                          className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all"
                          style={{ borderColor: validationErrors.confirmPassword ? '#EF4444' : '#FFD700', color: '#333333' }}
                          placeholder="Confirmer le mot de passe"
                          value={formData.confirmPassword}
                          onChange={(e) => {
                            setFormData({ ...formData, confirmPassword: e.target.value });
                            validateField('confirmPassword', e.target.value);
                          }}
                          onBlur={(e) => validateField('confirmPassword', e.target.value)}
                        />
                        {validationErrors.confirmPassword && (
                          <p className="text-red-500 text-xs mt-1">{validationErrors.confirmPassword}</p>
                        )}
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>
                      Rôle <span className="text-red-500">*</span>
                    </label>
                    {formData.has_account ? (
                      <div className="relative">
                        <select
                          className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all appearance-none cursor-pointer"
                          style={{ borderColor: '#FFD700', color: '#333333' }}
                          value={formData.role}
                          onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                        >
                          <option value="cashier">💰 Caissier</option>
                          <option value="admin">👑 Admin</option>
                        </select>
                        <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#999999' }} />
                      </div>
                    ) : (
                      <input
                        type="text"
                        className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all"
                        style={{ borderColor: '#FFD700', color: '#333333' }}
                        placeholder="ex. Serveur, Cuisinier"
                        value={formData.role}
                        onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      />
                    )}
                    <p className="text-xs mt-1" style={{ color: '#999999' }}>
                      {formData.has_account ? 'Admin ou Caissier uniquement' : 'Saisir un rôle personnalisé'}
                    </p>
                  </div>
                </div>

                {/* Right Column */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>Téléphone</label>
                    <input
                      type="tel"
                      className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all"
                      style={{ borderColor: validationErrors.phone ? '#EF4444' : '#FFD700', color: '#333333' }}
                      placeholder="+213 6 12 34 56 78"
                      value={formData.phone}
                      onChange={(e) => {
                        setFormData({ ...formData, phone: e.target.value });
                        validateField('phone', e.target.value);
                      }}
                      onBlur={(e) => validateField('phone', e.target.value)}
                    />
                    {validationErrors.phone && (
                      <p className="text-red-500 text-xs mt-1">{validationErrors.phone}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>Adresse</label>
                    <textarea
                      className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all resize-none h-20"
                      style={{ borderColor: '#FFD700', color: '#333333' }}
                      placeholder="Saisir l'adresse"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>Image de profil</label>
                    <div className="space-y-2">
                      {imagePreview ? (
                        <div className="relative">
                          <img
                            src={imagePreview}
                            alt="Preview"
                            className="w-full h-40 object-cover rounded-lg border"
                            style={{ borderColor: '#FFD700' }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setImagePreview(null);
                              setFormData({ ...formData, image: null });
                            }}
                            className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <label
                          className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed rounded-lg cursor-pointer transition-colors"
                          style={{ borderColor: '#FFD700', backgroundColor: '#FFFAF0' }}
                          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FFF5E0'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FFFAF0'; }}
                        >
                          <User size={28} style={{ color: '#999999' }} />
                          <p className="text-sm mt-1" style={{ color: '#999999' }}>
                            <span className="font-medium" style={{ color: '#FF8C00' }}>Cliquez pour téléverser</span>
                          </p>
                          <p className="text-xs" style={{ color: '#999999' }}>PNG, JPG (MAX. 5 Mo)</p>
                          <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                        </label>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal buttons */}
              <div className="flex items-center gap-3 pt-4 mt-4 border-t" style={{ borderColor: '#FFFAF0' }}>
                <button
                  className="flex-1 py-2 rounded-lg border font-medium transition-all"
                  style={{ borderColor: '#FFD700', color: '#333333' }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FFFAF0'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                  onClick={() => { setShowAddModal(false); resetForm(); }}
                  disabled={loading}
                >
                  Annuler
                </button>
                <button
                  className="flex-1 py-2 rounded-lg font-semibold text-white transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  style={{ backgroundColor: '#FF8C00' }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#E67E00'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FF8C00'; }}
                  onClick={handleAddStaff}
                  disabled={loading || Object.keys(validationErrors).length > 0}
                >
                  {loading ? (
                    <><RefreshCw size={16} className="animate-spin" /> Ajout...</>
                  ) : (
                    <><UserPlus size={16} /> Ajouter</>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Staff Modal */}
      {showEditModal && editingStaff && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => { setShowEditModal(false); setEditingStaff(null); resetForm(); setImagePreview(null); }}></div>
          <div className="relative bg-white rounded-lg border w-full max-w-2xl max-h-[90vh] overflow-y-auto" style={{ borderColor: '#FFD700' }}>
            {/* Modal Header */}
            <div className="sticky top-0 bg-white p-4 flex items-center justify-between border-b z-10" style={{ borderColor: '#FFFAF0' }}>
              <h3 className="text-lg font-bold" style={{ color: '#333333' }}>Modifier l'employé</h3>
              <button
                onClick={() => { setShowEditModal(false); setEditingStaff(null); resetForm(); setImagePreview(null); }}
                className="p-1.5 rounded-lg transition-colors"
                style={{ color: '#999999' }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FFFAF0'; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-4">
              {error && (
                <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3 flex items-center gap-2">
                  <AlertCircle size={16} className="text-red-600 flex-shrink-0" />
                  <p className="text-red-600 text-sm">{error}</p>
                </div>
              )}

              {/* Staff Info Display */}
              <div className="mb-4 p-3 rounded-lg border flex items-center gap-3" style={{ borderColor: '#FFD700', backgroundColor: '#FFFAF0' }}>
                <img
                  src={editingStaff.avatar}
                  alt={editingStaff.name}
                  className="w-12 h-12 rounded-lg object-cover"
                  style={{ border: '2px solid #FFD700' }}
                  onError={(e) => { const target = e.target as HTMLImageElement; target.src = 'https://placehold.co/100x100'; }}
                />
                <div>
                  <h4 className="font-bold text-sm" style={{ color: '#333333' }}>{editingStaff.name}</h4>
                  <p className="text-xs" style={{ color: '#FF8C00' }}>{editingStaff.role} — {editingStaff.department}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Left Column */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>Nom d'utilisateur</label>
                    <input
                      type="text"
                      className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all cursor-not-allowed"
                      style={{ borderColor: '#FFD700', color: '#999999', backgroundColor: '#FAFAFA' }}
                      value={formData.username}
                      disabled readOnly
                    />
                    <p className="text-xs mt-1" style={{ color: '#999999' }}>Non modifiable</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>
                      Rôle <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <select
                        className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all appearance-none cursor-pointer"
                        style={{ borderColor: '#FFD700', color: '#333333' }}
                        value={formData.role}
                        onChange={(e) => setFormData({ ...formData, role: e.target.value as 'admin' | 'cashier' })}
                      >
                        <option value="cashier">💰 Caissier</option>
                        <option value="admin">👑 Admin</option>
                      </select>
                      <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#999999' }} />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>Nouveau mot de passe</label>
                    <input
                      type="password"
                      className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all"
                      style={{ borderColor: validationErrors.password ? '#EF4444' : '#FFD700', color: '#333333' }}
                      placeholder="Laisser vide pour conserver"
                      value={formData.password}
                      onChange={(e) => {
                        setFormData({ ...formData, password: e.target.value });
                        if (e.target.value) { validateField('password', e.target.value); }
                        else { const errors = { ...validationErrors }; delete errors.password; setValidationErrors(errors); setPasswordStrength(0); }
                      }}
                      onBlur={(e) => { if (e.target.value) validateField('password', e.target.value); }}
                    />
                    {formData.password && (
                      <div className="mt-2">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs" style={{ color: '#999999' }}>Robustesse :</span>
                          <span className="text-xs font-medium" style={{ color: getPasswordStrengthColor() }}>{getPasswordStrengthText()}</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-1.5">
                          <div className="h-1.5 rounded-full transition-all" style={{ width: `${(passwordStrength / 5) * 100}%`, backgroundColor: getPasswordStrengthColor() }} />
                        </div>
                      </div>
                    )}
                    {validationErrors.password && <p className="text-red-500 text-xs mt-1">{validationErrors.password}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>Confirmer le nouveau mot de passe</label>
                    <input
                      type="password"
                      className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all"
                      style={{ borderColor: validationErrors.confirmPassword ? '#EF4444' : '#FFD700', color: '#333333' }}
                      placeholder="Confirmer le nouveau mot de passe"
                      value={formData.confirmPassword}
                      onChange={(e) => {
                        setFormData({ ...formData, confirmPassword: e.target.value });
                        if (e.target.value || formData.password) { validateField('confirmPassword', e.target.value); }
                        else { const errors = { ...validationErrors }; delete errors.confirmPassword; setValidationErrors(errors); }
                      }}
                      onBlur={(e) => { if (e.target.value || formData.password) validateField('confirmPassword', e.target.value); }}
                    />
                    {validationErrors.confirmPassword && <p className="text-red-500 text-xs mt-1">{validationErrors.confirmPassword}</p>}
                  </div>
                </div>

                {/* Right Column */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>Téléphone</label>
                    <input
                      type="tel"
                      className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all"
                      style={{ borderColor: validationErrors.phone ? '#EF4444' : '#FFD700', color: '#333333' }}
                      placeholder="+213 6 12 34 56 78"
                      value={formData.phone}
                      onChange={(e) => { setFormData({ ...formData, phone: e.target.value }); validateField('phone', e.target.value); }}
                      onBlur={(e) => validateField('phone', e.target.value)}
                    />
                    {validationErrors.phone && <p className="text-red-500 text-xs mt-1">{validationErrors.phone}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>Adresse</label>
                    <textarea
                      className="w-full px-4 py-2 rounded-lg border focus:outline-none transition-all resize-none h-20"
                      style={{ borderColor: '#FFD700', color: '#333333' }}
                      placeholder="Saisir l'adresse"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#333333' }}>Image de profil</label>
                    <div className="space-y-2">
                      {imagePreview ? (
                        <div className="relative">
                          <img
                            src={imagePreview}
                            alt="Preview"
                            className="w-full h-40 object-cover rounded-lg border"
                            style={{ borderColor: '#FFD700' }}
                          />
                          <button
                            type="button"
                            onClick={() => { setImagePreview(editingStaff.avatar); setFormData({ ...formData, image: null }); }}
                            className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                          >
                            <X size={14} />
                          </button>
                          <p className="text-xs text-center mt-1" style={{ color: '#999999' }}>
                            {formData.image ? 'Nouvelle image' : 'Image actuelle'}
                          </p>
                        </div>
                      ) : (
                        <label
                          className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed rounded-lg cursor-pointer transition-colors"
                          style={{ borderColor: '#FFD700', backgroundColor: '#FFFAF0' }}
                          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FFF5E0'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FFFAF0'; }}
                        >
                          <User size={28} style={{ color: '#999999' }} />
                          <p className="text-sm mt-1" style={{ color: '#999999' }}>
                            <span className="font-medium" style={{ color: '#FF8C00' }}>Cliquez pour téléverser</span>
                          </p>
                          <p className="text-xs" style={{ color: '#999999' }}>PNG, JPG (MAX. 5 Mo)</p>
                          <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                        </label>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal buttons */}
              <div className="flex items-center gap-3 pt-4 mt-4 border-t" style={{ borderColor: '#FFFAF0' }}>
                <button
                  className="flex-1 py-2 rounded-lg border font-medium transition-all"
                  style={{ borderColor: '#FFD700', color: '#333333' }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FFFAF0'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                  onClick={() => { setShowEditModal(false); setEditingStaff(null); resetForm(); setImagePreview(null); }}
                  disabled={loading}
                >
                  Annuler
                </button>
                <button
                  className="flex-1 py-2 rounded-lg font-semibold text-white transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  style={{ backgroundColor: '#FF8C00' }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#E67E00'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FF8C00'; }}
                  onClick={handleEditStaff}
                  disabled={loading || (formData.password && Object.keys(validationErrors).length > 0)}
                >
                  {loading ? (
                    <><RefreshCw size={16} className="animate-spin" /> Mise à jour...</>
                  ) : (
                    <><Edit size={16} /> Mettre à jour</>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
