import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface FeedWidgetCardProps {
    title: string;
    linkLabel?: string;
    linkTo?: string;
    className?: string;
    children: ReactNode;
}

/** Sección que se intercala entre publicaciones. */
export function FeedWidgetCard({ title, linkLabel, linkTo, className, children }: FeedWidgetCardProps) {
    return (
        <section aria-label={title} className={cn('border-b px-4 py-4', className)}>
            <div className="mb-3 flex items-baseline justify-between gap-3">
                <h2 className="font-display text-lg">{title}</h2>
                {linkLabel && linkTo && <Link to={linkTo} className="shrink-0 text-sm font-medium text-primary hover:underline">{linkLabel}</Link>}
            </div>
            {children}
        </section>
    );
}
