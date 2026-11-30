import { useState, useEffect, useCallback } from 'react';
import {
  Table, CheckCircle, XCircle, RefreshCw, Loader2,
  Lock, Unlock, Users, MapPin, ShoppingBag
} from 'lucide-react';
import {
  getTablesStatus, updateTableOccupancy, endTableSession,
  getPendingOrders, type TableStatus
} from '../../shared/api/cashier';

export default function TablesStatus() {
  const [tables, setTables] = useState<TableStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({ total: 0, occupied: 0, available: 0 });
  const [updatingTable, setUpdatingTable] = useState<number | null>(null);
  // Set of table IDs that have a pending order
  const [tablesWithOrders, setTablesWithOrders] = useState<Set<number>>(new Set());

  const fetchPendingTableIds = useCallback(async () => {
    try {
      const data = await getPendingOrders();
      const ids = new Set<number>();
      data.offline_orders.forEach((o: any) => {
        if (o.table?.id) ids.add(o.table.id);
        if (o.table_id) ids.add(o.table_id);
      });
      setTablesWithOrders(ids);
    } catch {
      // best-effort; don't block table rendering
    }
  }, []);

  const fetchTables = useCallback(async () => {
    try {
      setError(null);
      const data = await getTablesStatus();
      // ── FIX: sort numerically by table number ──────────────────────
      const sorted = [...data.tables].sort(
        (a, b) => Number(a.number) - Number(b.number)
      );
      setTables(sorted);
      setStats({ total: data.total, occupied: data.occupied, available: data.available });
    } catch (err: any) {
      setError(err.message || 'Échec du chargement des tables');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchTables();
    fetchPendingTableIds();
    const iv1 = setInterval(fetchTables, 5000);
    const iv2 = setInterval(fetchPendingTableIds, 5000);
    return () => { clearInterval(iv1); clearInterval(iv2); };
  }, [fetchTables, fetchPendingTableIds]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchTables();
    fetchPendingTableIds();
  };

  const handleToggleOccupancy = async (tableId: number, currentlyOccupied: boolean) => {
    if (currentlyOccupied) {
      if (!confirm('Libérer la table et terminer la session ?')) return;
    }
    setUpdatingTable(tableId);
    try {
      if (currentlyOccupied) await endTableSession(tableId);
      await updateTableOccupancy(tableId, !currentlyOccupied);
      await fetchTables();
      await fetchPendingTableIds();
    } catch (e: any) {
      alert(e.message || 'Échec de la mise à jour du statut de la table');
    } finally {
      setUpdatingTable(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-orange-500 mx-auto mb-4" />
          <p className="text-gray-500 font-medium">Chargement des tables…</p>
        </div>
      </div>
    );
  }

  const occupancyRate = stats.total > 0 ? Math.round((stats.occupied / stats.total) * 100) : 0;

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl lg:text-3xl font-bold text-gray-800 tracking-tight">Statut des Tables</h2>
          <p className="text-gray-500 font-medium mt-1 text-sm">Surveiller et gérer la disponibilité des tables</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-2 px-5 py-2.5 bg-white border-2 border-orange-100 rounded-xl font-bold text-orange-600 hover:bg-orange-50 hover:border-orange-300 transition-all shadow-sm disabled:opacity-50 group"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-500'}`} />
          Actualiser
        </button>
      </div>

      {/* ── Error ──────────────────────────────────────────────────── */}
      {error && (
        <div className="mb-6 bg-red-50 border-2 border-red-200 text-red-700 px-5 py-4 rounded-2xl flex items-center gap-3">
          <XCircle className="w-5 h-5 shrink-0" />
          <p className="font-semibold text-sm">{error}</p>
        </div>
      )}

      {/* ── Stats ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
        <StatCard label="Total Tables" value={stats.total} color="gray" icon={<Table className="w-5 h-5 text-gray-600" />} />
        <StatCard label="Disponibles" value={stats.available} color="green" icon={<CheckCircle className="w-5 h-5 text-green-600" />} />
        <StatCard label="Occupées" value={stats.occupied} color="red" icon={<Users className="w-5 h-5 text-red-600" />} />
        <StatCard label="Taux d'Occupation" value={`${occupancyRate}%`} color="orange" icon={<Users className="w-5 h-5 text-orange-600" />} />
      </div>

      {/* ── Legend ─────────────────────────────────────────────────── */}
      <div className="flex flex-wrap gap-4 mb-5 text-xs font-semibold text-gray-600">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
          Disponible
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-red-500 inline-block" />
          Occupée
        </div>
        <div className="flex items-center gap-1.5">
          <ShoppingBag size={13} className="text-orange-500" />
          Commande en attente
        </div>
      </div>

      {/* ── Tables Grid ─────────────────────────────────────────────── */}
      {tables.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg p-12 text-center border-2 border-dashed border-gray-200">
          <Table size={56} className="mx-auto text-gray-300 mb-4" />
          <h3 className="text-xl font-bold text-gray-800 mb-2">Aucune Table Trouvée</h3>
          <p className="text-gray-500 text-sm">Ajoutez des tables pour commencer à gérer la salle.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
          {tables.map(table => {
            // ── FIX: `is_available === true` means the table is FREE ──
            const isOccupied = !table.is_available;
            const isUpdating = updatingTable === table.id;
            const hasPendingOrder = tablesWithOrders.has(table.id);

            // ── FIX: fix typo "TERASEE" → "TERASSE" in location display ──
            const locationLabel = (table.location || '').replace(/TERASEE/gi, 'TERASSE');

            return (
              <div
                key={table.id}
                className={[
                  'relative rounded-2xl p-4 border-2 transition-all duration-200 group',
                  isUpdating ? 'opacity-60' : '',
                  isOccupied
                    ? 'bg-red-50/60 border-red-200 hover:border-red-300 hover:shadow-md hover:shadow-red-100'
                    : 'bg-emerald-50/60 border-emerald-200 hover:border-emerald-300 hover:shadow-md hover:shadow-emerald-100',
                ].join(' ')}
              >
                {/* Pending order badge — top-right corner */}
                {hasPendingOrder && (
                  <div
                    className="absolute -top-2 -right-2 w-6 h-6 bg-orange-500 rounded-full flex items-center justify-center shadow-md z-10"
                    title="Commande en attente pour cette table"
                  >
                    <ShoppingBag size={12} className="text-white" />
                  </div>
                )}

                {/* Table number + status icon */}
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xl font-black text-gray-800">#{table.number}</span>
                  {/* ── FIX: CheckCircle for available (good), XCircle for occupied (blocked) ── */}
                  {isOccupied ? (
                    <XCircle size={18} className="text-red-500 shrink-0" strokeWidth={2.5} aria-label="Occupée" />
                  ) : (
                    <CheckCircle size={18} className="text-emerald-500 shrink-0" strokeWidth={2.5} aria-label="Disponible" />
                  )}
                </div>

                {/* Capacity + location */}
                <div className="space-y-1 mb-3">
                  <div className="flex items-center gap-1.5 text-gray-500">
                    <Users size={12} className="shrink-0" />
                    <span className="text-xs font-semibold">{table.capacity} pers.</span>
                  </div>
                  {locationLabel && (
                    <div className="flex items-center gap-1.5 text-gray-500">
                      <MapPin size={12} className="shrink-0" />
                      <span className="text-xs font-semibold truncate">{locationLabel}</span>
                    </div>
                  )}
                </div>

                {/* Status pill + action — 2 signals max */}
                <div className="flex items-center justify-between pt-2 border-t border-gray-200/60">
                  {/* Text+shape pill — colorblind-safe (uses text + icon shape, not just color) */}
                  <span className={[
                    'flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide',
                    isOccupied
                      ? 'bg-red-200/70 text-red-800'
                      : 'bg-emerald-200/70 text-emerald-800',
                  ].join(' ')}>
                    {isOccupied ? <Lock size={9} /> : <Unlock size={9} />}
                    {isOccupied ? 'Occupée' : 'Libre'}
                  </span>

                  {/* Toggle button — intent is the NEXT state, so label clearly */}
                  <button
                    onClick={() => handleToggleOccupancy(table.id, isOccupied)}
                    disabled={isUpdating}
                    title={isOccupied ? 'Libérer la table' : 'Marquer comme occupée'}
                    aria-label={isOccupied ? 'Libérer la table' : 'Marquer comme occupée'}
                    className={[
                      'p-1.5 rounded-lg transition-all shadow-sm hover:shadow-md disabled:opacity-50',
                      isOccupied
                        ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                        : 'bg-red-400 text-white hover:bg-red-500',
                    ].join(' ')}
                  >
                    {isUpdating ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : isOccupied ? (
                      /* Currently occupied → action is to UNLOCK / free it */
                      <Unlock size={15} strokeWidth={2.5} />
                    ) : (
                      /* Currently free → action is to LOCK / mark occupied */
                      <Lock size={15} strokeWidth={2.5} />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StatCard({
  label, value, color, icon,
}: { label: string; value: string | number; color: string; icon: React.ReactNode }) {
  const colors: Record<string, string> = {
    gray: 'bg-gray-50 border-gray-200',
    green: 'bg-emerald-50 border-emerald-200',
    red: 'bg-red-50 border-red-200',
    orange: 'bg-orange-50 border-orange-200',
  };
  const textColors: Record<string, string> = {
    gray: 'text-gray-800',
    green: 'text-emerald-700',
    red: 'text-red-700',
    orange: 'text-orange-700',
  };
  return (
    <div className={`rounded-2xl border-2 p-4 ${colors[color] || colors.gray}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="p-2 bg-white/70 rounded-xl shadow-sm">{icon}</div>
      </div>
      <p className={`text-[10px] font-bold uppercase tracking-wider mb-0.5 ${textColors[color] || textColors.gray}`}>{label}</p>
      <p className={`text-3xl font-black ${textColors[color] || textColors.gray}`}>{value}</p>
    </div>
  );
}