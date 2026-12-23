import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TabsProps<T extends string> {
    tabs: { id: T; label: string; count?: number | null; icon?: LucideIcon }[];
    value: T;
    onChange: (tab: T) => void;
    label: string;
}

/** Pestañas de pantalla. El panel lleva `role="tabpanel"`, `id="panel-…"` y `aria-labelledby="tab-…"`. */
export function Tabs<T extends string>({ tabs, value, onChange, label }: TabsProps<T>) {
    const move = (step: number) => {
        const next = tabs[(tabs.findIndex(t => t.id === value) + step + tabs.length) % tabs.length];
        onChange(next.id);
        document.getElementById(`tab-${next.id}`)?.focus();
    };
    return (
        <div
            role="tablist"
            aria-label={label}
            onKeyDown={e => { if (e.key === 'ArrowRight') move(1); else if (e.key === 'ArrowLeft') move(-1); }}
            className="sticky top-[calc(3rem+1px+env(safe-area-inset-top))] z-30 flex border-b bg-background md:top-0"
        >
            {tabs.map(tab => (
                <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`tab-${tab.id}`}
                    aria-selected={tab.id === value}
                    aria-controls={`panel-${tab.id}`}
                    tabIndex={tab.id === value ? 0 : -1}
                    onClick={() => onChange(tab.id)}
                    className={cn('-mb-px h-12 flex-1 border-b-2 px-2 text-sm transition-colors', tab.id === value ? 'border-primary font-semibold' : 'border-transparent text-muted-foreground hover:text-foreground')}
                >
                    {tab.icon ? <><tab.icon className="mx-auto size-6" strokeWidth={tab.id === value ? 2.2 : 1.8} aria-hidden="true" /><span className="sr-only">{tab.label}</span></> : tab.label}
                    {tab.count != null && <span className="ml-1.5 tabular-nums text-muted-foreground">{tab.count}</span>}
                </button>
            ))}
        </div>
    );
}
