import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftIcon } from 'lucide-react';
import { Traces } from '@/components/brand/Traces';
import { Wordmark } from '@/components/brand/Wordmark';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

interface AuthLayoutProps {
    title: string;
    description?: ReactNode;
    /** A dónde regresa la flecha. Sin él no hay flecha. */
    back?: { to: string; label: string };
    children?: ReactNode;
    footer?: ReactNode;
}

/** Entrar, registrarse y recuperar la cuenta: la marca de un lado y una sola tarea del otro. */
export function AuthLayout({ title, description, back, children, footer }: AuthLayoutProps) {
    return (
        <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
            <aside className="relative h-36 overflow-hidden bg-cobalt text-cobalt-line lg:sticky lg:top-0 lg:h-dvh">
                <Traces seed="entrada" height={160} className="lg:hidden" />
                <Traces seed="entrada-potro" height={760} className="max-lg:hidden" />
                <Link to="/" className="absolute left-5 top-6 z-10 lg:left-10 lg:top-10" aria-label="PotroNET, ir a la portada">
                    <Wordmark onBrand className="h-7 lg:h-9" />
                </Link>
                <img src="/brand/potro.svg" alt="" className="absolute -right-6 top-2 w-56 max-w-none lg:-right-16 lg:-bottom-28 lg:top-auto lg:w-[min(46rem,92%)]" />
            </aside>

            <main className="flex flex-col px-5 pb-10 pt-4 sm:px-10 lg:min-h-dvh lg:pt-6">
                <div className="flex h-10 items-center justify-between">
                    {back ? (
                        <Link to={back.to} className="-ml-1 inline-flex h-10 items-center gap-1.5 px-1 text-sm font-medium text-muted-foreground hover:text-foreground">
                            <ArrowLeftIcon className="size-4" aria-hidden="true" />{back.label}
                        </Link>
                    ) : <span />}
                    <ThemeToggle />
                </div>
                <div className="mx-auto w-full max-w-sm pt-6 lg:my-auto lg:py-10">
                    <h1 className="font-display text-3xl text-balance">{title}</h1>
                    {description && <p className="mt-2 text-muted-foreground text-pretty">{description}</p>}
                    {children && <div className="mt-7">{children}</div>}
                    {footer && <p className="mt-7 text-sm text-muted-foreground">{footer}</p>}
                </div>
            </main>
        </div>
    );
}

export const authLink = 'font-semibold text-primary underline-offset-4 hover:underline';
