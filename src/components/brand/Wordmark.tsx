import { cn } from '@/lib/utils';
import { WORDMARK_NET, WORDMARK_POTRO, WORDMARK_WIDTH } from './paths';

/** onBrand: sobre un fondo de color de la marca, siempre blanco y eléctrico. */
export function Wordmark({ className, onBrand }: { className?: string; onBrand?: boolean }) {
    return (
        <svg viewBox={`0 0 ${WORDMARK_WIDTH} 100`} role="img" aria-label="PotroNET" fillRule="evenodd" className={cn('h-5 w-auto shrink-0', className)}>
            <path d={WORDMARK_POTRO} className={onBrand ? 'fill-white' : 'fill-foreground'} />
            <path d={WORDMARK_NET} className={onBrand ? 'fill-electric' : 'fill-primary'} />
        </svg>
    );
}
