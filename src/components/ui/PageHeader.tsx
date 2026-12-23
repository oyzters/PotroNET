import type { ReactNode } from 'react';

/** Encabezado de las pantallas cuyas listas van de borde a borde. */
export function PageHeader({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
    return (
        <header className="flex min-h-16 items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
                <h1 className="font-display text-2xl">{title}</h1>
                {description && <p className="mt-0.5 text-sm text-muted-foreground text-pretty">{description}</p>}
            </div>
            {children}
        </header>
    );
}
