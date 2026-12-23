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
            <Icon className="mb-3 size-8 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
            <p className="font-semibold">{title}</p>
            {description && <p className="mt-1 max-w-xs text-sm text-muted-foreground">{description}</p>}
            {action && <div className="mt-4">{action}</div>}
        </div>
    );
}
