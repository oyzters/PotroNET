import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useInboxEvent, useUnread } from '@/contexts/UnreadContext';
import { api, ApiError } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { uploadMedia } from '@/lib/upload';
import type { ConversationDetail, Message } from '@/types/messages';

const TYPING_VISIBLE_MS = 3500;
const TYPING_EVERY_MS = 2000;

type Status = 'loading' | 'ready' | 'error' | 'missing';
interface Outgoing { text?: string; file?: File; reply: Message['reply'] }

export function useConversation(partnerId: string) {
    const { session, user } = useAuth();
    const { refresh } = useUnread();
    const token = session?.access_token;
    const userId = user?.id;
    const [detail, setDetail] = useState<Omit<ConversationDetail, 'messages'> | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [status, setStatus] = useState<Status>('loading');
    const [loadingOlder, setLoadingOlder] = useState(false);
    const [olderFailed, setOlderFailed] = useState(false);
    const [typing, setTyping] = useState(false);
    const outbox = useRef(new Map<string, Outgoing>());
    const tokenRef = useRef(token);
    useEffect(() => { tokenRef.current = token; }, [token]);

    /** Trae lo más reciente y lo une a lo que ya se ve. */
    const sync = useCallback(async () => {
        try {
            const { messages: latest, ...rest } = await api<ConversationDetail>(`/messages/${partnerId}`, { token: tokenRef.current });
            setMessages(prev => {
                const ids = new Set(latest.map(m => m.id));
                const from = latest[0]?.created_at ?? '';
                const older = prev.filter(m => !m.pending && !ids.has(m.id) && m.created_at < from);
                return [...older, ...latest, ...prev.filter(m => m.pending)];
            });
            // Al refrescar, si hay más viejos ya lo sabe la primera carga
            setDetail(prev => prev ? { ...rest, has_more: prev.has_more } : rest);
            setStatus('ready');
            refresh();
        } catch (e) {
            setStatus(prev => prev === 'ready' ? prev : e instanceof ApiError && (e.status === 404 || e.status === 400) ? 'missing' : 'error');
        }
    }, [partnerId, refresh]);

    const signedIn = !!token;
    useEffect(() => { if (signedIn) void sync(); }, [signedIn, sync]);

    useInboxEvent(event => {
        if (event.kind === 'notification' || event.partnerId !== partnerId) return;
        if (event.kind === 'read') setMessages(prev => prev.map(m => m.sender_id === userId && !m.pending ? { ...m, is_read: true } : m));
        else { setTyping(false); if (document.visibilityState === 'visible') void sync(); }
    });

    // Al volver a la pestaña se marca leído lo que llegó mientras tanto
    useEffect(() => {
        const onVisible = () => { if (document.visibilityState === 'visible') void sync(); };
        document.addEventListener('visibilitychange', onVisible);
        return () => document.removeEventListener('visibilitychange', onVisible);
    }, [sync]);

    // «Escribiendo»: ambas personas usan el mismo canal, por eso los ids van ordenados
    const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
    const lastTyping = useRef(0);
    useEffect(() => {
        if (!userId) return;
        let timer: ReturnType<typeof setTimeout>;
        const channel = supabase.channel(`typing:${[userId, partnerId].sort().join(':')}`)
            .on('broadcast', { event: 'typing' }, ({ payload }) => {
                if (payload?.userId !== partnerId) return;
                setTyping(true);
                clearTimeout(timer);
                timer = setTimeout(() => setTyping(false), TYPING_VISIBLE_MS);
            })
            .subscribe();
        channelRef.current = channel;
        return () => { clearTimeout(timer); channelRef.current = null; void supabase.removeChannel(channel); };
    }, [userId, partnerId]);

    const notifyTyping = useCallback(() => {
        if (Date.now() - lastTyping.current < TYPING_EVERY_MS) return;
        lastTyping.current = Date.now();
        void channelRef.current?.send({ type: 'broadcast', event: 'typing', payload: { userId } });
    }, [userId]);

    const loadOlder = useCallback(async () => {
        const oldest = messages.find(m => !m.pending);
        if (!oldest || loadingOlder || !detail?.has_more) return;
        setLoadingOlder(true);
        setOlderFailed(false);
        try {
            const data = await api<ConversationDetail>(`/messages/${partnerId}?before=${encodeURIComponent(oldest.created_at)}`, { token: tokenRef.current });
            setMessages(prev => [...data.messages, ...prev]);
            setDetail(prev => prev && { ...prev, has_more: data.has_more });
        } catch {
            setOlderFailed(true);
        } finally {
            setLoadingOlder(false);
        }
    }, [messages, loadingOlder, detail?.has_more, partnerId]);

    /** Devuelve el error, o null si se envió. */
    const deliver = useCallback(async (id: string): Promise<string | null> => {
        const outgoing = outbox.current.get(id);
        if (!outgoing || !tokenRef.current) return null;
        setMessages(prev => prev.map(m => m.id === id ? { ...m, pending: 'sending' } : m));
        try {
            const media = outgoing.file ? await uploadMedia(outgoing.file, { token: tokenRef.current, folder: 'messages' }) : null;
            const { message } = await api<{ message: Message }>('/messages', {
                method: 'POST',
                token: tokenRef.current,
                body: JSON.stringify({ receiver_id: partnerId, ...(media ? { media_key: media.key } : { content: outgoing.text }), reply_to: outgoing.reply?.id }),
            });
            outbox.current.delete(id);
            // Puede que una recarga ya lo haya traído
            setMessages(prev => [...prev.filter(m => m.id !== id && m.id !== message.id), message].sort((a, b) => Number(!!a.pending) - Number(!!b.pending) || a.created_at.localeCompare(b.created_at)));
            setDetail(prev => prev && { ...prev, is_request: false });
            return null;
        } catch (e) {
            setMessages(prev => prev.map(m => m.id === id ? { ...m, pending: 'failed' } : m));
            return e instanceof Error ? e.message : 'No se pudo enviar el mensaje';
        }
    }, [partnerId]);

    const send = useCallback((outgoing: Outgoing) => {
        if (!userId) return Promise.resolve(null);
        const id = crypto.randomUUID();
        outbox.current.set(id, outgoing);
        const { file } = outgoing;
        setMessages(prev => [...prev, {
            id, sender_id: userId, content: outgoing.text ?? '', reply: outgoing.reply, is_read: false, created_at: new Date().toISOString(), pending: 'sending',
            media: file ? { type: file.type.startsWith('video/') ? 'video' : 'image', url: URL.createObjectURL(file) } : null,
        }]);
        return deliver(id);
    }, [userId, deliver]);

    const discard = useCallback((id: string) => {
        outbox.current.delete(id);
        setMessages(prev => prev.filter(m => m.id !== id));
    }, []);

    return { detail, messages, status, typing, loadingOlder, olderFailed, loadOlder, retryLoad: sync, send, retry: deliver, discard, notifyTyping };
}
