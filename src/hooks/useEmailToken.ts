import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '@/lib/supabase';

// El enlace del correo sirve una sola vez: se guarda la promesa para no gastarlo
// dos veces si React vuelve a montar la pantalla.
const redemptions = new Map<string, Promise<boolean>>();

function redeem(token: string, type: 'signup' | 'recovery') {
    let result = redemptions.get(token);
    if (!result) {
        result = supabase.auth.verifyOtp({ token_hash: token, type }).then(({ error }) => !error, () => false);
        redemptions.set(token, result);
    }
    return result;
}

/** Canjea el `?token=` del correo y dice en qué va. */
export function useEmailToken(type: 'signup' | 'recovery') {
    const [params] = useSearchParams();
    const token = params.get('token');
    const [status, setStatus] = useState<'loading' | 'valid' | 'invalid'>(token ? 'loading' : 'invalid');

    useEffect(() => {
        if (!token) return;
        let active = true;
        redeem(token, type).then(ok => { if (active) setStatus(ok ? 'valid' : 'invalid'); });
        return () => { active = false; };
    }, [token, type]);

    return status;
}
