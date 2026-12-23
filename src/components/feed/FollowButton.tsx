import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';

/** Seguir desde una lista. Para dejar de seguir se entra al perfil. */
export function FollowButton({ userId, name }: { userId: string; name: string }) {
    const { session } = useAuth();
    const toast = useToast();
    const [state, setState] = useState<'idle' | 'saving' | 'following'>('idle');

    const follow = async () => {
        if (!session?.access_token) return;
        setState('saving');
        try {
            await api('/follows', { method: 'POST', token: session.access_token, body: JSON.stringify({ following_id: userId }) });
            setState('following');
        } catch (e) {
            setState('idle');
            toast.error(e instanceof Error ? e.message : 'No se pudo seguir a esta persona');
        }
    };

    return (
        <Button
            size="sm"
            variant={state === 'following' ? 'outline' : 'default'}
            disabled={state !== 'idle'}
            onClick={follow}
            aria-label={state === 'following' ? `Ya sigues a ${name}` : `Seguir a ${name}`}
        >
            {state === 'following' ? 'Siguiendo' : 'Seguir'}
        </Button>
    );
}
