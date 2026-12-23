import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { HeartIcon, LogOutIcon, MenuIcon, PlusIcon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useComposer } from '@/contexts/ComposerContext';
import { useUnread } from '@/contexts/UnreadContext';
import { useRole } from '@/hooks/useRole';
import { Wordmark } from '@/components/brand/Wordmark';
import { Sheet } from '@/components/ui/Sheet';
import { cn } from '@/lib/utils';
import { CountBadge } from './CountBadge';
import { CAMPUS_NAV, SETTINGS_NAV, staffNav } from './navigation';

export function MobileHeader() {
    const { signOut } = useAuth();
    const { isModerator, isSudo } = useRole();
    const { openComposer } = useComposer();
    const { notifications } = useUnread();
    const navigate = useNavigate();
    const [menuOpen, setMenuOpen] = useState(false);

    const row = 'flex h-12 w-full items-center gap-3 rounded-lg px-3 text-left transition-colors hover:bg-accent active:bg-accent';

    return (
        <header className="pt-safe sticky top-0 z-40 border-b bg-background md:hidden">
            <div className="relative flex h-12 items-center justify-between px-2">
                <button type="button" onClick={openComposer} aria-label="Crear" className="flex size-11 items-center justify-center rounded-full">
                    <PlusIcon className="size-7" strokeWidth={1.8} aria-hidden="true" />
                </button>
                <Link to="/feed" className="absolute left-1/2 flex h-11 -translate-x-1/2 items-center px-2" aria-label="PotroNET, ir al inicio">
                    <Wordmark className="h-[22px]" />
                </Link>
                <div className="flex">
                    <Link to="/notifications" aria-label="Notificaciones" className="relative flex size-11 items-center justify-center rounded-full">
                        <HeartIcon className="size-6" aria-hidden="true" />
                        <CountBadge count={notifications} label="notificaciones sin leer" className="absolute right-0.5 top-0.5" />
                    </Link>
                    <button type="button" onClick={() => setMenuOpen(true)} aria-label="Abrir menú" className="flex size-11 items-center justify-center rounded-full">
                        <MenuIcon className="size-6" aria-hidden="true" />
                    </button>
                </div>
            </div>

            <Sheet open={menuOpen} onOpenChange={setMenuOpen} title="Menú">
                <nav aria-label="Más secciones" className="p-2">
                    {[...CAMPUS_NAV, ...staffNav(isModerator, isSudo), SETTINGS_NAV].map(item => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            onClick={() => setMenuOpen(false)}
                            className={({ isActive }) => cn(row, isActive && 'bg-tint font-semibold text-primary')}
                        >
                            <item.icon className="size-5" aria-hidden="true" />
                            {item.label}
                        </NavLink>
                    ))}
                    <div className="my-2 border-t" />
                    <button
                        type="button"
                        className={cn(row, 'text-destructive')}
                        onClick={async () => { setMenuOpen(false); await signOut(); navigate('/'); }}
                    >
                        <LogOutIcon className="size-5" aria-hidden="true" />
                        Cerrar sesión
                    </button>
                </nav>
            </Sheet>
        </header>
    );
}
