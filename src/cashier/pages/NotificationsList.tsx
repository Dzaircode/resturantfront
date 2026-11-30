import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../../shared/context/NotificationContext';
import type { Notification } from '../../shared/api/notifications';
import {
  Bell, ArrowLeft, Trash2, ArrowRight, CheckCheck,
  ShoppingCart, AlertTriangle, Package, Armchair, Info,
  BellOff, SlidersHorizontal, Clock, Eye, Layers,
} from 'lucide-react';

/* ─── Meta per notification type ─── */
const TYPE_META: Record<string, {
  Icon: React.ElementType; color: string; light: string; border: string; label: string;
}> = {
  order:      { Icon: ShoppingCart,  color: '#f97316', light: 'rgba(249,115,22,0.1)',  border: 'rgba(249,115,22,0.22)',  label: 'Commande'   },
  alert:      { Icon: AlertTriangle, color: '#ef4444', light: 'rgba(239,68,68,0.1)',   border: 'rgba(239,68,68,0.22)',   label: 'Alerte'     },
  ingredient: { Icon: Package,       color: '#8b5cf6', light: 'rgba(139,92,246,0.1)',  border: 'rgba(139,92,246,0.22)', label: 'Stock'      },
  table:      { Icon: Armchair,      color: '#06b6d4', light: 'rgba(6,182,212,0.1)',   border: 'rgba(6,182,212,0.22)',  label: 'Table'      },
  default:    { Icon: Info,          color: '#64748b', light: 'rgba(100,116,139,0.1)', border: 'rgba(100,116,139,0.2)', label: 'Info'       },
};
const getMeta = (type: string) => TYPE_META[type] ?? TYPE_META.default;

