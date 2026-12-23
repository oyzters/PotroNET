import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';
import type { Publication } from '@/types/feed';

const BURST_MS = 700;

/** Me gusta de una publicación. `like` solo da (doble toque); `toggle` da y quita. */
export function useLike(publication: Publication) {
    const { session } = useAuth();
    const toast = useToast();
    const token = session?.access_token;
    const [liked, setLiked] = useState(!!publication.user_liked);
    const [likes, setLikes] = useState(publication.likes_count);
    const [saving, setSaving] = useState(false);
    const [burst, setBurst] = useState(false);

    const toggle = async () => {
        if (!token || saving) return;
        const next = !liked;
        setSaving(true);
        setLiked(next);
        setLikes(n => n + (next ? 1 : -1));
        try {
            await api(`/publications/${publication.id}/likes`, { method: 'POST', token });
        } catch {
            setLiked(!next);
            setLikes(n => n + (next ? -1 : 1));
            toast.error('No se pudo guardar tu me gusta');
        } finally {
            setSaving(false);
        }
    };

    const like = () => {
        setBurst(true);
        setTimeout(() => setBurst(false), BURST_MS);
        if (!liked) void toggle();
    };

    return { liked, likes, toggle, like, burst };
}
