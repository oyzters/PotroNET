import { NavLink, useLocation } from 'react-router-dom';
import { ClapperboardIcon, HouseIcon, SearchIcon, SendIcon, type LucideIcon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useUnread } from '@/contexts/UnreadContext';
import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/lib/utils';
import { CountBadge } from './CountBadge';

const ITEM = 'flex h-14 items-center justify-center';

/** Barra del teléfono: solo íconos. En Reels se vuelve negra, como el video. */
export function BottomNavigation() {
    const { profile } = useAuth();
    const { messages } = useUnread();
    const { pathname } = useLocation();

    const tab = (to: string, label: string, Icon: LucideIcon, badge?: number) => (
        <NavLink
            to={to}
            aria-label={badge ? `${label}, ${badge} sin leer` : label}
            onClick={() => { if (to === '/feed' && pathname === '/feed') window.dispatchEvent(new Event('feed-tab-press')); }}
            className={({ isActive }) => cn(ITEM, isActive ? 'text-primary' : 'text-foreground')}
        >
            {({ isActive }) => (
                <span className="relative">
                    <Icon className={cn('size-[26px]', isActive && 'fill-primary/20')} strokeWidth={isActive ? 2.5 : 1.8} aria-hidden="true" />
                    {!!badge && <CountBadge count={badge} label="sin leer" className="absolute -right-3 -top-1.5" />}
                </span>
            )}
        </NavLink>
    );

    return (
        <nav aria-label="Principal" className={cn('pb-safe fixed inset-x-0 bottom-0 z-40 border-t md:hidden', pathname === '/reels' ? 'dark bg-black' : 'bg-background')}>
            <div className="grid grid-cols-5">
                {tab('/feed', 'Inicio', HouseIcon)}
                {tab('/reels', 'Reels', ClapperboardIcon)}
                {tab('/messages', 'Mensajes', SendIcon, messages)}
                {tab('/search', 'Explorar', SearchIcon)}
                <NavLink to={profile ? `/profile/${profile.id}` : '/login'} aria-label="Perfil" className={ITEM}>
                    {({ isActive }) => <Avatar name={profile?.full_name} url={profile?.avatar_url} size="xs" className={cn(isActive && 'outline-2 outline-offset-2 outline-primary')} />}
                </NavLink>
            </div>
        </nav>
    );
}