/* ─── Time helper ─── */
const formatTime = (createdAt: string) => {
  const ms   = Date.now() - new Date(createdAt).getTime();
  const mins = Math.floor(ms / 60000);
  if (mins < 1)  return "À l'instant";
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h}h`;
  if (h < 48) return 'Hier';
  return new Date(createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
};

/* ─── Tab bucket ─── */
const getTab = (c: string): 'today' | 'week' | 'earlier' => {
  const d = (Date.now() - new Date(c).getTime()) / 86400000;
  if (d < 1)  return 'today';
  if (d <= 7) return 'week';
  return 'earlier';
};

/* ═══════════════════════════════════════════════════════
   COMPONENT
═══════════════════════════════════════════════════════ */
export default function NotificationsList() {
  const navigate = useNavigate();
  const { notifications, unreadCount, markAsRead, markAllAsRead, removeNotification } =
    useNotifications();

  const [activeTab,     setActiveTab]     = useState<'today' | 'week' | 'earlier'>('today');
  const [filterType,    setFilterType]    = useState('all');
  const [showUnreadOnly,setShowUnreadOnly] = useState(false);
  const [hovered,       setHovered]       = useState<number | null>(null);

  /* ── Derived counts ── */
  const tabCounts = {
    today:   notifications.filter(n => getTab(n.created_at) === 'today').length,
    week:    notifications.filter(n => getTab(n.created_at) === 'week').length,
    earlier: notifications.filter(n => getTab(n.created_at) === 'earlier').length,
  };

  const typeCounts: Record<string, number> = {};
  notifications.forEach(n => { typeCounts[n.notification_type] = (typeCounts[n.notification_type] || 0) + 1; });

  const filtered = notifications.filter(n => {
    if (getTab(n.created_at) !== activeTab)                          return false;
    if (showUnreadOnly && n.is_read)                                 return false;
    if (filterType !== 'all' && n.notification_type !== filterType)  return false;
    return true;
  });

  const handleView = (notif: Notification) => {
    if (!notif.is_read) markAsRead(notif.id);
    const orderId = notif.related_order || notif.related_offline_order;
    navigate('/orders', orderId ? { state: { highlightOrderId: orderId } } : undefined);
  };

  /* ── Stat cards data ── */
  const STAT_TYPES = ['order','alert','ingredient','table'] as const;

  /* ── Tab config ── */
  const TABS = [
    { key: 'today'   as const, label: "Aujourd'hui", Icon: Clock  },
    { key: 'week'    as const, label: 'Cette semaine', Icon: Layers },
    { key: 'earlier' as const, label: 'Plus tôt',    Icon: Eye   },
  ];

  /* ── Filter chips ── */
  const FILTERS = [
    { value: 'all', label: 'Tout', Icon: SlidersHorizontal },
    ...STAT_TYPES.map(t => ({ value: t, label: getMeta(t).label, Icon: getMeta(t).Icon })),
  ];

  /* ════════════════════ RENDER ════════════════════ */
  return (
    <div style={S.page}>
      {/* Ambient blobs */}
      <div style={S.blob1} />
      <div style={S.blob2} />
      <div style={S.blob3} />

      <div style={S.wrapper}>

        {/* ── Top header bar ── */}
        <div style={S.topBar}>
          <div style={{ display:'flex', alignItems:'center', gap:14 }}>
            <button onClick={() => navigate('/tables')} style={S.backBtn} title="Retour">
              <ArrowLeft size={17} />
            </button>
            <div>
              <div style={{ display:'flex', alignItems:'center', gap:9 }}>
                <div style={S.bellWrap}>
                  <Bell size={18} style={{ color:'#f97316' }} />
                  {unreadCount > 0 && <div style={S.bellDot} />}
                </div>
                <h1 style={S.pageTitle}>Centre de Notifications</h1>
              </div>
              <p style={S.pageSub}>
                {unreadCount > 0
                  ? `${unreadCount} non lue${unreadCount > 1 ? 's' : ''} · ${notifications.length} au total`
                  : `${notifications.length} notification${notifications.length !== 1 ? 's' : ''} · tout est lu`}
              </p>
            </div>
          </div>

          {unreadCount > 0 && (
            <button onClick={markAllAsRead} style={S.markAllBtn}>
              <CheckCheck size={15} />
              Tout marquer lu
            </button>
          )}
        </div>

        {/* ── Stat cards ── */}
        <div style={S.statsRow}>
          {STAT_TYPES.map(type => {
            const m = getMeta(type);
            const count = typeCounts[type] || 0;
            return (
              <button
                key={type}
                onClick={() => setFilterType(filterType === type ? 'all' : type)}
                style={{
                  ...S.statCard,
                  border: filterType === type
                    ? `2px solid ${m.color}`
                    : '2px solid rgba(255,255,255,0.7)',
                  boxShadow: filterType === type
                    ? `0 4px 20px ${m.color}28`
                    : '0 2px 12px rgba(100,116,139,0.08)',
                }}
              >
                <div style={{ ...S.statIcon, background: m.light, border: `1.5px solid ${m.border}` }}>
                  <m.Icon size={18} style={{ color: m.color }} />
                </div>
                <div>
                  <p style={{ ...S.statCount, color: filterType === type ? m.color : '#0f172a' }}>{count}</p>
                  <p style={S.statLabel}>{m.label}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* ── Main card ── */}
        <div style={S.card}>

          {/* Tab bar */}
          <div style={S.tabBar}>
            {TABS.map(({ key, label, Icon: TabIcon }) => {
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  style={{
                    ...S.tabBtn,
                    color:           active ? '#0f172a' : '#94a3b8',
                    fontWeight:      active ? 700 : 500,
                    borderBottomColor: active ? '#f97316' : 'transparent',
                  }}
                >
                  <TabIcon size={13} style={{ color: active ? '#f97316' : '#94a3b8' }} />
                  {label}
                  {tabCounts[key] > 0 && (
                    <span style={{
                      ...S.tabBadge,
                      background: active ? '#f97316' : '#e2e8f0',
                      color:      active ? '#fff'    : '#64748b',
                    }}>
                      {tabCounts[key]}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Filter strip */}
          <div style={S.filterStrip}>
            <div style={{ display:'flex', gap:6, flexWrap:'wrap' as const }}>
              {FILTERS.map(({ value, label, Icon: FIcon }) => {
                const active = filterType === value;
                const m      = value !== 'all' ? getMeta(value) : null;
                return (
                  <button
                    key={value}
                    onClick={() => setFilterType(value)}
                    style={{
                      ...S.chip,
                      background:  active ? (m?.color ?? '#f97316')       : 'rgba(255,255,255,0.85)',
                      borderColor: active ? 'transparent'                   : '#e2e8f0',
                      color:       active ? '#fff'                          : '#475569',
                      boxShadow:   active ? `0 2px 10px ${m?.color ?? '#f97316'}30` : 'none',
                    }}
                  >
                    <FIcon size={11} />
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Toggle */}
            <label style={S.toggle}>
              <div
                onClick={() => setShowUnreadOnly(v => !v)}
                style={{
                  ...S.toggleTrack,
                  background: showUnreadOnly ? '#f97316' : '#e2e8f0',
                }}
              >
                <div style={{
                  ...S.toggleThumb,
                  transform: showUnreadOnly ? 'translateX(16px)' : 'translateX(2px)',
                }} />
              </div>
              <span style={{ fontSize:11, fontWeight:600, color:'#64748b', whiteSpace:'nowrap' as const }}>
                Non lues seulement
              </span>
            </label>
          </div>

          {/* List */}
          <div style={S.list} className="sidebar-scrollbar">
            {filtered.length === 0 ? (
              <div style={S.empty}>
                <div style={S.emptyRing}>
                  <BellOff size={32} style={{ color:'#cbd5e1' }} />
                </div>
                <p style={{ fontWeight:700, color:'#94a3b8', fontSize:15, marginTop:16 }}>
                  Aucune notification
                </p>
                <p style={{ fontSize:12, color:'#cbd5e1', marginTop:6, lineHeight:1.5 }}>
                  Rien ici pour cette période ou ce filtre.
                </p>
              </div>
            ) : (
              filtered.map((notif, idx) => {
                const m        = getMeta(notif.notification_type);
                const isOrder  = !!(notif.related_order || notif.related_offline_order);
                const isUnread = !notif.is_read;
                const isHov    = hovered === notif.id;

                return (
                  <div
                    key={notif.id}
                    onMouseEnter={() => setHovered(notif.id)}
                    onMouseLeave={() => setHovered(null)}
                    style={{
                      ...S.row,
                      background: isHov
                        ? 'rgba(249,115,22,0.05)'
                        : isUnread
                        ? 'rgba(249,115,22,0.03)'
                        : 'transparent',
                      animationDelay: `${idx * 35}ms`,
                    }}
                  >
                    {/* Unread stripe */}
                    {isUnread && <div style={{ ...S.unreadStripe, background: m.color }} />}

                    {/* Icon */}
                    <div style={{
                      ...S.iconBox,
                      background: isUnread ? m.light : '#f8fafc',
                      border: `1.5px solid ${isUnread ? m.border : '#e2e8f0'}`,
                      boxShadow: isUnread ? `0 4px 12px ${m.color}20` : 'none',
                    }}>
                      <m.Icon size={19} style={{ color: isUnread ? m.color : '#94a3b8' }} />
                    </div>

                    {/* Content */}
                    <div style={S.content}>
                      <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap' as const, marginBottom:3 }}>
                        {/* Type badge */}
                        <span style={{
                          ...S.typeBadge,
                          background: m.light,
                          color:      m.color,
                          border:     `1px solid ${m.border}`,
                        }}>
                          {m.label}
                        </span>

                        <span style={{
                          fontSize:   13,
                          fontWeight: isUnread ? 700 : 600,
                          color:      isUnread ? '#0f172a' : '#374151',
                          letterSpacing: '-0.01em',
                          flex: 1,
                          minWidth:0,
                        }}>
                          {notif.title}
                        </span>

                        {/* Time */}
                        <span style={S.timePill}>
                          <Clock size={9} style={{ color:'#94a3b8' }} />
                          {formatTime(notif.created_at)}
                        </span>
                      </div>

                      <p style={S.message}>{notif.message}</p>
                    </div>

                    {/* Actions */}
                    <div style={S.actions}>
                      {isOrder && (
                        <button
                          onClick={() => handleView(notif)}
                          style={{
                            ...S.viewBtn,
                            opacity: isHov ? 1 : 0.85,
                          }}
                          title="Voir la commande"
                        >
                          Voir
                          <ArrowRight size={12} />
                        </button>
                      )}
                      <button
                        onClick={() => removeNotification(notif.id)}
                        style={{
                          ...S.deleteBtn,
                          opacity: isHov ? 1 : 0.5,
                          background: isHov ? 'rgba(239,68,68,0.08)' : '#f8fafc',
                          borderColor: isHov ? 'rgba(239,68,68,0.3)' : '#e2e8f0',
                          color: isHov ? '#ef4444' : '#94a3b8',
                        }}
                        title="Supprimer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer count */}
          {filtered.length > 0 && (
            <div style={S.footer}>
              <span style={{ fontSize:11, color:'#94a3b8', fontWeight:500 }}>
                {filtered.length} notification{filtered.length > 1 ? 's' : ''} affichée{filtered.length > 1 ? 's' : ''}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   STYLES
═══════════════════════════════════════════════════════ */
const S: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    background: 'linear-gradient(145deg, #eff6ff 0%, #f5f3ff 40%, #ecfeff 100%)',
    display: 'flex',
    justifyContent: 'center',
    padding: '32px 16px 60px',
    position: 'relative',
    overflow: 'hidden',
  },
  blob1: {
    position:'absolute', width:500, height:500, borderRadius:'50%',
    background:'radial-gradient(circle, rgba(167,139,250,0.18) 0%, transparent 70%)',
    top:-120, left:-120, pointerEvents:'none',
  },
  blob2: {
    position:'absolute', width:420, height:420, borderRadius:'50%',
    background:'radial-gradient(circle, rgba(249,115,22,0.12) 0%, transparent 70%)',
    bottom:-60, right:-80, pointerEvents:'none',
  },
  blob3: {
    position:'absolute', width:300, height:300, borderRadius:'50%',
    background:'radial-gradient(circle, rgba(6,182,212,0.1) 0%, transparent 70%)',
    top:'40%', left:'60%', pointerEvents:'none',
  },
  wrapper: {
    position:'relative', zIndex:1,
    width:'100%', maxWidth:720,
    display:'flex', flexDirection:'column', gap:16,
  },

  /* ── Top bar ── */
  topBar: {
    display:'flex', alignItems:'center', justifyContent:'space-between',
    gap:12, flexWrap:'wrap' as const,
    background:'rgba(255,255,255,0.72)',
    backdropFilter:'blur(20px)', WebkitBackdropFilter:'blur(20px)',
    borderRadius:20, border:'1.5px solid rgba(255,255,255,0.9)',
    boxShadow:'0 4px 24px rgba(100,116,139,0.1)',
    padding:'18px 22px',
  },
  backBtn: {
    width:36, height:36, borderRadius:11,
    background:'rgba(255,255,255,0.9)', border:'1.5px solid #e2e8f0',
    color:'#475569', display:'flex', alignItems:'center', justifyContent:'center',
    cursor:'pointer', flexShrink:0,
  },
  bellWrap: {
    position:'relative', width:34, height:34, borderRadius:11,
    background:'rgba(249,115,22,0.1)', border:'1.5px solid rgba(249,115,22,0.2)',
    display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0,
  },
  bellDot: {
    position:'absolute', top:4, right:4, width:8, height:8, borderRadius:'50%',
    background:'#f97316', border:'2px solid white',
  },
  pageTitle: {
    fontSize:19, fontWeight:800, color:'#0f172a',
    letterSpacing:'-0.03em', margin:0,
  },
  pageSub: { fontSize:11, fontWeight:600, color:'#94a3b8', marginTop:2 },
  markAllBtn: {
    display:'flex', alignItems:'center', gap:7,
    padding:'9px 18px',
    background:'linear-gradient(135deg,#f97316,#ea580c)',
    color:'#fff', border:'none', borderRadius:12,
    fontSize:12, fontWeight:700, cursor:'pointer',
    boxShadow:'0 4px 14px rgba(249,115,22,0.35)',
  },

  /* ── Stat cards ── */
  statsRow: {
    display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:10,
  },
  statCard: {
    display:'flex', alignItems:'center', gap:12,
    padding:'14px 16px',
    background:'rgba(255,255,255,0.82)',
    backdropFilter:'blur(16px)', WebkitBackdropFilter:'blur(16px)',
    borderRadius:16, cursor:'pointer',
    transition:'all 0.18s',
  },
  statIcon: {
    width:40, height:40, borderRadius:12, flexShrink:0,
    display:'flex', alignItems:'center', justifyContent:'center',
  },
  statCount: { fontSize:20, fontWeight:800, lineHeight:1, letterSpacing:'-0.03em' },
  statLabel: { fontSize:10, fontWeight:600, color:'#94a3b8', marginTop:2 },

  /* ── Main card ── */
  card: {
    background:'rgba(255,255,255,0.78)',
    backdropFilter:'blur(22px)', WebkitBackdropFilter:'blur(22px)',
    borderRadius:24, border:'1.5px solid rgba(255,255,255,0.92)',
    boxShadow:'0 16px 48px rgba(100,116,139,0.13)',
    overflow:'hidden',
  },

  /* Tab bar */
  tabBar: {
    display:'flex', padding:'16px 20px 0', gap:2,
    borderBottom:'1px solid rgba(226,232,240,0.7)',
  },
  tabBtn: {
    display:'flex', alignItems:'center', gap:6,
    padding:'8px 16px 12px', background:'transparent', border:'none',
    borderBottom:'2.5px solid transparent', fontSize:12,
    cursor:'pointer', transition:'all 0.15s', marginBottom:-1,
  },
  tabBadge: {
    fontSize:10, fontWeight:700, padding:'2px 7px',
    borderRadius:20, transition:'all 0.15s',
  },

  /* Filter strip */
  filterStrip: {
    display:'flex', alignItems:'center', justifyContent:'space-between',
    flexWrap:'wrap' as const, gap:10,
    padding:'12px 20px',
    background:'rgba(248,250,252,0.6)',
    borderBottom:'1px solid rgba(226,232,240,0.5)',
  },
  chip: {
    display:'flex', alignItems:'center', gap:5,
    padding:'5px 12px', borderRadius:20, border:'1.5px solid',
    fontSize:11, fontWeight:600, cursor:'pointer', transition:'all 0.15s',
  },
  toggle: {
    display:'flex', alignItems:'center', gap:8,
    cursor:'pointer', userSelect:'none' as const,
  },
  toggleTrack: {
    width:34, height:20, borderRadius:10, position:'relative',
    transition:'background 0.2s', cursor:'pointer', flexShrink:0,
  },
  toggleThumb: {
    position:'absolute', top:2, width:16, height:16,
    borderRadius:'50%', background:'#fff',
    boxShadow:'0 1px 4px rgba(0,0,0,0.2)',
    transition:'transform 0.2s',
  },

  /* List */
  list: {
    maxHeight:'55vh', overflowY:'auto', padding:'6px 0',
  },
  empty: {
    padding:'64px 24px', textAlign:'center',
    display:'flex', flexDirection:'column', alignItems:'center',
  },
  emptyRing: {
    width:80, height:80, borderRadius:'50%',
    background:'linear-gradient(135deg,#f8fafc,#f1f5f9)',
    border:'2px dashed #e2e8f0',
    display:'flex', alignItems:'center', justifyContent:'center',
    boxShadow:'0 4px 16px rgba(100,116,139,0.08)',
  },

  /* Row */
  row: {
    position:'relative', display:'flex', alignItems:'center', gap:14,
    padding:'14px 22px 14px 26px',
    borderBottom:'1px solid rgba(226,232,240,0.45)',
    animation:'fadeSlideIn 0.35s ease both',
    transition:'background 0.15s',
  },
  unreadStripe: {
    position:'absolute', left:0, top:'20%', bottom:'20%',
    width:3, borderRadius:4,
  },
  iconBox: {
    width:46, height:46, borderRadius:14, flexShrink:0,
    display:'flex', alignItems:'center', justifyContent:'center',
    transition:'all 0.15s',
  },
  content: { flex:1, minWidth:0 },
  typeBadge: {
    fontSize:9, fontWeight:700, padding:'2px 7px',
    borderRadius:20, textTransform:'uppercase' as const,
    letterSpacing:'0.04em', flexShrink:0,
  },
  timePill: {
    display:'flex', alignItems:'center', gap:4,
    fontSize:10, fontWeight:600, color:'#94a3b8',
    background:'rgba(241,245,249,0.9)', border:'1px solid #e2e8f0',
    padding:'2px 8px', borderRadius:20, whiteSpace:'nowrap' as const, flexShrink:0,
  },
  message: {
    fontSize:12, color:'#6b7280', lineHeight:1.5,
    overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' as const,
  },
  actions: { display:'flex', alignItems:'center', gap:7, flexShrink:0 },
  viewBtn: {
    display:'flex', alignItems:'center', gap:5,
    padding:'7px 13px',
    background:'linear-gradient(135deg,#f97316,#ea580c)',
    color:'#fff', border:'none', borderRadius:10,
    fontSize:11, fontWeight:700, cursor:'pointer',
    boxShadow:'0 3px 10px rgba(249,115,22,0.3)',
    transition:'all 0.15s', whiteSpace:'nowrap' as const,
  },
  deleteBtn: {
    width:32, height:32, display:'flex', alignItems:'center', justifyContent:'center',
    border:'1.5px solid', borderRadius:9, cursor:'pointer', transition:'all 0.15s',
  },

  /* Footer */
  footer: {
    padding:'10px 22px',
    borderTop:'1px solid rgba(226,232,240,0.5)',
    background:'rgba(248,250,252,0.5)',
    display:'flex', justifyContent:'flex-end',
  },
};
