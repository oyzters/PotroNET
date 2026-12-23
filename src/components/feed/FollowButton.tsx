import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';

/** Seguir y dejar de seguir desde una lista. */
export function FollowButton({ userId, name, initial = false }: { userId: string; name: string; initial?: boolean }) {
    const { session } = useAuth();
    const toast = useToast();
    const [following, setFollowing] = useState(initial);
    const [saving, setSaving] = useState(false);

    const toggle = async () => {
        const token = session?.access_token;
        const next = !following;
        setFollowing(next);
        setSaving(true);
        try {
            await (next
                ? api('/follows', { method: 'POST', token, body: JSON.stringify({ following_id: userId }) })
                : api(`/follows/${userId}`, { method: 'DELETE', token }));
        } catch (e) {
            setFollowing(!next);
            toast.error(e instanceof Error ? e.message : 'No se pudo guardar. Inténtalo de nuevo.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <Button size="sm" variant={following ? 'outline' : 'default'} disabled={saving} onClick={toggle} aria-label={following ? `Dejar de seguir a ${name}` : `Seguir a ${name}`}>
            {following ? 'Siguiendo' : 'Seguir'}
        </Button>
    );
}
