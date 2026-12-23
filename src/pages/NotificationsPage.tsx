import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    AtSignIcon, BellIcon, BookOpenIcon, FlagIcon, HeartIcon, MegaphoneIcon, MessageCircleIcon, StarIcon, TriangleAlertIcon, TrophyIcon, UserPlusIcon, type LucideIcon,
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useInboxEvent, useUnread } from '@/contexts/UnreadContext';
import { api } from '@/lib/api';
import { fullDate, timeAgo } from '@/lib/time';
import { cn } from '@/lib/utils';
import type { Notification } from '@/types/notifications';

const ICONS: Record<string, LucideIcon> = {
    follow: UserPlusIcon, friend_request: UserPlusIcon, friend_accepted: UserPlusIcon,
    like: HeartIcon, comment: MessageCircleIcon, publication_reply: MessageCircleIcon, mention: AtSignIcon,
    message: MessageCircleIcon, message_request: MessageCircleIcon,
    tutoring: BookOpenIcon, professor_review: StarIcon, achievement: TrophyIcon,
    system: MegaphoneIcon, moderation: FlagIcon, warning: TriangleAlertIcon,
};

/** A dónde lleva cada aviso; los que solo informan no llevan a ningún lado. */
function linkFor({ type, reference_id: reference, actor }: Notification): string | null {
    switch (type) {
        case 'like':
        case 'comment':
        case 'publication_reply':
            return reference ? `/post/${reference}` : null;
        case 'mention':
            return actor ? `/feed?story=${actor.id}` : null;
        case 'follow':
        case 'friend_accepted':
            return actor ? `/profile/${actor.id}` : '/friends?tab=followers';
        case 'friend_request':
            return '/friends';
        case 'message':
        case 'message_request':
            return actor ? `/messages/${actor.id}` : '/messages';
        case 'tutoring':
            return '/tutoring?tab=sessions';
        case 'moderation':
        case 'warning':
            return '/guidelines';
        default:
            return null;
    }
}

interface Page { notifications: Notification[]; has_more: boolean }

export function NotificationsPage() {
    const { session } = useAuth();
    const { refresh } = useUnread();
    const toast = useToast();
    const token = session?.access_token;
    const [items, setItems] = useState<Notification[] | null>(null);
    const [hasMore, setHasMore] = useState(false);
    const [failed, setFailed] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);

    const load = useCallback(() => {
        api<Page>('/notifications', { token })
            .then(data => { setItems(data.notifications); setHasMore(data.has_more); setFailed(false); })
            .catch(() => setFailed(true));
    }, [token]);
    useEffect(load, [load]);
    useInboxEvent(event => { if (event.kind === 'notification') load(); });

    const loadMore = async () => {
        const oldest = items?.at(-1);
        if (!oldest) return;
        setLoadingMore(true);
        try {
            const data = await api<Page>(`/notifications?before=${encodeURIComponent(oldest.created_at)}`, { token });
            setItems(prev => [...prev ?? [], ...data.notifications]);
            setHasMore(data.has_more);
        } catch {
            toast.error('No se pudieron cargar más avisos');
        } finally {
            setLoadingMore(false);
        }
    };

    const markRead = async (id?: string) => {
        const before = items;
        setItems(prev => prev?.map(n => !id || n.id === id ? { ...n, is_read: true } : n) ?? null);
        try {
            await api('/notifications', { method: 'PATCH', token, body: JSON.stringify(id ? { notification_id: id } : { mark_all_read: true }) });
            refresh();
        } catch {
            setItems(before);
            if (!id) toast.error('No se pudieron marcar como leídas');
        }
    };

    const followBack = async (actorId: string) => {
        const set = (following: boolean) => setItems(prev => prev?.map(n => n.actor?.id === actorId ? { ...n, following } : n) ?? null);
        set(true);
        try {
            await api('/follows', { method: 'POST', token, body: JSON.stringify({ following_id: actorId }) });
        } catch (e) {
            set(false);
            toast.error(e instanceof Error ? e.message : 'No se pudo seguir a esta persona');
        }
    };

    return (
        <>
            <header className="flex h-16 items-center justify-between px-4">
                <h1 className="font-display text-2xl">Notificaciones</h1>
                {items?.some(n => !n.is_read) && <Button variant="ghost" size="sm" onClick={() => markRead()}>Marcar todo como leído</Button>}
            </header>

            {!items && !failed && <ListSkeleton count={7} />}
            {!items && failed && <EmptyState icon={BellIcon} title="No se pudieron cargar" action={<Button variant="outline" onClick={load}>Reintentar</Button>} />}
            {items?.length === 0 && <EmptyState icon={BellIcon} title="Nada nuevo por ahora" description="Aquí verás quién te sigue, quién comenta y lo que pasa con tus tutorías." />}

            <ul>
                {items?.map(item => (
                    <Item key={item.id} item={item} onOpen={() => { if (!item.is_read) void markRead(item.id); }} onFollowBack={followBack} />
                ))}
            </ul>
            {hasMore && <div className="p-4 text-center"><Button variant="outline" onClick={loadMore} disabled={loadingMore}>{loadingMore ? <Spinner /> : 'Ver anteriores'}</Button></div>}
        </>
    );
}

function Item({ item, onOpen, onFollowBack }: { item: Notification; onOpen: () => void; onFollowBack: (actorId: string) => void }) {
    const Icon = ICONS[item.type] ?? BellIcon;
    const { actor } = item;
    const link = linkFor(item);
    // El toque cubre toda la fila; el botón de seguir queda encima
    const cover = 'text-left after:absolute after:inset-0';

    return (
        <li className={cn('relative flex items-start gap-3 border-b px-4 py-3.5 transition-colors', !item.is_read && 'bg-tint', (link || !item.is_read) && 'hover:bg-accent')}>
            <span className="relative shrink-0">
                {actor
                    ? <Avatar name={actor.full_name} url={actor.avatar_url} />
                    : <span className="corner-cut flex size-10 items-center justify-center bg-primary text-primary-foreground"><Icon className="size-5" aria-hidden="true" /></span>}
                {actor && (
                    <span className="absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-background">
                        <Icon className="size-3" aria-hidden="true" />
                    </span>
                )}
            </span>
            <div className="min-w-0 flex-1">
                <p className={cn('[overflow-wrap:anywhere]', !item.is_read && 'font-semibold')}>
                    {link
                        ? <Link to={link} onClick={onOpen} className={cover}>{item.title}</Link>
                        : item.is_read ? item.title : <button type="button" onClick={onOpen} className={cover}>{item.title}</button>}
                    {!item.is_read && <span className="sr-only"> (sin leer)</span>}
                </p>
                {item.body && <p className="mt-0.5 line-clamp-3 text-sm text-muted-foreground [overflow-wrap:anywhere]">{item.body}</p>}
                <time dateTime={item.created_at} title={fullDate(item.created_at)} className="text-sm text-muted-foreground">{timeAgo(item.created_at)}</time>
            </div>
            {item.type === 'follow' && actor && (item.following
                ? <span className="pt-1.5 text-sm text-muted-foreground">Siguiendo</span>
                : <Button size="sm" className="relative z-10" onClick={() => onFollowBack(actor.id)}>Seguir también</Button>)}
        </li>
    );
}
