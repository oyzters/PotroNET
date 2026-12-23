import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
    icon: LucideIcon;
    title: string;
    description?: string;
    action?: ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
    return (
        <div className="flex flex-col items-center px-6 py-14 text-center">
            <span className="corner-cut-lg mb-4 flex size-16 items-center justify-center bg-tint text-primary"><Icon className="size-7" aria-hidden="true" /></span>
            <p className="font-display text-xl">{title}</p>
            {description && <p className="mt-1 max-w-xs text-sm text-muted-foreground">{description}</p>}
            {action && <div className="mt-4">{action}</div>}
        </div>
    );
}
