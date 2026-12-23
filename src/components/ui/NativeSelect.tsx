import type { ComponentProps } from 'react';
import { ChevronDownIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Selector del sistema: en el teléfono abre su propia rueda de opciones. */
export function NativeSelect({ className, children, ...props }: ComponentProps<'select'>) {
    return (
        <span className={cn('relative flex min-w-0', className)}>
            <select
                className="h-10 w-full min-w-0 cursor-pointer appearance-none truncate rounded-lg border border-input bg-background pl-3 pr-9 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default disabled:opacity-50"
                {...props}
            >
                {children}
            </select>
            <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        </span>
    );
}
