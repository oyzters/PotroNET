import { NavLink, useLocation } from 'react-router-dom';
import { HouseIcon, MessageCircleIcon, PlusIcon, SearchIcon, type LucideIcon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useComposer } from '@/contexts/ComposerContext';
import { useUnread } from '@/contexts/UnreadContext';
import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/lib/utils';
import { CountBadge } from './CountBadge';

const ITEM = 'relative flex h-14 flex-col items-center justify-center gap-0.5 text-xs transition-colors';

export function BottomNavigation() {
    const { profile } = useAuth();
    const { openComposer } = useComposer();
    const { messages } = useUnread();
    const { pathname } = useLocation();

    const tab = (to: string, label: string, Icon: LucideIcon, badge?: number) => (
        <NavLink
            to={to}
            onClick={() => { if (to === '/feed' && pathname === '/feed') window.dispatchEvent(new Event('feed-tab-press')); }}
            className={({ isActive }) => cn(ITEM, isActive ? 'font-semibold text-foreground' : 'text-muted-foreground')}
        >
            {({ isActive }) => (
                <>
                    <span className="relative">
                        <Icon className="size-6" strokeWidth={isActive ? 2.4 : 1.8} aria-hidden="true" />
                        {!!badge && <CountBadge count={badge} label="mensajes sin leer" className="absolute -right-3 -top-1.5" />}
                    </span>
                    {label}
                </>
            )}
        </NavLink>
    );

    return (
        <nav aria-label="Principal" className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t bg-background md:hidden">
            <div className="grid grid-cols-5">
                {tab('/feed', 'Inicio', HouseIcon)}
                {tab('/search', 'Explorar', SearchIcon)}
                <button type="button" onClick={openComposer} aria-label="Publicar" className={ITEM}>
                    <span className="flex h-9 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <PlusIcon className="size-5" strokeWidth={2.4} aria-hidden="true" />
                    </span>
                </button>
                {tab('/messages', 'Mensajes', MessageCircleIcon, messages)}
                <NavLink
                    to={profile ? `/profile/${profile.id}` : '/login'}
                    className={({ isActive }) => cn(ITEM, isActive ? 'font-semibold text-foreground' : 'text-muted-foreground')}
                >
                    {({ isActive }) => (
                        <>
                            <Avatar name={profile?.full_name} url={profile?.avatar_url} size="xs" className={cn(isActive && 'outline-2 outline-foreground')} />
                            Perfil
                        </>
                    )}
                </NavLink>
            </div>
        </nav>
    );
}
