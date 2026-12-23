import type { ReactNode } from 'react';
import { Dialog } from 'radix-ui';
import { XIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description?: string;
    /** Oculta el encabezado visible; el título queda para lectores de pantalla. */
    hideHeader?: boolean;
    children: ReactNode;
    footer?: ReactNode;
    size?: 'sm' | 'md' | 'lg';
    /** Bloquea el cierre mientras se guarda algo. */
    busy?: boolean;
}

const WIDTHS = { sm: 'md:max-w-sm', md: 'md:max-w-lg', lg: 'md:max-w-2xl' };

/** Hoja inferior en móvil y diálogo centrado en escritorio. */
export function Sheet({ open, onOpenChange, title, description, hideHeader, children, footer, size = 'md', busy }: SheetProps) {
    return (
        <Dialog.Root open={open} onOpenChange={next => { if (!busy) onOpenChange(next); }}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-[100] bg-overlay data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
                <Dialog.Content
                    {...(description ? {} : { 'aria-describedby': undefined })}
                    className={cn(
                        'fixed z-[101] flex max-h-[90dvh] flex-col bg-popover text-popover-foreground shadow-overlay outline-none',
                        'inset-x-0 bottom-0 rounded-t-2xl duration-200 data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom',
                        'md:inset-x-auto md:bottom-auto md:left-1/2 md:top-1/2 md:w-full md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-2xl md:border',
                        'md:data-[state=open]:slide-in-from-bottom-0 md:data-[state=closed]:slide-out-to-bottom-0 md:data-[state=open]:fade-in-0 md:data-[state=closed]:fade-out-0',
                        WIDTHS[size],
                    )}
                >
                    <div className={cn('flex shrink-0 items-start justify-between gap-3 border-b px-4 py-3', hideHeader && 'sr-only')}>
                        <div className="min-w-0">
                            <Dialog.Title className="text-base font-semibold">{title}</Dialog.Title>
                            {description && <Dialog.Description className="mt-0.5 text-sm text-muted-foreground">{description}</Dialog.Description>}
                        </div>
                        <Dialog.Close
                            disabled={busy}
                            aria-label="Cerrar"
                            className="-mr-1.5 flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-50"
                        >
                            <XIcon className="size-5" />
                        </Dialog.Close>
                    </div>
                    <div className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain', !footer && 'pb-safe')}>{children}</div>
                    {footer && (
                        <div className="shrink-0 border-t px-4 pt-3" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
                            {footer}
                        </div>
                    )}
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
