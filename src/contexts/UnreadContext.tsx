import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';

interface UnreadCounts { messages: number; notifications: number }
interface UnreadContextType extends UnreadCounts { refresh: () => void }

const POLL_MS = 30_000;
const EMPTY: UnreadCounts = { messages: 0, notifications: 0 };
const UnreadContext = createContext<UnreadContextType>({ ...EMPTY, refresh: () => {} });

/** Una sola consulta periódica para todos los contadores de la navegación. */
export function UnreadProvider({ children }: { children: ReactNode }) {
    const { session } = useAuth();
    const token = session?.access_token;
    const [counts, setCounts] = useState<UnreadCounts>(EMPTY);

    const refresh = useCallback(() => {
        if (!token || document.visibilityState === 'hidden') return;
        api<UnreadCounts>('/unread', { token }).then(setCounts).catch(() => { /* se reintenta en el siguiente ciclo */ });
    }, [token]);

    useEffect(() => {
        if (!token) return;
        refresh();
        const interval = setInterval(refresh, POLL_MS);
        document.addEventListener('visibilitychange', refresh);
        return () => {
            clearInterval(interval);
            document.removeEventListener('visibilitychange', refresh);
        };
    }, [token, refresh]);

    const value = useMemo(() => ({ ...(token ? counts : EMPTY), refresh }), [counts, token, refresh]);
    return <UnreadContext.Provider value={value}>{children}</UnreadContext.Provider>;
}

export function useUnread() {
    return useContext(UnreadContext);
}
