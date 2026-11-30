import { useState, useEffect, useCallback } from 'react';
import { Calendar, Printer, ShoppingCart, Loader2, Search, History, X, CheckCircle, Filter } from 'lucide-react';
import { getOrderHistory, getOrderDetails, type OrderHistoryResponse } from '../../shared/api/cashier';
import {
  usePrinterSetup,
  printViaIPC,
  thermalStyles,
  PrinterSettingsPanel,
} from '../../shared/utils/printReceipt';

function ReceiptModal({ order, isOpen, onClose }: { order: any; isOpen: boolean; onClose: () => void }) {
    // Hooks must be called before any early return
    const { printers, printerSettings, setPrinterSettings } = usePrinterSetup();

    if (!isOpen || !order) return null;

    const handlePrint = async () => {
        const itemsHtml = (order.items || []).map((item: any) => {
                let name = 'Article';
                let price = '0.00';
                let qty = 1;
                let size = '';

                if (typeof item === 'string') {
                    name = item;
                } else if (item && typeof item === 'object') {
                    name = item.name || item.item?.name || 'Article';
                    qty = Number(item.quantity || 1);
                    let unitPrice = 0;
                    if (item.price !== undefined && item.price !== null) {
                        unitPrice = Number(item.price);
                    } else if (item.item?.price !== undefined) {
                        unitPrice = Number(item.item.price);
                    }
                    const totalPrice = unitPrice * qty;
                    price = totalPrice.toFixed(2);
                    if (item.size) {
                        size = typeof item.size === 'string'
                            ? `<br/><small>(${item.size})</small>`
                            : item.size.size
                                ? `<br/><small>(${item.size.size})</small>`
                                : '';
                    }

                    if (item.extras && Array.isArray(item.extras) && item.extras.length > 0) {
                        item.extras.forEach((e: any) => {
                            const extraUnitPrice = Number(e.price || 0);
                            const extraTotalPrice = (extraUnitPrice * qty).toFixed(2);
                            size += `<br/><small style="color:#d97706">  + ${e.name}: ${extraTotalPrice} DA</small>`;
                        });
                    }
                }

                return `
                <tr>
                    <td class="qty">${qty}</td>
                    <td class="item">${name}${size}</td>
                    <td class="price">${price} DA</td>
                </tr>
             `;
            }).join('');

            const customerName = order.loyalCustomer?.name || order.customer || '';
            const customerInfo = customerName ? `<p><strong>Client:</strong> ${customerName}</p>` : '';
            const phoneInfo = order.phone ? `<p><strong>Téléphone:</strong> ${order.phone}</p>` : '';
            const loyalCustomerInfo = order.loyalCustomer ? `
        <p><strong>⭐ Client Fidèle:</strong> ${order.loyalCustomer.name}</p>
        <p><strong>Carte Fidélité:</strong> ${order.loyalCustomer.loyaltyCardNumber || order.loyalCustomer.loyalty_card_number || 'N/A'}</p>
      ` : '';
            const addressInfo = order.address ? `<p><strong>Adresse:</strong> ${order.address}</p>` : '';
            const tableInfo = order.is_imported ? '<p><strong>Source:</strong> Commande Importée</p>' : (order.tableNumber || order.table?.number || order.table) ? `<p><strong>Table:</strong> ${order.tableNumber || order.table?.number || order.table}</p>` : '';
            const typeInfo = order.order_type || order.orderType ? `<p><strong>Type:</strong> ${(order.order_type || order.orderType).charAt(0).toUpperCase() + (order.order_type || order.orderType).slice(1)}</p>` : '';
            const notesHtml = order.notes ? `<div class="notes"><strong>NOTE:</strong> ${order.notes}</div>` : '';

            const html = `
        <html>
          <head>
            <title>Recu #${order.id}</title>
            <style>${thermalStyles(printerSettings.paperWidth)}</style>
          </head>
          <body>
            <div class="header"><h1 class="title">RESTAURANT</h1><p class="subtitle">Reçu / Ticket</p></div>
            <div class="info">
                <p><strong>Commande:</strong> ${order.id}</p>
                <p><strong>Date:</strong> ${new Date(order.created_at || Date.now()).toLocaleString('fr-FR')}</p>
                ${customerInfo}${phoneInfo}${loyalCustomerInfo}${addressInfo}${tableInfo}${typeInfo}
            </div>
            ${notesHtml}
            <table><thead><tr><th class="qty">Qté</th><th class="item">Article</th><th class="price">Prix</th></tr></thead><tbody>${itemsHtml}</tbody></table>
            <div class="totals">
                ${(() => {
                  const itemsArray = order.items || [];
                  const computedSubtotal = itemsArray.reduce((s: number, it: any) => {
                    if (typeof it === 'string') return s;
                    const unitPrice = Number(it.price || it.item?.price || 0);
                    const qty = Number(it.quantity || 1);
                    const extrasSum = (it.extras && Array.isArray(it.extras))
                      ? it.extras.reduce((es: number, e: any) => es + Number(e.price || 0), 0)
                      : 0;
                    return s + (unitPrice + extrasSum) * qty;
                  }, 0);
                  const subtotalToShow = Number(order.subtotal || computedSubtotal);
                  const livraison = Number(order.tax_amount || 0);
                  const correctTotal = subtotalToShow + livraison;
                  return `
                    <div class="row"><span>Sous-total</span><span>${subtotalToShow.toFixed(2)} DA</span></div>
                    ${livraison > 0 ? '<div class="row"><span>🚚 Livraison</span><span>' + livraison.toFixed(2) + ' DA</span></div>' : ''}
                    <div class="row grand-total"><span>TOTAL</span><span>${correctTotal.toFixed(2)} DA</span></div>
                  `;
                })()}
            </div>
            <div class="footer"><p>Merci pour votre visite !</p><p>À bientôt !</p></div>
          </body>
        </html>
      `;
            await printViaIPC(html, printerSettings);
    };

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full overflow-hidden border-2 border-blue-100 animate-in zoom-in duration-200">
                <div className="bg-gradient-to-br from-blue-50 via-indigo-50 to-blue-100 p-8 text-center relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-200/30 rounded-full -translate-y-16 translate-x-16 blur-3xl"></div>
                    <div className="absolute bottom-0 left-0 w-32 h-32 bg-indigo-200/30 rounded-full translate-y-16 -translate-x-16 blur-3xl"></div>
                    <div className="w-20 h-20 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-2xl shadow-blue-500/40">
                        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center">
                            <Printer className="w-9 h-9 text-blue-500" strokeWidth={2.5} />
                        </div>
                    </div>
                    <h3 className="text-2xl font-bold text-gray-800 mb-1">Imprimer le Reçu</h3>
                    <p className="text-blue-700 font-medium text-sm">Commande #{order.id}</p>
                </div>
                <div className="p-6 space-y-3">
                    {/* Printer settings */}
                    <PrinterSettingsPanel
                        settings={printerSettings}
                        setSettings={setPrinterSettings}
                        printers={printers}
                    />
                    <button
                        onClick={handlePrint}
                        className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-4 rounded-2xl flex items-center justify-center gap-3 hover:from-blue-700 hover:to-indigo-700 transition-all font-bold shadow-xl shadow-blue-500/30 hover:-translate-y-0.5 active:translate-y-0 group"
                    >
                        <div className="p-1.5 bg-white/20 rounded-lg group-hover:bg-white/30 transition-all">
                            <Printer size={18} strokeWidth={2.5} />
                        </div>
                        <span className="text-lg">Imprimer le Reçu</span>
                    </button>
                    <button
                        onClick={onClose}
                        className="w-full bg-gray-100 text-gray-700 py-4 rounded-2xl hover:bg-gray-200 transition-all font-semibold text-lg border-2 border-gray-200 hover:border-gray-300"
                    >
                        Fermer
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function OrdersHistory() {
    const today = new Date();
    const fmtDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

    type Preset = 'today' | '7days' | 'month' | 'custom';
    const [preset, setPreset] = useState<Preset>('7days');
    const [customFrom, setCustomFrom] = useState(fmtDate(new Date(today.getTime() - 6*86400000)));
    const [customTo, setCustomTo] = useState(fmtDate(today));
    const [history, setHistory] = useState<OrderHistoryResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [receiptOrder, setReceiptOrder] = useState<any>(null);

    // Compute year/month/day params from preset
    const getParams = () => {
        if (preset === 'today') {
            return { year: String(today.getFullYear()), month: String(today.getMonth()+1), day: String(today.getDate()) };
        }
        if (preset === 'month') {
            return { year: String(today.getFullYear()), month: String(today.getMonth()+1), day: '' };
        }
        if (preset === '7days') {
            // No single-day filter — pass just year+month for broad range, server will return recent
            return { year: String(today.getFullYear()), month: String(today.getMonth()+1), day: '' };
        }
        // custom: pass fromDate year/month only (API only supports y/m/d)
        const [cy, cm] = customFrom.split('-');
        return { year: cy, month: String(Number(cm)), day: '' };
    };

    // year
    const [year, setYear] = useState(String(today.getFullYear()));
    const [month, setMonth] = useState(String(today.getMonth() + 1));
    const [day, setDay] = useState('');

    const fetchHistory = useCallback(async () => {
        setLoading(true);
        try {
            const p = getParams();
            const data = await getOrderHistory(p.year, p.month, p.day);
            setHistory(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [preset, customFrom, customTo]);

    // Re-fetch when preset or custom range changes
    useEffect(() => { fetchHistory(); }, [fetchHistory]);

    // Also support old direct year/month/day for backward compat (unused now)
    const _year = year; const _month = month; const _day = day;
    void _year; void _month; void _day;

    const handlePrintRequest = async (orderType: 'online' | 'offline', orderId: number) => {
        try {
            const order = await getOrderDetails(orderType, orderId);
            setReceiptOrder(order);
        } catch (e) {
            alert('Échec du chargement des détails de la commande pour l\'impression');
        }
    };

    const totalOrders = (history?.online_orders?.length || 0) + (history?.offline_orders?.length || 0);

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-orange-50/20 p-4 sm:p-6 lg:p-8">
            {/* Header */}
            <div className="mb-8">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-3 mb-1">
                            <div className="p-2.5 bg-orange-100 rounded-xl">
                                <History className="w-6 h-6 text-orange-600" strokeWidth={2.5} />
                            </div>
                            <h2 className="text-3xl lg:text-4xl font-bold text-gray-800 tracking-tight">Historique des Commandes</h2>
                        </div>
                        <p className="text-gray-500 font-medium mt-1 ml-14">
                            {totalOrders} commande{totalOrders !== 1 ? 's' : ''} pour cette période
                        </p>
                    </div>
                </div>
            </div>

            {/* Date Filter Card — preset-based */}
            <div className="bg-white rounded-2xl shadow-sm border-2 border-gray-100 p-5 mb-8">
                <div className="flex items-center gap-2 mb-4">
                    <div className="p-1.5 bg-orange-50 rounded-lg"><Filter size={14} className="text-orange-600" strokeWidth={2.5} /></div>
                    <span className="text-sm font-bold text-gray-700">Période</span>
                </div>
                {/* Preset chips */}
                <div className="flex flex-wrap gap-2 mb-4">
                    {([['today','Aujourd\'hui'],['7days','7 derniers jours'],['month','Ce mois'],['custom','Personnalisé']] as [typeof preset, string][]).map(([p, label]) => (
                        <button
                            key={p}
                            onClick={() => setPreset(p)}
                            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                                preset === p
                                    ? 'bg-orange-500 text-white shadow-md shadow-orange-400/30'
                                    : 'bg-gray-100 text-gray-600 hover:bg-orange-50 hover:text-orange-600'
                            }`}
                        >
                            {label}
                        </button>
                    ))}
                </div>
                {/* Custom date inputs — only shown when preset === 'custom' */}
                {preset === 'custom' && (
                    <div className="flex flex-wrap gap-3 items-end">
                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Du</label>
                            <input type="date" value={customFrom} onChange={e => setCustomFrom(e.target.value)}
                                className="px-3 py-2 border-2 border-gray-100 rounded-xl focus:border-orange-300 outline-none bg-gray-50 font-semibold text-gray-700 text-sm" />
                        </div>
                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Au</label>
                            <input type="date" value={customTo} onChange={e => setCustomTo(e.target.value)}
                                className="px-3 py-2 border-2 border-gray-100 rounded-xl focus:border-orange-300 outline-none bg-gray-50 font-semibold text-gray-700 text-sm" />
                        </div>
                        <button
                            onClick={fetchHistory}
                            className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-xl font-bold transition-all shadow-md shadow-orange-400/30"
                        >
                            <Search size={15} />Filtrer
                        </button>
                    </div>
                )}
            </div>

            {loading ? (
                <div className="flex items-center justify-center py-24">
                    <div className="text-center">
                        <Loader2 className="animate-spin text-orange-500 w-12 h-12 mx-auto mb-4" />
                        <p className="text-gray-500 font-medium">Chargement de l'historique...</p>
                    </div>
                </div>
            ) : (
                <div className="space-y-8">
                    {/* Online Orders */}
                    {history?.online_orders && history.online_orders.length > 0 && (
                        <div>
                            <div className="flex items-center gap-3 mb-4">
                                <div className="p-2 bg-blue-100 rounded-lg">
                                    <ShoppingCart className="w-5 h-5 text-blue-600" />
                                </div>
                                <h3 className="text-2xl font-bold text-gray-800">
                                    Commandes en Ligne ({history.online_orders.length})
                                </h3>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {history.online_orders.map((order: any) => (
                                    <OrderCard key={order.id} order={order} type="online" onPrint={() => handlePrintRequest('online', order.id)} />
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Offline Orders */}
                    {history?.offline_orders && history.offline_orders.length > 0 && (
                        <div>
                            <div className="flex items-center gap-3 mb-4">
                                <div className="p-2 bg-amber-100 rounded-lg">
                                    <ShoppingCart className="w-5 h-5 text-amber-600" />
                                </div>
                                <h3 className="text-2xl font-bold text-gray-800">
                                    Commandes sur Place ({history.offline_orders.length})
                                </h3>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {history.offline_orders.map((order: any) => (
                                    <OrderCard key={order.id} order={order} type="offline" onPrint={() => handlePrintRequest('offline', order.id)} />
                                ))}
                            </div>
                        </div>
                    )}

                    {(!history?.online_orders?.length && !history?.offline_orders?.length) && (
                        <div className="bg-white rounded-3xl shadow-lg p-16 text-center border-2 border-dashed border-gray-200">
                            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                                <Calendar className="w-10 h-10 text-gray-400" />
                            </div>
                            <h3 className="text-2xl font-bold text-gray-800 mb-3">Aucune commande trouvée</h3>
                            <p className="text-gray-500 font-medium">Aucune commande pour cette période sélectionnée.</p>
                        </div>
                    )}
                </div>
            )}

            <ReceiptModal order={receiptOrder} isOpen={!!receiptOrder} onClose={() => setReceiptOrder(null)} />
        </div>
    );
}

function OrderCard({ order, type, onPrint }: { order: any, type: 'online' | 'offline', onPrint: () => void }) {
    const isCompleted = order.status === 'Served' || order.status === 'Delivered';
    const timeStr = new Date(order.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

    return (
        <div className={`bg-white rounded-2xl shadow-lg border-2 transition-all hover:shadow-xl p-5 ${
            type === 'online' ? 'border-gray-100 hover:border-blue-200' : 'border-gray-100 hover:border-amber-200'
        }`}>
            {/* Header */}
            <div className="flex items-start justify-between mb-3">
                <div>
                    <h4 className="text-lg font-bold text-gray-800">#{order.id}</h4>
                    <p className="text-sm text-gray-500 font-medium">{timeStr}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${
                    isCompleted
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                }`}>
                    {isCompleted ? <span className="flex items-center gap-1"><CheckCircle size={10} /> {order.status}</span> : order.status}
                </span>
            </div>

            {/* Info */}
            <div className="mb-3">
                {type === 'online' ? (
                    <p className="text-sm font-semibold text-gray-700">{order.customer || 'Client Inconnu'}</p>
                ) : (
                    <p className="text-sm font-semibold text-gray-700">
                        {order.is_imported ? '📦 Commande Importée' : `🪑 Table ${order.table?.number || order.table_id}`}
                    </p>
                )}
            </div>

            {/* Price */}
            <div className="bg-orange-50 rounded-xl p-3 mb-4 border border-orange-100">
                <p className="text-xl font-black text-orange-600">{Number(order.total).toFixed(2)} DA</p>
            </div>

            {/* Print Button */}
            <button
                onClick={onPrint}
                className={`w-full flex items-center justify-center gap-2 py-3 rounded-2xl font-bold transition-all hover:-translate-y-0.5 active:translate-y-0 ${
                    type === 'online'
                        ? 'bg-blue-50 text-blue-700 border-2 border-blue-200 hover:bg-blue-100 hover:border-blue-300'
                        : 'bg-amber-50 text-amber-700 border-2 border-amber-200 hover:bg-amber-100 hover:border-amber-300'
                }`}
            >
                <Printer size={16} /> Imprimer le Ticket
            </button>

            {/* Dismiss unused icon warning */}
            <span className="hidden"><X size={0} /><Search size={0} /></span>
        </div>
    );
}