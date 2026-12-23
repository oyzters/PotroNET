import { Dialog } from 'radix-ui';
import { ChevronLeftIcon, ChevronRightIcon, XIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const ARROW = 'absolute top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80';

interface LightboxProps {
    items: { type: 'image' | 'video'; url: string }[];
    index?: number;
    onIndexChange?: (index: number) => void;
    label: (index: number) => string;
    onClose: () => void;
}

/** Foto o video a pantalla completa. */
export function Lightbox({ items, index = 0, onIndexChange, label, onClose }: LightboxProps) {
    const item = items[index];
    const go = (next: number) => { if (next >= 0 && next < items.length) onIndexChange?.(next); };
    return (
        <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-[110] bg-black/90" />
                <Dialog.Content
                    aria-describedby={undefined}
                    className="fixed inset-0 z-[111] flex items-center justify-center outline-none"
                    onClick={onClose}
                    onKeyDown={e => {
                        if (e.key === 'ArrowRight') go(index + 1);
                        if (e.key === 'ArrowLeft') go(index - 1);
                    }}
                >
                    <Dialog.Title className="sr-only">{label(index)}</Dialog.Title>
                    {item?.type === 'video'
                        ? <video src={item.url} controls autoPlay playsInline className="max-h-[92dvh] max-w-[96vw]" onClick={e => e.stopPropagation()} />
                        : <img src={item?.url} alt={label(index)} className="max-h-[92dvh] max-w-[96vw] object-contain" />}
                    <Dialog.Close aria-label="Cerrar" className="absolute right-3 flex size-11 items-center justify-center rounded-full bg-black/60 text-white" style={{ top: 'max(0.75rem, env(safe-area-inset-top))' }}>
                        <XIcon className="size-6" />
                    </Dialog.Close>
                    {index > 0 && (
                        <button type="button" aria-label="Anterior" onClick={e => { e.stopPropagation(); go(index - 1); }} className={cn(ARROW, 'left-3')}>
                            <ChevronLeftIcon className="size-5" />
                        </button>
                    )}
                    {index < items.length - 1 && (
                        <button type="button" aria-label="Siguiente" onClick={e => { e.stopPropagation(); go(index + 1); }} className={cn(ARROW, 'right-3')}>
                            <ChevronRightIcon className="size-5" />
                        </button>
                    )}
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
