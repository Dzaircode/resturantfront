import React, { useState, useEffect, useCallback } from 'react';
import { Bell as LucideBell, Check, CheckCheck, Trash2, AlertCircle, ShoppingCart, Package, Info, Table, RefreshCw, Filter, X, ChevronDown } from 'lucide-react';
import { getNotifications, markNotificationRead, markAllNotificationsRead, deleteNotification, type Notification } from '../../shared/api/notifications';
import { FaBell } from 'react-icons/fa';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [filter, setFilter] = useState<'all' | 'unread' | 'critical' | 'medium' | 'low'>('all');

  // Libellés pour les filtres (affichage uniquement)
  const filterLabel = (key: 'all' | 'unread' | 'critical' | 'medium' | 'low') => ({
    all: 'Tous',
    unread: 'Non lues',
    critical: 'Critiques',
    medium: 'Moyennes',
    low: 'Faibles',
  }[key]);

  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      // Get all notifications for admin (pass all=true)
      const allNotifications = await getNotifications(false);
      setNotifications(allNotifications);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkAsRead = async (notificationId: number) => {
    try {
      await markNotificationRead(notificationId);
      setNotifications(prev =>
        prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
      );
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  const handleDelete = async (notificationId: number) => {
    try {
      await deleteNotification(notificationId);
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'order':
        return <ShoppingCart size={20} />;
      case 'alert':
        return <AlertCircle size={20} />;
      case 'ingredient':
        return <Package size={20} />;
      case 'table':
        return <Table size={20} />;
      default:
        return <Info size={20} />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return { bg: '#FEF2F2', text: '#DC2626', border: '#FCA5A5' };
      case 'medium':
        return { bg: '#FFFBEB', text: '#D97706', border: '#FCD34D' };
      case 'low':
        return { bg: '#EFF6FF', text: '#2563EB', border: '#93C5FD' };
      default:
        return { bg: '#F9FAFB', text: '#4B5563', border: '#D1D5DB' };
    }
  };

  const getPriorityLabel = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'Critique';
      case 'medium':
        return 'Moyenne';
      case 'low':
        return 'Faible';
      default:
        return priority;
    }
  };

  const filteredNotifications = notifications.filter(notif => {
    if (filter === 'unread') return !notif.is_read;
    if (filter === 'critical') return notif.priority === 'critical';
    if (filter === 'medium') return notif.priority === 'medium';
    if (filter === 'low') return notif.priority === 'low';
    return true;
  });

  const unreadCount = notifications.filter(n => !n.is_read).length;
  const criticalCount = notifications.filter(n => n.priority === 'critical' && !n.is_read).length;

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6 lg:mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-2" style={{ color: '#FF8C00' }}>
              <FaBell /> Notifications
            </h1>
            <p className="text-sm sm:text-base" style={{ color: '#999999' }}>Gérez et consultez toutes les notifications du système</p>
          </div>
          <div className="flex items-center gap-3 self-start sm:self-auto">
            <button
              onClick={fetchNotifications}
              disabled={loading}
              className="px-4 py-2 rounded-lg border font-medium flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ borderColor: '#FFD700', color: '#FF8C00' }}
              onMouseEnter={(e) => { if (!loading) e.currentTarget.style.backgroundColor = '#FFFAF0'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
            >
              <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
              Actualiser
            </button>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                className="px-4 py-2 rounded-lg font-semibold text-white transition-all flex items-center gap-2"
                style={{ backgroundColor: '#FF8C00' }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#E67E00'; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FF8C00'; }}
              >
                <CheckCheck size={18} />
                Tout marquer comme lu
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-lg border p-4 shadow-sm" style={{ borderColor: '#FFD700' }}>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg" style={{ backgroundColor: '#FFFAF0' }}>
              <LucideBell size={20} style={{ color: '#FF8C00' }} />
            </div>
            <div>
              <p className="text-xs font-medium" style={{ color: '#999999' }}>Total des notifications</p>
              <p className="text-xl font-bold" style={{ color: '#333333' }}>{notifications.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg border p-4 shadow-sm" style={{ borderColor: '#FFD700' }}>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-red-50">
              <Info size={20} className="text-red-600" />
            </div>
            <div>
              <p className="text-xs font-medium" style={{ color: '#999999' }}>Non lues</p>
              <p className="text-xl font-bold text-red-600">{unreadCount}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg border p-4 shadow-sm" style={{ borderColor: '#FFD700' }}>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-red-100">
              <AlertCircle size={20} className="text-red-700" />
            </div>
            <div>
              <p className="text-xs font-medium" style={{ color: '#999999' }}>Alertes critiques</p>
              <p className="text-xl font-bold text-red-700">{criticalCount}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-lg border p-2 mb-6" style={{ borderColor: '#FFD700' }}>
        <div className="flex flex-wrap gap-2">
          {(['all', 'unread', 'critical', 'medium', 'low'] as const).map((filterOption) => (
            <button
              key={filterOption}
              onClick={() => setFilter(filterOption)}
              className="px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2"
              style={{
                backgroundColor: filter === filterOption ? '#FF8C00' : 'transparent',
                color: filter === filterOption ? '#FFFFFF' : '#333333',
              }}
            >
              {filterLabel(filterOption)}
              {filterOption === 'unread' && unreadCount > 0 && (
                <span
                  className="text-xs px-2 py-0.5 rounded-full font-bold"
                  style={{
                    backgroundColor: filter === filterOption ? 'rgba(255, 255, 255, 0.2)' : '#FFFAF0',
                    color: filter === filterOption ? '#FFFFFF' : '#FF8C00'
                  }}
                >
                  {unreadCount}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Notifications List */}
      <div className="bg-white rounded-lg border overflow-hidden shadow-sm" style={{ borderColor: '#FFD700' }}>
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <RefreshCw size={32} className="animate-spin mb-4" style={{ color: '#FF8C00' }} />
            <p style={{ color: '#999999' }}>Chargement des notifications...</p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="p-12 text-center">
            <LucideBell size={48} className="mx-auto mb-4" style={{ color: '#999999' }} />
            <p className="text-lg font-medium mb-2" style={{ color: '#333333' }}>Aucune notification trouvée</p>
            <p style={{ color: '#999999' }}>
              {filter !== 'all' ? `Essayez de modifier le filtre pour voir plus de notifications.` : 'Tout est à jour !'}
            </p>
          </div>
        ) : (
          <div className="divide-y" style={{ borderColor: '#FFFAF0' }}>
            {filteredNotifications.map((notification) => {
              const priorityStyle = getPriorityColor(notification.priority);
              return (
                <div
                  key={notification.id}
                  className={`p-4 transition-all hover:bg-gray-50 group ${!notification.is_read ? 'bg-orange-50/20' : ''}`}
                >
                  <div className="flex items-start gap-4">
                    {/* Icon */}
                    <div className="flex-shrink-0 p-2.5 rounded-lg border shadow-sm transition-transform group-hover:scale-105"
                      style={{
                        backgroundColor: priorityStyle.bg,
                        color: priorityStyle.text,
                        borderColor: priorityStyle.border
                      }}>
                      {getNotificationIcon(notification.notification_type)}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className={`text-sm sm:text-base font-semibold text-gray-900 ${!notification.is_read ? 'font-bold' : ''}`}>
                              {notification.title}
                            </h3>
                            {!notification.is_read && (
                              <span className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: '#FF8C00' }}></span>
                            )}
                          </div>
                          <p className="text-sm mb-3" style={{ color: '#666666' }}>{notification.message}</p>
                          
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="px-2.5 py-1 rounded text-[10px] sm:text-xs font-bold uppercase tracking-wider border shadow-sm"
                              style={{
                                backgroundColor: priorityStyle.bg,
                                color: priorityStyle.text,
                                borderColor: priorityStyle.border
                              }}>
                              {getPriorityLabel(notification.priority)}
                            </span>
                            <span className="text-[10px] sm:text-xs font-medium" style={{ color: '#999999' }}>{notification.time_ago}</span>
                            
                            {/* Tags for related entities */}
                            <div className="flex flex-wrap gap-2">
                              {notification.related_order && (
                                <span className="px-2 py-0.5 rounded bg-gray-100 border text-[10px] font-medium text-gray-600 border-gray-200">
                                  Commande #{notification.related_order}
                                </span>
                              )}
                              {notification.related_offline_order && (
                                <span className="px-2 py-0.5 rounded bg-gray-100 border text-[10px] font-medium text-gray-600 border-gray-200">
                                  Table #{notification.related_offline_order}
                                </span>
                              )}
                              {notification.related_ingredient && (
                                <span className="px-2 py-0.5 rounded bg-gray-100 border text-[10px] font-medium text-gray-600 border-gray-200">
                                  Ingrédient #{notification.related_ingredient}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {!notification.is_read && (
                            <button
                              onClick={() => handleMarkAsRead(notification.id)}
                              className="p-2 rounded-lg transition-all"
                              style={{ color: '#999999' }}
                              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FFFAF0'; e.currentTarget.style.color = '#FF8C00'; }}
                              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#999999'; }}
                              title="Marquer comme lue"
                            >
                              <Check size={18} />
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(notification.id)}
                            className="p-2 rounded-lg transition-all text-red-400 hover:text-red-600 hover:bg-red-50"
                            title="Supprimer"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
