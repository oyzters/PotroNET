import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Wordmark } from '@/components/brand/Wordmark';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

const PAGES = [
    { to: '/terms', label: 'Términos' },
    { to: '/privacy', label: 'Privacidad' },
    { to: '/guidelines', label: 'Normas' },
];

interface LegalLayoutProps {
    title: string;
    updated: string;
    intro: string;
    children: ReactNode;
}

export function LegalLayout({ title, updated, intro, children }: LegalLayoutProps) {
    const { pathname } = useLocation();
    return (
        <div className="min-h-dvh">
            <header className="border-b">
                <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-5">
                    <Link to="/" aria-label="PotroNET, ir al inicio" className="flex h-11 items-center"><Wordmark className="h-[22px]" /></Link>
                    <ThemeToggle />
                </div>
            </header>
            <main className="mx-auto max-w-5xl px-5 pb-20 pt-10 lg:grid lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-12">
                <nav aria-label="Documentos" className="-mx-2 mb-8 flex gap-1 lg:sticky lg:top-10 lg:flex-col lg:self-start">
                    {PAGES.map(page => (
                        <Link
                            key={page.to}
                            to={page.to}
                            aria-current={pathname === page.to ? 'page' : undefined}
                            className="corner-cut flex h-10 items-center px-3 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground aria-[current]:bg-tint aria-[current]:font-semibold aria-[current]:text-primary"
                        >
                            {page.label}
                        </Link>
                    ))}
                </nav>
                <article className="max-w-[68ch]">
                    <h1 className="font-display text-3xl text-balance sm:text-4xl">{title}</h1>
                    <p className="mt-2 text-sm text-muted-foreground">{updated}</p>
                    <p className="mt-6 text-lg text-pretty">{intro}</p>
                    <div className="legal mt-10">{children}</div>
                </article>
            </main>
        </div>
    );
}
