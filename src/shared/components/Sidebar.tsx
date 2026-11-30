import React, { useState, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Table,
  UtensilsCrossed,
  Package,
  Ruler,
  PlusCircle,
  Boxes,
  Cookie,
  Warehouse,
  History,
  Package2,
  Truck,
  Building2,
  Activity,
  DollarSign,
  TrendingUp,
  Users,
  Star,
  Tag,
  BarChart3,
  Layers,
  Clock,
  Bell,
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
    { id: 'orders', icon: ShoppingCart, label: 'Commandes', path: '/orders' },
    { id: 'tables', icon: Table, label: 'Tables', path: '/tables' },
  ];

  // Grouped sections with semantic Lucide SVG icons
  const groups: GroupSection[] = [
    {
      id: 'menu',
      title: 'Menu & Carte',
      icon: UtensilsCrossed,
      items: [
        { id: 'products', icon: Package, label: 'Menu et produits', path: '/menu' },
        { id: 'menu-item-sizes', icon: Ruler, label: 'Tailles des articles', path: '/menu-item-sizes' },
        { id: 'menu-item-extras', icon: PlusCircle, label: 'Suppléments', path: '/menu-item-extras' },
      ]
    },
    {
      id: 'inventory',
      title: 'Inventory Items',
      icon: Boxes,
      items: [
        { id: 'ingredients', icon: Cookie, label: 'Ingrédients', path: '/ingredients' },
        { id: 'ingredient-stock', icon: Warehouse, label: "Stock d'ingrédients", path: '/ingredient-stock' },
        { id: 'ingredient-traces', icon: History, label: 'Traçabilité', path: '/ingredient-traces' },
        { id: 'resold-articles', icon: Package2, label: 'Articles à revendre', path: '/resold-articles' },
      ]
    },
    {
      id: 'commerce',
      title: 'Fournisseurs & Ventes',
      icon: Truck,
      items: [
        { id: 'suppliers', icon: Building2, label: 'Fournisseurs', path: '/suppliers' },
        { id: 'supplier-history', icon: Activity, label: 'Historique Achats', path: '/supplier-history' },
        { id: 'expenses', icon: DollarSign, label: 'Dépenses', path: '/expenses' },
        { id: 'earnings', icon: TrendingUp, label: 'Gains', path: '/earnings' },
        { id: 'staff', icon: Users, label: 'Personnel', path: '/staff' },
        { id: 'loyal-customers', icon: Star, label: 'Clients fidèles', path: '/loyal-customers' },
        { id: 'promotions', icon: Tag, label: 'Promotions', path: '/promotions' },
      ]
    },
    {
      id: 'analytics',
      title: 'Rapports & Réglages',
      icon: BarChart3,
      items: [
        { id: 'analytics', icon: BarChart3, label: 'Analyses', path: '/analytics' },
        { id: 'movement', icon: Activity, label: 'Mouvement produits', path: '/movement' },
        { id: 'supplements-movement', icon: Layers, label: 'Traçabilité suppléments', path: '/supplements-movement' },
        { id: 'restaurant-hours', icon: Clock, label: 'Horaires restaurant', path: '/restaurant-hours' },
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
          className="h-full bg-white rounded-[28px] border border-amber-200/60 shadow-[0_10px_35px_-5px_rgba(0,0,0,0.05)] flex flex-col overflow-hidden relative transition-all duration-300 ease-in-out"
          style={{ fontFamily: 'Inter, sans-serif' }}
        >
          {/* Header & Toggle Arrow */}
          <div className={`p-3.5 flex items-center border-b border-orange-100/60 shrink-0 transition-all duration-300 ${
            isCollapsed ? 'justify-center' : 'justify-between'
          }`}>
            {!isCollapsed && (
              <div className="flex items-center gap-3 overflow-hidden transition-all duration-300">
                <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-[#FF8C00] to-[#FFA500] flex items-center justify-center text-white shadow-md shadow-orange-500/20 shrink-0">
                  <Sparkles size={18} />
                </div>
                <div className="flex flex-col overflow-hidden whitespace-nowrap">
                  <span className="text-base font-bold text-gray-800 tracking-tight leading-tight flex items-center gap-1.5">
                    Draoui <span className="text-xs px-2 py-0.5 rounded-full bg-orange-100 text-[#FF8C00] font-semibold">POS</span>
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
                className={`p-2 rounded-xl text-gray-400 hover:text-[#FF8C00] hover:bg-orange-50 transition-all duration-300 shrink-0 active:scale-95 ${
                  isCollapsed ? 'w-10 h-10 flex items-center justify-center bg-orange-50/60 text-[#FF8C00]' : ''
                }`}
                title={isCollapsed ? "Développer" : "Réduire"}
              >
                {isCollapsed ? <ChevronRight size={18} className="text-[#FF8C00]" /> : <ChevronLeft size={18} />}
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
                        ? 'bg-gradient-to-r from-[#FF8C00] to-[#FF6B00] text-white font-semibold shadow-md shadow-orange-500/25'
                        : 'text-gray-600 hover:bg-orange-50/60 hover:text-[#FF8C00] font-medium'
                    }`}
                  >
                    <Icon size={isCollapsed ? 20 : 18} className={`shrink-0 ${isActive ? 'text-white' : 'text-gray-400 group-hover:text-[#FF8C00] transition-colors'}`} />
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
            <div className="my-2 border-t border-orange-100/60" />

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
                          ? 'bg-gradient-to-r from-[#FF8C00] to-[#FF6B00] text-white shadow-md shadow-orange-500/20'
                          : 'text-gray-700 hover:bg-orange-50/60 hover:text-[#FF8C00]'
                      }`}
                    >
                      <div className="flex items-center gap-3 overflow-hidden">
                        <GroupIcon size={18} className={isGroupActive ? 'text-white' : 'text-[#FF8C00]'} />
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
                            ? 'bg-[#FF8C00] text-white shadow-md shadow-orange-500/25'
                            : 'text-gray-500 hover:bg-orange-50 hover:text-[#FF8C00]'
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
                    <div className={!isCollapsed ? 'ml-3 pl-3 border-l-2 border-orange-200/70 space-y-1 py-1 transition-all duration-300' : 'space-y-1 py-1'}>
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
                                    ? 'bg-[#FF8C00] text-white shadow-md shadow-orange-500/25'
                                    : 'bg-orange-100/90 text-orange-950 font-semibold shadow-xs'
                                  : 'text-gray-500 hover:bg-orange-50/50 hover:text-[#FF8C00]'
                              }`}
                            >
                              <SubIcon
                                size={isCollapsed ? 18 : 15}
                                className={isSubActive ? (isCollapsed ? 'text-white' : 'text-[#FF8C00]') : 'text-gray-400 group-hover:text-[#FF8C00] transition-colors'}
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
          <div className="p-3 border-t border-orange-100/60 shrink-0 transition-all duration-300">
            {isCollapsed ? (
              <div className="flex flex-col items-center justify-center p-2 rounded-2xl bg-orange-50/70 border border-orange-100/80 transition-all">
                <div className="relative w-9 h-9 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                    <path
                      className="text-orange-200"
                      strokeWidth="3.5"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      className="text-[#FF8C00]"
                      strokeDasharray="100, 100"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                  </svg>
                  <span className="absolute text-[9px] font-extrabold text-orange-900">100%</span>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-gradient-to-br from-orange-50/80 to-amber-50/50 border border-orange-100/80 flex items-center justify-between transition-all">
                <div className="flex items-center gap-3">
                  <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                      <path
                        className="text-orange-200/80"
                        strokeWidth="3.5"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      <path
                        className="text-[#FF8C00]"
                        strokeDasharray="90, 100"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                    </svg>
                    <span className="absolute text-[10px] font-extrabold text-orange-900">100%</span>
                  </div>
                  <div className="flex flex-col overflow-hidden whitespace-nowrap">
                    <span className="text-xs font-bold text-gray-800 truncate">Système Sync</span>
                    <span className="text-[10px] text-[#FF8C00] font-medium">Caisse & Stock En Ligne</span>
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