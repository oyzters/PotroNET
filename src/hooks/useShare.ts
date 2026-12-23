import { useToast } from '@/contexts/ToastContext';

/** Abre el menú de compartir del teléfono; si no hay, copia el enlace. */
export function useShare() {
    const toast = useToast();
    return async (path: string) => {
        const url = location.origin + path;
        try {
            if (navigator.share && window.matchMedia('(pointer: coarse)').matches) return await navigator.share({ url });
            await navigator.clipboard.writeText(url);
            toast.success('Enlace copiado');
        } catch (e) {
            if ((e as Error).name !== 'AbortError') toast.error('Tu navegador no permitió compartir');
        }
    };
}
