import React, { useState, useEffect, useRef, useContext } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Table, ShoppingCart, LogOut, Bell, Plus, History, Truck,
  Menu, X, ChevronLeft, ChevronRight, User, Clock, ArrowRight, CheckCheck
} from 'lucide-react';
import { AuthContext } from '../context/Authservice';
import { useNotifications } from '../context/NotificationContext';
import { usePendingOrdersCount } from '../context/PendingOrdersContext';
import type { Notification } from '../api/notifications';

interface CashierSidebarProps {
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
  onMobileOpen?: () => void;
}

export default function CashierSidebar({
  isMobileOpen = false,
  onMobileClose,
  onMobileOpen,
}: CashierSidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const auth = useContext(AuthContext);
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const { pendingCount } = usePendingOrdersCount();

  const desktopBellRef = useRef<HTMLButtonElement>(null);
  const mobileBellRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const [panelStyle, setPanelStyle] = useState<React.CSSProperties>({});
  const [caretStyle, setCaretStyle] = useState<React.CSSProperties>({});
  const [dismissedIds, setDismissedIds] = useState<Set<number>>(new Set());
  const [exitingIds, setExitingIds] = useState<Set<number>>(new Set());

  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [showNotifications, setShowNotifications] = useState<boolean>(false);
  const [isMobile, setIsMobile] = useState<boolean>(
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [isMedium, setIsMedium] = useState<boolean>(
    typeof window !== 'undefined'
      ? window.innerWidth >= 768 && window.innerWidth < 1024
      : false
  );

  // Responsive breakpoints
  useEffect(() => {
    const handle = () => {
      const w = window.innerWidth;
      setIsMobile(w < 768);
      setIsMedium(w >= 768 && w < 1024);
      // Auto-collapse to icon-only rail on medium screens
      if (w >= 768 && w < 1024) setIsCollapsed(true);
      if (w >= 1024) setIsCollapsed(false);
    };
    handle();
    window.addEventListener('resize', handle);
    return () => window.removeEventListener('resize', handle);
  }, []);

  // Close mobile drawer on route change
  const prevPathRef = useRef(location.pathname);
  useEffect(() => {
    if (location.pathname !== prevPathRef.current) {
      prevPathRef.current = location.pathname;
      if (isMobile && isMobileOpen && onMobileClose) onMobileClose();
    }
  }, [location.pathname, isMobile, isMobileOpen, onMobileClose]);

  const handleLogout = async () => {
    if (auth?.handleLogout) {
      await auth.handleLogout();
      navigate('/');
    }
  };

  // Dynamic positioning for notifications panel
  useEffect(() => {
    if (!showNotifications) return;

    const updatePosition = () => {
      if (isMobile) {
        // Mobile positioning: under the mobile top bar bell
        const mobileBell = mobileBellRef.current;
        if (mobileBell) {
          const rect = mobileBell.getBoundingClientRect();
          setPanelStyle({
            position: 'fixed',
            top: `${rect.bottom + 8}px`,
            right: '12px',
            width: 'calc(100vw - 24px)',
            maxWidth: '380px',
            maxHeight: 'min(480px, 80vh)',
            zIndex: 101,
          });
          
          // Upward caret pointing to the center of the mobile bell button
          const caretRight = window.innerWidth - (rect.left + rect.width / 2) - 12;
          setCaretStyle({
            top: '-8px',
            right: `${Math.max(16, caretRight)}px`,
            borderLeft: '8px solid transparent',
            borderRight: '8px solid transparent',
            borderBottom: '8px solid white',
            borderTop: 'none',
          });
        }
      } else {
        // Desktop positioning: right of the sidebar, aligned with the footer bell button
        const desktopBell = desktopBellRef.current;
        if (desktopBell) {
          const rect = desktopBell.getBoundingClientRect();
          const sidebarRight = rect.right;
          const buttonCenterY = rect.top + rect.height / 2;
          
          const panelHeight = Math.min(480, window.innerHeight - 32);
          const targetTop = buttonCenterY - panelHeight / 2;
          const safeTop = Math.max(16, Math.min(targetTop, window.innerHeight - panelHeight - 16));
          const caretPercent = ((buttonCenterY - safeTop) / panelHeight) * 100;

          setPanelStyle({
            position: 'fixed',
            left: `${sidebarRight + 12}px`,
            top: `${safeTop}px`,
            height: `${panelHeight}px`,
            width: '380px',
            zIndex: 101,
          });
          
          // Left-pointing caret
          setCaretStyle({
            left: '-8px',
            top: `${caretPercent}%`,
            transform: 'translateY(-50%)',
            borderTop: '8px solid transparent',
            borderBottom: '8px solid transparent',
            borderRight: '8px solid white',
            borderLeft: 'none',
          });
        }
      }
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    return () => window.removeEventListener('resize', updatePosition);
  }, [showNotifications, isMobile, isCollapsed]);

  // Click-outside listener
  useEffect(() => {
    if (!showNotifications) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        desktopBellRef.current?.contains(e.target as Node) ||
        mobileBellRef.current?.contains(e.target as Node)
      ) {
        return;
      }
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [showNotifications]);

  const isStale = (createdAt: string) => {
    const hours = (Date.now() - new Date(createdAt).getTime()) / 3600000;
    return hours >= 24;
  };

  const formatNotifTime = (createdAt: string) => {
    const diffMs = Date.now() - new Date(createdAt).getTime();
    const diffHours = diffMs / 3600000;
    if (diffHours < 48) {
      const mins = Math.floor(diffMs / 60000);
      if (mins < 1) return "À l'instant";
      if (mins < 60) return `Il y a ${mins} min`;
      const hours = Math.floor(diffHours);
      if (hours === 1) return "Il y a 1h";
      if (hours < 24) return `Il y a ${hours}h`;
      return "Hier";
    } else {
      return new Date(createdAt).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    }
  };

  const dismissNotif = (id: number) => {
    setExitingIds(prev => new Set(prev).add(id));
    setTimeout(() => {
      setDismissedIds(prev => new Set(prev).add(id));
      setExitingIds(prev => { const s = new Set(prev); s.delete(id); return s; });
    }, 320);
  };

  const handleViewOrder = (notif: Notification) => {
    if (!notif.is_read) markAsRead(notif.id);
    setShowNotifications(false);
    const orderId = notif.related_order || notif.related_offline_order;
    navigate('/orders', orderId ? { state: { highlightOrderId: orderId } } : undefined);
  };

  const getNotifMeta = (type: string) => {
    switch (type) {
      case 'order':      return { emoji: '🛒', color: '#f97316', bg: 'rgba(249,115,22,0.12)', border: 'rgba(249,115,22,0.25)' };
      case 'alert':      return { emoji: '⚠️', color: '#ef4444', bg: 'rgba(239,68,68,0.12)',  border: 'rgba(239,68,68,0.25)'  };
      case 'ingredient': return { emoji: '📦', color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)', border: 'rgba(139,92,246,0.25)' };
      case 'table':      return { emoji: '🪑', color: '#06b6d4', bg: 'rgba(6,182,212,0.12)',   border: 'rgba(6,182,212,0.25)'  };
      default:           return { emoji: 'ℹ️', color: '#64748b', bg: 'rgba(100,116,139,0.1)', border: 'rgba(100,116,139,0.2)' };
    }
  };

  // Nav items — "En attente" gets a live badge from the shared context
  const navItems = [
    {
      to: '/tables',
      icon: Table,
      label: 'Tables',
      paths: ['/tables', '/'],
      badge: null,
    },
    {
      to: '/orders',
      icon: ShoppingCart,
      label: 'En attente',
      paths: ['/orders'],
      badge: pendingCount > 0 ? pendingCount : null,
      badgeUrgent: pendingCount > 0,
    },
    {
      to: '/create-order',
      icon: Plus,
      label: 'Nouvelle commande',
      paths: ['/create-order'],
      badge: null,
    },
    {
      to: '/manual-online-order',
      icon: Truck,
      label: 'Livraison',
      paths: ['/manual-online-order'],
      badge: null,
    },
    {
      to: '/history',
      icon: History,
      label: 'Historique',
      paths: ['/history'],
      badge: null,
    },
  ];

  const showLabels = !isCollapsed || isMobile;
  const isFullSidebar = !isMobile; // sticky sidebar vs overlay drawer

  return (
    <>
      {/* ── Mobile top bar ─────────────────────────────────────────── */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-14 z-40 bg-gradient-to-r from-orange-600 via-orange-500 to-amber-500 shadow-lg flex items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onMobileOpen}
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-all active:scale-95"
            aria-label="Ouvrir le menu"
          >
            <Menu size={22} />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
              <ShoppingCart size={17} className="text-white" />
            </div>
            <span className="font-bold text-base text-white tracking-tight">Caisse</span>
          </div>
        </div>
        {/* Session info + notifications on mobile top bar */}
        <div className="flex items-center gap-2">
          {auth?.user && (
            <span className="hidden xs:block text-xs text-white/80 font-semibold max-w-[80px] truncate">
              {auth.user}
            </span>
          )}
          <button
            ref={mobileBellRef}
            onClick={() => setShowNotifications(v => !v)}
            className="relative p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-all"
            aria-label="Notifications"
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-red-500 rounded-full text-[10px] flex items-center justify-center font-bold px-0.5 shadow">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ── Notifications flyout panel ─────────────────────────────────── */}
      {showNotifications && (
        <div
          ref={panelRef}
          style={{
            ...panelStyle,
            background: 'rgba(255,255,255,0.82)',
            backdropFilter: 'blur(18px)',
            WebkitBackdropFilter: 'blur(18px)',
            borderRadius: 20,
            border: '1.5px solid rgba(255,255,255,0.9)',
            boxShadow: '0 24px 64px rgba(100,116,139,0.18), 0 4px 16px rgba(100,116,139,0.1)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'visible',
          }}
        >
          {/* Caret */}
          <div style={caretStyle} className="absolute w-0 h-0 pointer-events-none" />

          {/* ── Header ── */}
          <div style={{
            padding: '14px 16px 12px',
            borderBottom: '1px solid rgba(226,232,240,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{
                width: 30, height: 30,
                borderRadius: 9,
                background: 'rgba(249,115,22,0.1)',
                border: '1.5px solid rgba(249,115,22,0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Bell size={14} style={{ color: '#f97316' }} />
              </div>
              <div>
                <p style={{ fontSize: 12, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em', lineHeight: 1 }}>Notifications</p>
                <p style={{ fontSize: 10, fontWeight: 600, color: '#94a3b8', marginTop: 2 }}>
                  {unreadCount > 0 ? `${unreadCount} non lue${unreadCount > 1 ? 's' : ''}` : 'Tout est à jour'}
                </p>
              </div>
            </div>
            {unreadCount > 0 && (
              <button
                onClick={async () => { await markAllAsRead(); }}
                style={{
                  display: 'flex', alignItems: 'center', gap: 4,
                  padding: '5px 10px',
                  background: 'linear-gradient(135deg,#f97316,#ea580c)',
                  color: '#fff', border: 'none', borderRadius: 8,
                  fontSize: 10, fontWeight: 700, cursor: 'pointer',
                  boxShadow: '0 3px 8px rgba(249,115,22,0.28)',
                  flexShrink: 0,
                }}
              >
                <CheckCheck size={11} />
                Tout lire
              </button>
            )}
          </div>

          {/* ── List ── */}
          <div className="sidebar-scrollbar" style={{ flex: 1, overflowY: 'auto', padding: '6px 0' }}>
            {notifications.filter(n => !dismissedIds.has(n.id)).length === 0 ? (
              <div style={{ padding: '36px 16px', textAlign: 'center' }}>
                <div style={{
                  width: 52, height: 52, borderRadius: '50%',
                  background: '#f8fafc', border: '2px dashed #e2e8f0',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  margin: '0 auto 10px',
                }}>
                  <Bell size={22} style={{ color: '#cbd5e1' }} />
                </div>
                <p style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8' }}>Aucune notification</p>
                <p style={{ fontSize: 11, color: '#cbd5e1', marginTop: 3 }}>Vous êtes à jour !</p>
              </div>
            ) : (
              notifications.slice(0, 10).filter(n => !dismissedIds.has(n.id)).map((notif, idx) => {
                const isExiting = exitingIds.has(notif.id);
                const isOrder   = !!(notif.related_order || notif.related_offline_order);
                const isUnread  = !notif.is_read;
                const meta      = getNotifMeta(notif.notification_type);

                return (
                  <div
                    key={notif.id}
                    style={{
                      transition: 'max-height 0.3s ease, opacity 0.3s ease',
                      maxHeight: isExiting ? '0px' : '160px',
                      opacity: isExiting ? 0 : 1,
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        position: 'relative',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '10px 14px',
                        borderBottom: '1px solid rgba(226,232,240,0.4)',
                        background: isUnread ? 'rgba(249,115,22,0.04)' : 'transparent',
                        animationDelay: `${idx * 40}ms`,
                      }}
                    >
                      {/* Unread indicator */}
                      {isUnread && (
                        <div style={{
                          position: 'absolute', left: 5, top: '50%',
                          transform: 'translateY(-50%)',
                          width: 5, height: 5, borderRadius: '50%',
                          background: '#f97316',
                          boxShadow: '0 0 0 2.5px rgba(249,115,22,0.2)',
                        }} />
                      )}

                      {/* Icon badge */}
                      <div style={{
                        width: 36, height: 36, borderRadius: 11, flexShrink: 0,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        background: isUnread ? meta.bg : 'rgba(241,245,249,0.8)',
                        border: `1.5px solid ${isUnread ? meta.border : '#e2e8f0'}`,
                        fontSize: 16,
                      }}>
                        {meta.emoji}
                      </div>

                      {/* Text */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span style={{
                            fontSize: 11,
                            fontWeight: isUnread ? 800 : 600,
                            color: isUnread ? '#0f172a' : '#475569',
                            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                            maxWidth: 140,
                          }}>
                            {notif.title}
                          </span>
                          <span style={{
                            fontSize: 9, fontWeight: 600, color: '#94a3b8',
                            background: 'rgba(241,245,249,0.9)',
                            border: '1px solid #e2e8f0',
                            padding: '1px 6px', borderRadius: 20,
                            whiteSpace: 'nowrap', flexShrink: 0,
                          }}>
                            {formatNotifTime(notif.created_at)}
                          </span>
                        </div>
                        <p style={{
                          fontSize: 10, color: '#64748b', marginTop: 2,
                          lineHeight: 1.4,
                          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                        }}>
                          {notif.message}
                        </p>
                      </div>

                      {/* CTA — only for order notifications */}
                      {isOrder && (
                        <button
                          onClick={() => handleViewOrder(notif)}
                          title="Voir la commande"
                          style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            width: 28, height: 28, flexShrink: 0,
                            background: 'linear-gradient(135deg,#f97316,#ea580c)',
                            border: 'none', borderRadius: 8, cursor: 'pointer',
                            color: '#fff',
                            boxShadow: '0 2px 8px rgba(249,115,22,0.35)',
                          }}
                        >
                          <ArrowRight size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* ── Footer ── */}
          <div style={{
            borderTop: '1px solid rgba(226,232,240,0.6)',
            padding: '10px 14px',
            display: 'flex', alignItems: 'center', justifyContent: 'flex-end',
            flexShrink: 0,
            borderRadius: '0 0 20px 20px',
            background: 'rgba(248,250,252,0.7)',
          }}>
            <Link
              to="/notifications"
              onClick={() => setShowNotifications(false)}
              style={{
                display: 'flex', alignItems: 'center', gap: 4,
                fontSize: 11, fontWeight: 700, color: '#f97316',
                textDecoration: 'none', letterSpacing: '0.02em',
              }}
            >
              Voir toutes les notifications
              <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      )}

      {/* ── Mobile overlay backdrop ─────────────────────────────────── */}
      {isMobile && isMobileOpen && (
        <div
          className="fixed inset-0 bg-gray-900/60 z-[50] md:hidden"
          onClick={onMobileClose}
        />
      )}

      {/* ── Main sidebar ─────────────────────────────────────────────── */}
      <aside
        className={[
          'bg-white border-r border-gray-200/80 flex flex-col transition-all duration-300 ease-in-out shrink-0 overflow-hidden',
          isMobile
            ? `fixed top-0 bottom-0 left-0 z-[60] w-72 ${isMobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}`
            : `sticky top-0 h-screen z-30 shadow-sm ${isCollapsed ? 'w-[68px]' : 'w-60'}`,
        ].join(' ')}
      >
        {/* Header */}
        <div className="h-20 px-4 border-b border-white/10 flex items-center justify-between bg-gradient-to-br from-orange-600 via-orange-500 to-amber-500 relative overflow-hidden shrink-0">
          <div className="absolute inset-0 opacity-20 pointer-events-none overflow-hidden">
            <div className="absolute -top-12 -left-12 w-36 h-36 bg-white rounded-full blur-2xl" />
            <div className="absolute -bottom-12 -right-12 w-36 h-36 bg-white rounded-full blur-2xl" />
          </div>
          <div className="flex items-center gap-3 relative z-10 overflow-hidden">
            <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center shrink-0 shadow-inner">
              <ShoppingCart size={21} className="text-white" strokeWidth={2.5} />
            </div>
            {showLabels && (
              <div className="flex flex-col min-w-0">
                <h1 className="font-bold text-lg leading-none text-white tracking-tight truncate">Caisse</h1>
                <span className="text-[11px] text-white/75 font-medium mt-0.5 truncate">Point de vente</span>
              </div>
            )}
          </div>
          <div className="relative z-10">
            {isMobile ? (
              <button
                onClick={onMobileClose}
                className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-all"
              >
                <X size={19} />
              </button>
            ) : (
              <button
                onClick={() => setIsCollapsed(v => !v)}
                className="hidden md:flex p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-all items-center justify-center"
                title={isCollapsed ? 'Développer' : 'Réduire'}
              >
                {isCollapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
              </button>
            )}
          </div>
        </div>

        {/* Session info strip — desktop only, collapsed hides text */}
        {!isMobile && (
          <div className={`px-3 py-2.5 bg-gray-50 border-b border-gray-100 flex items-center gap-2.5 shrink-0 ${isCollapsed ? 'justify-center' : ''}`}>
            <div className="w-7 h-7 rounded-lg bg-orange-100 flex items-center justify-center shrink-0">
              <User size={14} className="text-orange-600" />
            </div>
            {!isCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-gray-800 truncate">{auth?.user || 'Caissier'}</p>
                <div className="flex items-center gap-1">
                  <Clock size={10} className="text-green-500 shrink-0" />
                  <p className="text-[10px] text-gray-400 font-medium truncate capitalize">{auth?.role || 'Caisse'} · Service actif</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 py-3 overflow-y-auto overflow-x-hidden space-y-1 sidebar-scrollbar" style={{ paddingLeft: isCollapsed && !isMobile ? '8px' : '10px', paddingRight: isCollapsed && !isMobile ? '8px' : '10px' }}>
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = item.paths.includes(location.pathname);

            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => { if (isMobile && onMobileClose) onMobileClose(); }}
                title={!showLabels ? item.label : undefined}
                className={[
                  'flex items-center py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 group relative w-full',
                  isCollapsed && !isMobile ? 'justify-center px-0' : 'gap-3 px-3',
                  isActive
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md shadow-orange-400/30'
                    : 'text-gray-600 hover:bg-orange-50 hover:text-orange-600',
                ].join(' ')}
              >
                <Icon
                  size={19}
                  strokeWidth={2.2}
                  className={`shrink-0 transition-transform duration-150 ${isActive ? 'text-white' : 'group-hover:scale-110'}`}
                />
                {showLabels && (
                  <span className="flex-1 truncate min-w-0">{item.label}</span>
                )}
                {/* Badge */}
                {item.badge !== null && item.badge !== undefined && (
                  <span className={[
                    'flex items-center justify-center font-bold text-[11px] rounded-full leading-none',
                    isActive ? 'bg-white/25 text-white' : 'bg-orange-500 text-white',
                    showLabels ? 'min-w-[20px] h-5 px-1.5' : 'absolute top-0.5 right-0.5 min-w-[15px] h-[15px] text-[9px]',
                  ].join(' ')}>
                    {(item.badge as number) > 99 ? '99+' : item.badge}
                  </span>
                )}
                {/* Tooltip on collapsed desktop */}
                {!showLabels && !isMobile && (
                  <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 px-2.5 py-1.5 bg-gray-900 text-white text-xs font-semibold rounded-lg shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-150 whitespace-nowrap z-[200]">
                    {item.label}
                    {item.badge !== null && item.badge !== undefined && (
                      <span className="ml-1.5 inline-flex items-center justify-center w-4 h-4 rounded-full bg-orange-500 text-[9px] font-bold">
                        {item.badge}
                      </span>
                    )}
                  </div>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-gray-100 space-y-1 shrink-0 overflow-hidden" style={{ padding: isCollapsed && !isMobile ? '8px' : '10px' }}>
          {/* Notification bell in footer — only on desktop */}
          <button
            ref={desktopBellRef}
            onClick={() => setShowNotifications(v => !v)}
            className={[
              'w-full flex items-center rounded-xl text-xs font-medium text-gray-600 hover:bg-orange-50 hover:text-orange-600 transition-all py-2.5',
              isCollapsed && !isMobile ? 'justify-center px-0' : 'gap-3 px-3',
            ].join(' ')}
            title="Notifications"
          >
            <div className="relative shrink-0">
              <Bell size={17} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[14px] h-3.5 bg-orange-600 text-white text-[9px] font-bold rounded-full flex items-center justify-center px-0.5">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </div>
            {showLabels && (
              <>
                <span className="flex-1 text-left">Notifications</span>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 bg-orange-100 text-orange-700 text-[10px] font-bold rounded-full">{unreadCount}</span>
                )}
              </>
            )}
          </button>

          {/* User + Logout row */}
          <div className={[
            'flex items-center px-2 py-2 rounded-xl bg-gray-50 border border-gray-200/60',
            isCollapsed && !isMobile ? 'flex-col justify-center gap-1' : 'justify-between gap-2',
          ].join(' ')}>
            {isMobile && (
              <div className="flex items-center gap-2 overflow-hidden">
                <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center shrink-0">
                  <User size={15} className="text-orange-600" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-bold text-gray-800 truncate">{auth?.user || 'Caissier'}</span>
                  <span className="text-[10px] text-gray-400 capitalize truncate">{auth?.role || 'Caisse'}</span>
                </div>
              </div>
            )}
            {!isMobile && !isCollapsed && (
              <span className="text-xs font-medium text-gray-500 truncate max-w-[120px]">{auth?.user || 'Caissier'}</span>
            )}
            <button
              onClick={handleLogout}
              title="Déconnexion"
              aria-label="Déconnexion"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 transition-all shrink-0"
            >
              <LogOut size={15} />
              {(isMobile || !isCollapsed) && <span>Déconnexion</span>}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
