import { LoaderCircleIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Spinner({ className, label = 'Cargando' }: { className?: string; label?: string }) {
    return (
        <span role="status" className="inline-flex">
            <LoaderCircleIcon className={cn('size-4 animate-spin', className)} aria-hidden="true" />
            <span className="sr-only">{label}</span>
        </span>
    );
}
