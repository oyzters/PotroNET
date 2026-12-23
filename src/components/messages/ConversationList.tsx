import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { ChevronRightIcon, MessageCircleIcon, SearchIcon, SquarePenIcon } from 'lucide-react';
import { CountBadge } from '@/components/layout/CountBadge';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/input';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { fold } from '@/lib/text';
import { timeAgo } from '@/lib/time';
import { cn } from '@/lib/utils';
import type { Conversation } from '@/types/messages';

interface ConversationListProps {
    conversations: Conversation[] | null;
    failed: boolean;
    onRetry: () => void;
    onCompose: () => void;
}

export function ConversationList({ conversations, failed, onRetry, onCompose }: ConversationListProps) {
    const [query, setQuery] = useState('');
    const [showRequests, setShowRequests] = useState(false);
    const requests = conversations?.filter(c => c.is_request) ?? [];
    const inRequests = showRequests && requests.length > 0;
    const visible = (inRequests ? requests : conversations?.filter(c => !c.is_request) ?? [])
        .filter(c => fold(c.user.full_name).includes(fold(query.trim())));

    return (
        <>
            <header className="flex shrink-0 items-center justify-between px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))]">
                <h1 className="font-display text-2xl">{inRequests ? 'Solicitudes' : 'Mensajes'}</h1>
                {inRequests
                    ? <Button variant="ghost" size="sm" onClick={() => setShowRequests(false)}>Volver</Button>
                    : <Button variant="ghost" size="icon-lg" onClick={onCompose} aria-label="Escribir a alguien"><SquarePenIcon className="size-5" /></Button>}
            </header>

            {!!conversations?.length && (
                <div className="relative px-4 pb-3">
                    <SearchIcon className="pointer-events-none absolute left-7 top-3 size-4 text-muted-foreground" aria-hidden="true" />
                    <Input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar por nombre" aria-label="Buscar conversación por nombre" className="pl-9" />
                </div>
            )}

            <div className="min-h-0 flex-1 overflow-y-auto">
                {!inRequests && requests.length > 0 && (
                    <button type="button" onClick={() => setShowRequests(true)} className="flex h-14 w-full items-center gap-3 border-y bg-tint px-4 text-left font-semibold text-primary">
                        <span className="flex-1">{requests.length === 1 ? '1 solicitud de mensaje' : `${requests.length} solicitudes de mensaje`}</span>
                        <ChevronRightIcon className="size-5" aria-hidden="true" />
                    </button>
                )}
                {!conversations && !failed && <ListSkeleton count={6} />}
                {!conversations && failed && (
                    <div className="px-4 py-10 text-center">
                        <p className="mb-3 text-muted-foreground">No se pudieron cargar tus mensajes</p>
                        <Button variant="outline" onClick={onRetry}>Reintentar</Button>
                    </div>
                )}
                {conversations?.length === 0 && (
                    <EmptyState icon={MessageCircleIcon} title="Todavía no hay mensajes" description="Escríbele a alguien de tus clases." action={<Button onClick={onCompose}>Escribir a alguien</Button>} />
                )}
                {!!conversations?.length && visible.length === 0 && query && <p className="px-4 py-8 text-center text-muted-foreground">Nadie coincide con «{query.trim()}».</p>}
                <ul>{visible.map(conversation => <li key={conversation.user.id}><Row conversation={conversation} /></li>)}</ul>
            </div>
        </>
    );
}

function Row({ conversation: { user: person, last, unread } }: { conversation: Conversation }) {
    const { user } = useAuth();
    return (
        <NavLink to={`/messages/${person.id}`} className={({ isActive }) => cn('flex items-center gap-3 px-4 py-3 transition-colors', isActive ? 'bg-tint' : 'hover:bg-accent')}>
            <Avatar name={person.full_name} url={person.avatar_url} size="lg" className="size-12" />
            <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2">
                    <span className={cn('flex-1 truncate', unread ? 'font-bold' : 'font-semibold')}>{person.full_name}</span>
                    <time dateTime={last.created_at} className="shrink-0 text-sm text-muted-foreground">{timeAgo(last.created_at)}</time>
                </span>
                <span className="flex items-center gap-2">
                    <span className={cn('flex-1 truncate text-sm', unread ? 'font-medium' : 'text-muted-foreground')}>
                        {last.sender_id === user?.id && 'Tú: '}{last.preview}
                    </span>
                    <CountBadge count={unread} label="mensajes sin leer" />
                </span>
            </span>
        </NavLink>
    );
}
