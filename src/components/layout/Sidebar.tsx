import { Link, NavLink, useNavigate } from 'react-router-dom';
import { EllipsisIcon, LogOutIcon, PlusIcon, UserIcon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useComposer } from '@/contexts/ComposerContext';
import { useUnread } from '@/contexts/UnreadContext';
import { useRole } from '@/hooks/useRole';
import { Wordmark } from '@/components/brand/Wordmark';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { CountBadge } from './CountBadge';
import { CAMPUS_NAV, PRIMARY_NAV, SETTINGS_NAV, staffNav, type NavItem } from './navigation';

/** Menú de escritorio: solo iconos en pantallas medianas, con texto desde xl. */
export function Sidebar() {
    const { profile, signOut } = useAuth();
    const { isModerator, isSudo } = useRole();
    const { openComposer } = useComposer();
    const unread = useUnread();
    const navigate = useNavigate();

    const renderItem = (item: NavItem) => {
        const count = item.badge ? unread[item.badge] : 0;
        return (
            <NavLink
                key={item.to}
                to={item.to}
                title={item.label}
                className={({ isActive }) => cn(
                    'relative flex h-10 items-center gap-3 corner-cut transition-colors duration-150 max-xl:w-10 max-xl:justify-center xl:px-3',
                    isActive ? 'bg-tint font-semibold text-primary' : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
            >
                <item.icon className="size-5 shrink-0" aria-hidden="true" />
                <span className="max-xl:sr-only">{item.label}</span>
                <CountBadge count={count} label="sin leer" className="max-xl:absolute max-xl:-right-1 max-xl:-top-1 xl:ml-auto" />
            </NavLink>
        );
    };

    return (
        <aside className="sticky top-0 hidden h-dvh w-[72px] shrink-0 flex-col border-r px-4 py-4 md:flex xl:w-60 xl:px-3">
            <Link to="/feed" className="mb-4 flex h-10 items-center max-xl:justify-center xl:px-3" aria-label="PotroNET, ir al inicio">
                <img src="/favicon.svg" alt="" className="size-9 xl:hidden" />
                <Wordmark className="h-6 max-xl:hidden" />
            </Link>

            <nav aria-label="Principal" className="scrollbar-hide -mx-1 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-1 py-0.5">
                {PRIMARY_NAV.map(renderItem)}
                {profile && renderItem({ to: `/profile/${profile.id}`, icon: UserIcon, label: 'Perfil' })}
                <div className="my-2 shrink-0 border-t" />
                {CAMPUS_NAV.map(renderItem)}
                <div className="my-2 shrink-0 border-t" />
                {[...staffNav(isModerator, isSudo), SETTINGS_NAV].map(renderItem)}
            </nav>

            <Button onClick={openComposer} className="mt-3 h-10 max-xl:w-10 max-xl:px-0" title="Crear">
                <PlusIcon aria-hidden="true" />
                <span className="max-xl:sr-only">Crear</span>
            </Button>

            {profile && (
                <DropdownMenu>
                    <DropdownMenuTrigger className="mt-3 flex items-center gap-2.5 rounded-full p-1 text-left transition-colors hover:bg-accent max-xl:-mx-1 max-xl:justify-center" aria-label="Tu cuenta">
                        <Avatar name={profile.full_name} url={profile.avatar_url} />
                        <span className="min-w-0 flex-1 max-xl:hidden">
                            <span className="block truncate text-sm font-semibold">{profile.full_name}</span>
                            <span className="block truncate text-xs text-muted-foreground">{profile.career?.name ?? 'Tu cuenta'}</span>
                        </span>
                        <EllipsisIcon className="mr-2 size-4 shrink-0 text-muted-foreground max-xl:hidden" aria-hidden="true" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent side="top" align="start" className="w-56">
                        <DropdownMenuItem onClick={() => navigate(`/profile/${profile.id}`)}>
                            <UserIcon /> Ver mi perfil
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onClick={async () => { await signOut(); navigate('/'); }}>
                            <LogOutIcon /> Cerrar sesión
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            )}
        </aside>
    );
}
