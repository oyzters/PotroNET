import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Sheet } from '@/components/ui/Sheet';
import { CreatePost } from '@/components/feed/CreatePost';
import type { Publication } from '@/types/feed';

const CREATED_EVENT = 'potronet:publication-created';

const ComposerContext = createContext<{ openComposer: () => void } | undefined>(undefined);

/** Publicar desde cualquier pantalla: una sola hoja para toda la app. */
export function ComposerProvider({ children }: { children: ReactNode }) {
    const { user } = useAuth();
    const toast = useToast();
    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const openComposer = useCallback(() => setOpen(true), []);
    const value = useMemo(() => ({ openComposer }), [openComposer]);

    return (
        <ComposerContext.Provider value={value}>
            {children}
            {user && (
                <Sheet open={open} onOpenChange={setOpen} title="Nueva publicación" busy={busy}>
                    <div className="p-4">
                        <CreatePost
                            autoFocus
                            onBusyChange={setBusy}
                            onCreated={() => { setOpen(false); toast.success('Publicación compartida'); }}
                        />
                    </div>
                </Sheet>
            )}
        </ComposerContext.Provider>
    );
}

export function useComposer() {
    const context = useContext(ComposerContext);
    if (!context) throw new Error('useComposer must be used within ComposerProvider');
    return context;
}

export function announcePublication(publication: Publication) {
    window.dispatchEvent(new CustomEvent<Publication>(CREATED_EVENT, { detail: publication }));
}

/** Avisa a las listas abiertas que hay una publicación nueva. */
export function useOnPublicationCreated(handler: (publication: Publication) => void) {
    useEffect(() => {
        const listener = (e: Event) => handler((e as CustomEvent<Publication>).detail);
        window.addEventListener(CREATED_EVENT, listener);
        return () => window.removeEventListener(CREATED_EVENT, listener);
    }, [handler]);
}
