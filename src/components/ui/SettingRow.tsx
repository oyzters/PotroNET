import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRightIcon, ExternalLinkIcon } from 'lucide-react';

export function SettingGroup({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="border-b py-6 last:border-b-0">
            <h2 className="mb-2 font-display text-lg">{title}</h2>
            {children}
        </section>
    );
}

interface SettingRowProps {
    label: string;
    description?: ReactNode;
    /** Id del control, para que tocar el texto también lo cambie. */
    htmlFor?: string;
    children?: ReactNode;
}

export function SettingRow({ label, description, htmlFor, children }: SettingRowProps) {
    const Text = htmlFor ? 'label' : 'div';
    return (
        <div className="flex min-h-14 items-center justify-between gap-4 py-2">
            <Text {...(htmlFor ? { htmlFor } : {})} className="min-w-0 flex-1">
                <span className="block font-medium">{label}</span>
                {description && <span className="block text-sm text-muted-foreground">{description}</span>}
            </Text>
            {children}
        </div>
    );
}

export function SettingLink({ to, label }: { to: string; label: string }) {
    const row = '-mx-2 flex min-h-12 items-center justify-between rounded-lg px-2 font-medium hover:bg-accent';
    return /^(https?|mailto):/.test(to)
        ? <a href={to} target="_blank" rel="noopener noreferrer" className={row}>{label}<ExternalLinkIcon className="size-4 text-muted-foreground" aria-hidden="true" /></a>
        : <Link to={to} className={row}>{label}<ChevronRightIcon className="size-5 text-muted-foreground" aria-hidden="true" /></Link>;
}
