import { Routes, Route } from 'react-router-dom';
import { useState } from 'react';
import TablesStatus from './pages/TablesStatus';
import PendingOrders from './pages/PendingOrders';
import ManualOrderEntry from './pages/ManualOrderEntry';
import ManualOnlineOrder from './pages/ManualOnlineOrder';
import OrdersHistory from './pages/OrdersHistory';
import NotificationsList from './pages/NotificationsList';
import CashierSidebar from '../shared/components/CashierSidebar';
import { PendingOrdersProvider } from '../shared/context/PendingOrdersContext';

export default function CashierApp() {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  return (
    <PendingOrdersProvider>
      <div className="flex min-h-screen bg-gradient-to-br from-gray-50 via-white to-orange-50/30">
        <CashierSidebar
          isMobileOpen={isMobileSidebarOpen}
          onMobileClose={() => setIsMobileSidebarOpen(false)}
          onMobileOpen={() => setIsMobileSidebarOpen(true)}
        />
        {/* pt-14 compensates for the fixed mobile top bar */}
        <main className="flex-1 w-full pt-14 md:pt-0 min-w-0 overflow-x-hidden">
          <Routes>
            <Route path="/" element={<TablesStatus />} />
            <Route path="/tables" element={<TablesStatus />} />
            <Route path="/orders" element={<PendingOrders />} />
            <Route path="/create-order" element={<ManualOrderEntry />} />
            <Route path="/manual-online-order" element={<ManualOnlineOrder />} />
            <Route path="/history" element={<OrdersHistory />} />
            <Route path="/notifications" element={<NotificationsList />} />
          </Routes>
        </main>
      </div>
    </PendingOrdersProvider>
  );
}
