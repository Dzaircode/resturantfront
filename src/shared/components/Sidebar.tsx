import React, { useState, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Boxes,
  Warehouse,
  Truck,
  Building2,
  DollarSign,
  TrendingUp,
  Users,
  Star,
  Tag,
  BarChart3,
  Layers,
  Bell,
  Settings,
  X,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Sparkles
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';

interface NostalgieSidebarProps {
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
}

type MenuItem = {
  id: string;
  icon: React.ElementType;
  label: string;
  path: string;
  badge?: string | null;
};

type GroupSection = {
  id: string;
  title: string;
  icon: React.ElementType;
  items: MenuItem[];
};

export default function NostalgieSidebar({ isMobileOpen = false, onMobileClose }: NostalgieSidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth < 1024;
    }
    return false;
  });

  const navigate = useNavigate();
  const location = useLocation();

  // Collapsible groups state
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    inventory: true,
    menu: false,
    commerce: false,
    analytics: false
  });

  // Handle mobile responsiveness
  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (mobile) {
        setIsCollapsed(false);
      }
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Track previous pathname to detect actual route changes
  const prevPathnameRef = useRef(location.pathname);

  useEffect(() => {
    const pathnameChanged = location.pathname !== prevPathnameRef.current;
    if (pathnameChanged) {
      prevPathnameRef.current = location.pathname;
      if (isMobile && isMobileOpen && onMobileClose) {
        onMobileClose();
      }
    }
  }, [location.pathname]);

  // Auto-expand group if current path is inside it
  useEffect(() => {
    groups.forEach(group => {
      const containsActive = group.items.some(item => item.path === location.pathname);
      if (containsActive) {
        setOpenGroups(prev => ({ ...prev, [group.id]: true }));
      }
    });
  }, [location.pathname]);

  const toggleGroup = (groupId: string) => {
    setOpenGroups(prev => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  // Main standalone items
  const mainItems: MenuItem[] = [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Tableau de bord', path: '/' },
  ];

  // Grouped sections (superette)
  const groups: GroupSection[] = [
    {
      id: 'catalogue',
      title: 'Catalogue',
      icon: Package,
      items: [
        { id: 'products', icon: Package, label: 'Produits', path: '/menu' },
        { id: 'categories', icon: Layers, label: 'Catégories', path: '/menu-item-sizes' },
      ]
    },
    {
      id: 'stock',
      title: 'Stock & Achats',
      icon: Boxes,
      items: [
        { id: 'stock', icon: Warehouse, label: 'Stock', path: '/ingredient-stock' },
        { id: 'purchases', icon: Truck, label: 'Achats', path: '/supplier-history' },
        { id: 'suppliers', icon: Building2, label: 'Fournisseurs', path: '/suppliers' },
      ]
    },
    {
      id: 'sales',
      title: 'Ventes & Clients',
      icon: ShoppingCart,
      items: [
        { id: 'sales', icon: ShoppingCart, label: 'Ventes', path: '/orders' },
        { id: 'customers', icon: Star, label: 'Clients', path: '/loyal-customers' },
        { id: 'promotions', icon: Tag, label: 'Promotions', path: '/promotions' },
      ]
    },
    {
      id: 'finance',
      title: 'Finances',
      icon: DollarSign,
      items: [
        { id: 'expenses', icon: DollarSign, label: 'Dépenses', path: '/expenses' },
        { id: 'financial-reports', icon: TrendingUp, label: 'Rapports financiers', path: '/earnings' },
      ]
    },
    {
      id: 'team',
      title: 'Équipe',
      icon: Users,
      items: [
        { id: 'employees', icon: Users, label: 'Employés', path: '/staff' },
      ]
    },
    {
      id: 'reports',
      title: 'Rapports & Paramètres',
      icon: BarChart3,
      items: [
        { id: 'reports', icon: BarChart3, label: 'Rapports', path: '/analytics' },
        { id: 'settings', icon: Settings, label: 'Paramètres', path: '/settings' },
        { id: 'notifications', icon: Bell, label: 'Notifications', path: '/notifications' },
      ]
    }
  ];

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget && onMobileClose) {
      onMobileClose();
    }
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobile && isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-[55] lg:hidden transition-opacity duration-300"
          onClick={handleBackdropClick}
        />
      )}

      {/* Outer Floating Sidebar Wrapper with Smooth Transitions */}
      <aside
        className={`fixed lg:relative h-screen p-2.5 z-[60] transition-all duration-300 ease-in-out will-change-[width,transform] ${
          isMobile
            ? isMobileOpen ? 'translate-x-0 w-72' : '-translate-x-full w-72'
            : isCollapsed ? 'w-[76px]' : 'w-72'
        }`}
      >
        {/* Main Floating Card Container */}
        <div
          className="h-full bg-white rounded-[28px] border border-sky-200/60 shadow-[0_10px_35px_-5px_rgba(0,0,0,0.05)] flex flex-col overflow-hidden relative transition-all duration-300 ease-in-out"
          style={{ fontFamily: 'Inter, sans-serif' }}
        >
          {/* Header & Toggle Arrow */}
          <div className={`p-3.5 flex items-center border-b border-sky-100/60 shrink-0 transition-all duration-300 ${
            isCollapsed ? 'justify-center' : 'justify-between'
          }`}>
            {!isCollapsed && (
              <div className="flex items-center gap-3 overflow-hidden transition-all duration-300">
                <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-[#1E7FD8] to-[#4DB3E6] flex items-center justify-center text-white shadow-md shadow-sky-500/20 shrink-0">
                  <Sparkles size={18} />
                </div>
                <div className="flex flex-col overflow-hidden whitespace-nowrap">
                  <span className="text-base font-bold text-gray-800 tracking-tight leading-tight flex items-center gap-1.5">
                    Draoui <span className="text-xs px-2 py-0.5 rounded-full bg-sky-100 text-[#1E7FD8] font-semibold">POS</span>
                  </span>
                  <span className="text-[11px] text-gray-400 truncate">Gestion Restaurant</span>
                </div>
              </div>
            )}

            {/* Collapse / Expand Button */}
            {isMobile ? (
              <button
                onClick={onMobileClose}
                className="p-2 rounded-xl hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-all shrink-0 active:scale-95"
              >
                <X size={18} />
              </button>
            ) : (
              <button
                onClick={() => setIsCollapsed(!isCollapsed)}
                className={`p-2 rounded-xl text-gray-400 hover:text-[#1E7FD8] hover:bg-sky-50 transition-all duration-300 shrink-0 active:scale-95 ${
                  isCollapsed ? 'w-10 h-10 flex items-center justify-center bg-sky-50/60 text-[#1E7FD8]' : ''
                }`}
                title={isCollapsed ? "Développer" : "Réduire"}
              >
                {isCollapsed ? <ChevronRight size={18} className="text-[#1E7FD8]" /> : <ChevronLeft size={18} />}
              </button>
            )}
          </div>

          {/* Navigation Items */}
          <nav className="flex-1 px-2.5 py-3 overflow-y-auto overflow-x-hidden sidebar-scrollbar space-y-1.5">
            {/* Main Standalone Items */}
            {mainItems.map(item => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <div key={item.id} className="relative group">
                  <button
                    onClick={() => navigate(item.path)}
                    className={`w-full flex items-center transition-all duration-300 ease-in-out active:scale-95 ${
                      isCollapsed
                        ? 'justify-center w-11 h-11 mx-auto rounded-2xl'
                        : 'px-3.5 py-2.5 rounded-2xl gap-3'
                    } ${
                      isActive
                        ? 'bg-gradient-to-r from-[#1E7FD8] to-[#1769B8] text-white font-semibold shadow-md shadow-sky-500/25'
                        : 'text-gray-600 hover:bg-sky-50/60 hover:text-[#1E7FD8] font-medium'
                    }`}
                  >
                    <Icon size={isCollapsed ? 20 : 18} className={`shrink-0 ${isActive ? 'text-white' : 'text-gray-400 group-hover:text-[#1E7FD8] transition-colors'}`} />
                    {!isCollapsed && (
                      <span className="text-sm flex-1 text-left truncate whitespace-nowrap transition-opacity duration-300">
                        {item.label}
                      </span>
                    )}
                  </button>

                  {/* Tooltip on Hover (Collapsed Mode) */}
                  {isCollapsed && (
                    <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 px-3 py-1.5 bg-gray-900 text-white text-xs font-semibold rounded-xl whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-all duration-200 z-50 shadow-xl">
                      {item.label}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Subtle Section Divider */}
            <div className="my-2 border-t border-sky-100/60" />

            {/* Group Sections */}
            {groups.map(group => {
              const GroupIcon = group.icon;
              const isOpen = openGroups[group.id];
              const isGroupActive = group.items.some(i => i.path === location.pathname);

              return (
                <div key={group.id} className="space-y-1">
                  {/* Parent Group Header */}
                  {!isCollapsed ? (
                    <button
                      onClick={() => toggleGroup(group.id)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-all duration-200 active:scale-98 ${
                        isGroupActive
                          ? 'bg-gradient-to-r from-[#1E7FD8] to-[#1769B8] text-white shadow-md shadow-sky-500/20'
                          : 'text-gray-700 hover:bg-sky-50/60 hover:text-[#1E7FD8]'
                      }`}
                    >
                      <div className="flex items-center gap-3 overflow-hidden">
                        <GroupIcon size={18} className={isGroupActive ? 'text-white' : 'text-[#1E7FD8]'} />
                        <span className="truncate whitespace-nowrap">{group.title}</span>
                      </div>
                      <ChevronDown
                        size={15}
                        className={`transition-transform duration-300 ${
                          isOpen ? 'rotate-180' : ''
                        } ${isGroupActive ? 'text-white' : 'text-gray-400'}`}
                      />
                    </button>
                  ) : (
                    /* Collapsed Group Semantic Icon Header */
                    <div className="py-1 flex justify-center relative group">
                      <button
                        onClick={() => toggleGroup(group.id)}
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-200 active:scale-95 ${
                          isGroupActive
                            ? 'bg-[#1E7FD8] text-white shadow-md shadow-sky-500/25'
                            : 'text-gray-500 hover:bg-sky-50 hover:text-[#1E7FD8]'
                        }`}
                      >
                        <GroupIcon size={20} />
                      </button>
                      <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 px-3 py-1.5 bg-gray-900 text-white text-xs font-semibold rounded-xl whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-all duration-200 z-50 shadow-xl">
                        {group.title}
                      </div>
                    </div>
                  )}

                  {/* Sub-items (Tree View in Expanded, Pill List in Collapsed if group open) */}
                  {(!isCollapsed ? isOpen : isOpen) && (
                    <div className={!isCollapsed ? 'ml-3 pl-3 border-l-2 border-sky-200/70 space-y-1 py-1 transition-all duration-300' : 'space-y-1 py-1'}>
                      {group.items.map(item => {
                        const SubIcon = item.icon;
                        const isSubActive = location.pathname === item.path;

                        return (
                          <div key={item.id} className="relative group">
                            <button
                              onClick={() => navigate(item.path)}
                              className={`w-full flex items-center transition-all duration-200 active:scale-95 ${
                                isCollapsed
                                  ? 'justify-center w-10 h-10 mx-auto rounded-2xl'
                                  : 'px-3 py-2 rounded-xl text-xs font-medium gap-2.5'
                              } ${
                                isSubActive
                                  ? isCollapsed
                                    ? 'bg-[#1E7FD8] text-white shadow-md shadow-sky-500/25'
                                    : 'bg-sky-100/90 text-sky-950 font-semibold shadow-xs'
                                  : 'text-gray-500 hover:bg-sky-50/50 hover:text-[#1E7FD8]'
                              }`}
                            >
                              <SubIcon
                                size={isCollapsed ? 18 : 15}
                                className={isSubActive ? (isCollapsed ? 'text-white' : 'text-[#1E7FD8]') : 'text-gray-400 group-hover:text-[#1E7FD8] transition-colors'}
                              />
                              {!isCollapsed && <span className="truncate flex-1 text-left whitespace-nowrap">{item.label}</span>}
                            </button>

                            {/* Tooltip on Hover (Collapsed Mode) */}
                            {isCollapsed && (
                              <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 px-3 py-1.5 bg-gray-900 text-white text-xs font-semibold rounded-xl whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-all duration-200 z-50 shadow-xl">
                                {item.label}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Bottom Card / System Status Ring Widget */}
          <div className="p-3 border-t border-sky-100/60 shrink-0 transition-all duration-300">
            {isCollapsed ? (
              <div className="flex flex-col items-center justify-center p-2 rounded-2xl bg-sky-50/70 border border-sky-100/80 transition-all">
                <div className="relative w-9 h-9 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                    <path
                      className="text-sky-200"
                      strokeWidth="3.5"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      className="text-[#1E7FD8]"
                      strokeDasharray="100, 100"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                  </svg>
                  <span className="absolute text-[9px] font-extrabold text-sky-900">100%</span>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-gradient-to-br from-sky-50/80 to-sky-50/50 border border-sky-100/80 flex items-center justify-between transition-all">
                <div className="flex items-center gap-3">
                  <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                      <path
                        className="text-sky-200/80"
                        strokeWidth="3.5"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      <path
                        className="text-[#1E7FD8]"
                        strokeDasharray="90, 100"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                    </svg>
                    <span className="absolute text-[10px] font-extrabold text-sky-900">100%</span>
                  </div>
                  <div className="flex flex-col overflow-hidden whitespace-nowrap">
                    <span className="text-xs font-bold text-gray-800 truncate">Système Sync</span>
                    <span className="text-[10px] text-[#1E7FD8] font-medium">Caisse & Stock En Ligne</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}