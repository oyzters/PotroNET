import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export interface Career { id: string; name: string }

let cached: Career[] | null = null;

/** Catálogo de carreras; se pide una sola vez. */
export function useCareers(): Career[] {
    const [careers, setCareers] = useState(cached ?? []);
    useEffect(() => {
        if (cached) return;
        let active = true;
        api<{ careers: Career[] }>('/careers')
            .then(data => { cached = data.careers; if (active) setCareers(data.careers); })
            .catch(() => { /* el filtro queda sin opciones */ });
        return () => { active = false; };
    }, []);
    return careers;
}
