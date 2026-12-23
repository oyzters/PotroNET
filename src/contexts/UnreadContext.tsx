import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { supabase } from '@/lib/supabase';

interface UnreadCounts { messages: number; notifications: number }

/** Lo que llega en vivo: un mensaje, que leyeron el mío, o un aviso. */
export type InboxEvent =
    | { kind: 'message' | 'read'; partnerId: string }
    | { kind: 'notification' };

interface UnreadContextType extends UnreadCounts {
    refresh: () => void;
    subscribe: (listener: (event: InboxEvent) => void) => () => void;
}

// Respaldo por si se corta la conexión en vivo
const POLL_MS = 60_000;
const EMPTY: UnreadCounts = { messages: 0, notifications: 0 };
const UnreadContext = createContext<UnreadContextType>({ ...EMPTY, refresh: () => {}, subscribe: () => () => {} });

/** Contadores de la navegación y un solo canal en vivo para mensajes y avisos. */
export function UnreadProvider({ children }: { children: ReactNode }) {
    const { session, user } = useAuth();
    const token = session?.access_token;
    const userId = user?.id;
    const [counts, setCounts] = useState<UnreadCounts>(EMPTY);
    const listeners = useRef(new Set<(event: InboxEvent) => void>());

    const refresh = useCallback(() => {
        if (!token || document.visibilityState === 'hidden') return;
        api<UnreadCounts>('/unread', { token }).then(setCounts).catch(() => { /* se reintenta en el siguiente ciclo */ });
    }, [token]);
    const refreshRef = useRef(refresh);
    useEffect(() => { refreshRef.current = refresh; }, [refresh]);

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

    useEffect(() => {
        if (!userId) return;
        const emit = (event: InboxEvent) => {
            listeners.current.forEach(listener => listener(event));
            if (event.kind !== 'read') refreshRef.current();
        };
        const channel = supabase.channel(`inbox:${userId}`)
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `receiver_id=eq.${userId}` },
                ({ new: row }) => emit({ kind: 'message', partnerId: row.sender_id }))
            .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages', filter: `sender_id=eq.${userId}` },
                ({ new: row }) => emit({ kind: 'read', partnerId: row.receiver_id }))
            .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
                ({ eventType }) => { if (eventType !== 'DELETE') emit({ kind: 'notification' }); })
            .subscribe();
        return () => { void supabase.removeChannel(channel); };
    }, [userId]);

    const subscribe = useCallback((listener: (event: InboxEvent) => void) => {
        listeners.current.add(listener);
        return () => { listeners.current.delete(listener); };
    }, []);

    const value = useMemo(() => ({ ...(token ? counts : EMPTY), refresh, subscribe }), [counts, token, refresh, subscribe]);
    return <UnreadContext.Provider value={value}>{children}</UnreadContext.Provider>;
}

export function useUnread() {
    return useContext(UnreadContext);
}

/** Avisa cada vez que llega algo en vivo. */
export function useInboxEvent(listener: (event: InboxEvent) => void) {
    const { subscribe } = useUnread();
    const ref = useRef(listener);
    useEffect(() => { ref.current = listener; }, [listener]);
    useEffect(() => subscribe(event => ref.current(event)), [subscribe]);
}
