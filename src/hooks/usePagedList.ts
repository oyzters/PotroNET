import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';

interface Response { pagination: { total: number; totalPages: number }; [key: string]: unknown }
interface Loaded<T> { endpoint: string; items: T[]; page: number; total: number; totalPages: number }

const withPage = (endpoint: string, page: number) => `${endpoint}${endpoint.includes('?') ? '&' : '?'}page=${page}`;

/** Lista de la API que se va completando con «Ver más». Al cambiar los filtros conserva lo anterior hasta tener lo nuevo. */
export function usePagedList<T extends { id: string }>(endpoint: string, key: string) {
    const { session } = useAuth();
    const toast = useToast();
    const token = session?.access_token;
    const [loaded, setLoaded] = useState<Loaded<T> | null>(null);
    const [failedEndpoint, setFailedEndpoint] = useState<string | null>(null);
    const [loadingMore, setLoadingMore] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (!token) return;
        let active = true;
        api<Response>(withPage(endpoint, 1), { token })
            .then(data => {
                if (!active) return;
                setLoaded({ endpoint, items: data[key] as T[], page: 1, ...data.pagination });
                setFailedEndpoint(null);
            })
            .catch(() => { if (active) setFailedEndpoint(endpoint); });
        return () => { active = false; };
    }, [endpoint, key, token, attempt]);

    const loadMore = async () => {
        if (!loaded || loadingMore) return;
        setLoadingMore(true);
        try {
            const data = await api<Response>(withPage(loaded.endpoint, loaded.page + 1), { token });
            setLoaded(prev => {
                if (prev?.endpoint !== loaded.endpoint) return prev;
                const seen = new Set(prev.items.map(item => item.id));
                return { ...prev, ...data.pagination, page: loaded.page + 1, items: [...prev.items, ...(data[key] as T[]).filter(item => !seen.has(item.id))] };
            });
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'No se pudo cargar más');
        } finally {
            setLoadingMore(false);
        }
    };

    const reload = useCallback(() => { setFailedEndpoint(null); setAttempt(n => n + 1); }, []);
    const update = useCallback((id: string, change: Partial<T>) => setLoaded(prev => prev && { ...prev, items: prev.items.map(item => item.id === id ? { ...item, ...change } : item) }), []);
    const remove = useCallback((id: string) => setLoaded(prev => prev && { ...prev, total: Math.max(0, prev.total - 1), items: prev.items.filter(item => item.id !== id) }), []);
    const prepend = useCallback((item: T) => setLoaded(prev => prev && { ...prev, total: prev.total + 1, items: [item, ...prev.items] }), []);

    return {
        items: loaded?.items ?? null,
        total: loaded?.total ?? null,
        hasMore: !!loaded && loaded.page < loaded.totalPages,
        /** Lo que se ve es de los filtros anteriores. */
        stale: !!loaded && loaded.endpoint !== endpoint,
        failed: failedEndpoint === endpoint,
        loadingMore, loadMore, reload, update, remove, prepend,
    };
}

export type PagedListState<T extends { id: string }> = ReturnType<typeof usePagedList<T>>;
