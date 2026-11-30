import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { getPendingOrders } from '../api/cashier';

interface PendingOrdersContextType {
  pendingCount: number;
  refreshPendingCount: () => void;
}

const PendingOrdersContext = createContext<PendingOrdersContextType>({
  pendingCount: 0,
  refreshPendingCount: () => {},
});

export function PendingOrdersProvider({ children }: { children: ReactNode }) {
  const [pendingCount, setPendingCount] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const data = await getPendingOrders();
      setPendingCount(data.total_pending ?? 0);
    } catch {
      // silently fail – sidebar badge is best-effort
    }
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 5000);
    return () => clearInterval(id);
  }, [refresh]);

  return (
    <PendingOrdersContext.Provider value={{ pendingCount, refreshPendingCount: refresh }}>
      {children}
    </PendingOrdersContext.Provider>
  );
}

export function usePendingOrdersCount() {
  return useContext(PendingOrdersContext);
}
