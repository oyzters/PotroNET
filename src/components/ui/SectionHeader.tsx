import type { ReactNode } from 'react';

interface SectionHeaderProps {
    title: string;
    subtitle?: string;
    /** Acciones a la derecha. */
    children?: ReactNode;
}

/** Título de pantalla. */
export function SectionHeader({ title, subtitle, children }: SectionHeaderProps) {
    return (
        <div className="flex items-start justify-between gap-3 pb-4 pt-1">
            <div className="min-w-0 flex-1">
                <h1 className="font-display text-2xl">{title}</h1>
                {subtitle && <p className="mt-1 text-muted-foreground text-pretty">{subtitle}</p>}
            </div>
            {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
        </div>
    );
}
