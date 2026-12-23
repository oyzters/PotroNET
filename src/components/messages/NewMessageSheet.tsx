import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { SearchIcon, UsersIcon } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/input';
import { Sheet } from '@/components/ui/Sheet';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { fold } from '@/lib/text';
import type { Person } from '@/types/messages';

/** Primero tus amistades; al escribir se busca en toda la comunidad. */
export function NewMessageSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
    return (
        <Sheet open={open} onOpenChange={onOpenChange} title="Escribir a alguien">
            <PeoplePicker onPick={() => onOpenChange(false)} />
        </Sheet>
    );
}

function PeoplePicker({ onPick }: { onPick: () => void }) {
    const { session, user } = useAuth();
    const token = session?.access_token;
    const [friends, setFriends] = useState<Person[] | null>(null);
    const [found, setFound] = useState<{ query: string; people: Person[] } | null>(null);
    const [failed, setFailed] = useState(false);
    const [text, setText] = useState('');
    const query = text.trim();
    const searching = query.length >= 2;

    useEffect(() => {
        api<{ friends: Person[] }>('/follows/friends', { token }).then(data => setFriends(data.friends)).catch(() => setFailed(true));
    }, [token]);

    useEffect(() => {
        if (!searching) return;
        const timer = setTimeout(() => {
            api<{ users: Person[] }>(`/search?q=${encodeURIComponent(query)}`, { token })
                .then(data => { setFound({ query, people: data.users }); setFailed(false); })
                .catch(() => setFailed(true));
        }, 300);
        return () => clearTimeout(timer);
    }, [query, searching, token]);

    const mine = friends?.filter(f => fold(f.full_name).includes(fold(query))) ?? [];
    const others = searching && found?.query === query ? found.people.filter(p => p.id !== user?.id && !mine.some(f => f.id === p.id)) : [];
    const loading = !failed && (friends === null || (searching && found?.query !== query));
    const people = [...mine, ...others];

    return (
        <>
            <div className="sticky top-0 z-10 bg-popover p-4 pb-2">
                <SearchIcon className="pointer-events-none absolute left-7 top-7 size-4 text-muted-foreground" aria-hidden="true" />
                <Input value={text} onChange={e => setText(e.target.value)} placeholder="Buscar por nombre" aria-label="Buscar persona por nombre" className="h-11 pl-9" />
            </div>
            <div className="min-h-72 pb-2">
                {people.map(person => (
                    <Link key={person.id} to={`/messages/${person.id}`} onClick={onPick} className="flex items-center gap-3 px-4 py-2.5 hover:bg-accent">
                        <Avatar name={person.full_name} url={person.avatar_url} />
                        <span className="truncate font-medium">{person.full_name}</span>
                    </Link>
                ))}
                {loading && <ListSkeleton count={people.length ? 1 : 4} />}
                {failed && <p role="alert" className="px-4 py-8 text-center text-muted-foreground">No se pudo cargar la lista. Intenta de nuevo.</p>}
                {!loading && !failed && people.length === 0 && (query
                    ? <p className="px-4 py-8 text-center text-muted-foreground">Nadie coincide con «{query}».</p>
                    : <EmptyState icon={UsersIcon} title="Aún no tienes amigos aquí" description="Se vuelven amigos cuando se siguen mutuamente. También puedes buscar a cualquiera por su nombre." action={<Button asChild variant="outline"><Link to="/search">Explorar</Link></Button>} />)}
            </div>
        </>
    );
}
