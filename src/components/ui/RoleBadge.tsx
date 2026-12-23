import { ShieldIcon } from 'lucide-react';

const LABELS: Record<string, string> = { admin: 'Moderación', sudo: 'Administración' };

/** Distintivo del equipo. Los estudiantes no llevan ninguno. */
export function RoleBadge({ role }: { role?: string | null }) {
    const label = role ? LABELS[role] : undefined;
    if (!label) return null;
    return (
        <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-secondary px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
            <ShieldIcon className="size-3" aria-hidden="true" />
            {label}
        </span>
    );
}
