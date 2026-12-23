import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { UsersIcon } from 'lucide-react';
import { FollowButton } from '@/components/feed/FollowButton';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PagedList } from '@/components/ui/PagedList';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs } from '@/components/ui/Tabs';
import { useAuth } from '@/contexts/AuthContext';
import type { Career } from '@/hooks/useCareers';
import { usePagedList } from '@/hooks/usePagedList';
import { api } from '@/lib/api';

interface Person { id: string; full_name: string; avatar_url: string | null; career: Career | null; following: boolean }
type Tab = 'friends' | 'followers' | 'following';

const TABS: { id: Tab; label: string }[] = [
    { id: 'friends', label: 'Amigos' },
    { id: 'followers', label: 'Seguidores' },
    { id: 'following', label: 'Siguiendo' },
];
const EMPTY: Record<Tab, { own: [string, string]; other: string }> = {
    friends: { own: ['Todavía no tienes amigos', 'Cuando dos personas se siguen entre sí se vuelven amigas y ven sus historias.'], other: 'Aún no tiene amigos' },
    followers: { own: ['Nadie te sigue todavía', 'Publica o comenta para que te encuentren.'], other: 'Aún no tiene seguidores' },
    following: { own: ['No sigues a nadie', 'Sigue a tus compañeros para ver lo que publican.'], other: 'Aún no sigue a nadie' },
};

export function FriendsPage() {
    const { user } = useAuth();
    const [params] = useSearchParams();
    const userId = params.get('user') ?? user?.id ?? '';
    return <Network key={userId} userId={userId} isOwn={userId === user?.id} />;
}

function Network({ userId, isOwn }: { userId: string; isOwn: boolean }) {
    const { user, session } = useAuth();
    const token = session?.access_token;
    const [params, setParams] = useSearchParams();
    const tab = TABS.find(t => t.id === params.get('tab'))?.id ?? 'friends';
    const lists = {
        friends: usePagedList<Person>(`/follows?type=friends&limit=30&user_id=${userId}`, 'users'),
        followers: usePagedList<Person>(`/follows?type=followers&limit=30&user_id=${userId}`, 'users'),
        following: usePagedList<Person>(`/follows?type=following&limit=30&user_id=${userId}`, 'users'),
    };
    const [name, setName] = useState('');

    useEffect(() => {
        if (isOwn || !token) return;
        let active = true;
        api<{ profile: { full_name: string } }>(`/profiles/${userId}`, { token })
            .then(({ profile }) => { if (active) setName(profile.full_name); })
            .catch(() => { /* la lista muestra su propio error */ });
        return () => { active = false; };
    }, [isOwn, token, userId]);

    const [title, description] = isOwn ? EMPTY[tab].own : [EMPTY[tab].other];
    return (
        <>
            <PageHeader title={isOwn ? 'Mi red' : name ? `Red de ${name.split(' ')[0]}` : 'Red'} />
            <Tabs
                label="Mi red"
                tabs={TABS.map(t => ({ ...t, count: lists[t.id].total }))}
                value={tab}
                onChange={next => setParams(prev => { prev.set('tab', next); return prev; }, { replace: true })}
            />
            <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
                <PagedList
                    key={tab}
                    list={lists[tab]}
                    label={TABS.find(t => t.id === tab)!.label}
                    empty={<EmptyState icon={UsersIcon} title={title} description={description} action={isOwn && <Button asChild><Link to="/search">Buscar personas</Link></Button>} />}
                >
                    {person => (
                        <li key={person.id} className="relative flex items-center gap-3 border-b px-4 py-3 transition-colors hover:bg-accent">
                            <Avatar name={person.full_name} url={person.avatar_url} />
                            <span className="min-w-0 flex-1">
                                <Link to={`/profile/${person.id}`} className="block truncate font-medium after:absolute after:inset-0">{person.full_name}</Link>
                                {person.career && <span className="block truncate text-sm text-muted-foreground">{person.career.name}</span>}
                            </span>
                            {person.id !== user?.id && <span className="relative z-10"><FollowButton userId={person.id} name={person.full_name} initial={person.following} /></span>}
                        </li>
                    )}
                </PagedList>
            </div>
        </>
    );
}
