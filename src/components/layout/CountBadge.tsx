import { cn } from '@/lib/utils';

export function CountBadge({ count, label, className }: { count: number; label: string; className?: string }) {
    if (count <= 0) return null;
    return (
        <span className={cn('flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold tabular-nums text-primary-foreground', className)}>
            <span aria-hidden="true">{count > 99 ? '99+' : count}</span>
            <span className="sr-only">{count} {label}</span>
        </span>
    );
}
