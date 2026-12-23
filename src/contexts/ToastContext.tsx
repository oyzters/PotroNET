import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CircleAlertIcon, CircleCheckIcon } from 'lucide-react';

type ToastKind = 'success' | 'error';

interface Toast {
    id: number;
    kind: ToastKind;
    message: string;
}

interface ToastContextType {
    success: (message: string) => void;
    error: (message: string) => void;
}

const MAX_VISIBLE = 2;
const DURATION: Record<ToastKind, number> = { success: 3000, error: 6000 };

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([]);
    const counter = useRef(0);

    const show = useCallback((message: string, kind: ToastKind) => {
        const id = ++counter.current;
        setToasts(prev => [...prev, { id, kind, message }].slice(-MAX_VISIBLE));
        window.setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), DURATION[kind]);
    }, []);

    const value = useMemo<ToastContextType>(() => ({
        success: message => show(message, 'success'),
        error: message => show(message, 'error'),
    }), [show]);

    return (
        <ToastContext.Provider value={value}>
            {children}
            {/* Fuera de la app y sin capturar toques: nunca tapa un botón ni cierra un diálogo abierto */}
            {createPortal(
                <div
                    aria-live="polite"
                    className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+4rem)] z-[400] flex flex-col items-center gap-2 px-4 md:top-6"
                >
                    {toasts.map(({ id, kind, message }) => {
                        const Icon = kind === 'success' ? CircleCheckIcon : CircleAlertIcon;
                        return (
                            <p key={id} className="flex max-w-sm items-start gap-2.5 rounded-xl bg-foreground px-4 py-2.5 text-sm font-medium text-background shadow-overlay duration-200 animate-in fade-in-0 slide-in-from-top-2">
                                <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                                {message}
                            </p>
                        );
                    })}
                </div>,
                document.body,
            )}
        </ToastContext.Provider>
    );
}

export function useToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error('useToast must be used within ToastProvider');
    return ctx;
}
