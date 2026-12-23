import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar } from '@/components/ui/Avatar';
import { api } from '@/lib/api';
import { FollowButton } from './FollowButton';

interface Person {
    id: string;
    full_name: string;
    avatar_url: string | null;
    career?: { name: string } | null;
}

/** Gente que aún no sigues, primero la de tu carrera. */
export function SuggestedPeople() {
    const { session } = useAuth();
    const token = session?.access_token;
    const [people, setPeople] = useState<Person[]>([]);

    useEffect(() => {
        if (!token) return;
        api<{ profiles: Person[] }>('/profiles/suggestions?limit=4', { token })
            .then(data => setPeople(data.profiles))
            .catch(() => { /* sección opcional: sin datos no se muestra */ });
    }, [token]);

    if (people.length === 0) return null;

    return (
        <section aria-label="Personas que quizá conozcas" className="rounded-2xl border p-4">
            <h2 className="mb-3 font-semibold">Quizá conozcas a</h2>
            <ul className="space-y-3">
                {people.map(person => (
                    <li key={person.id} className="flex items-center gap-3">
                        <Link to={`/profile/${person.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                            <Avatar name={person.full_name} url={person.avatar_url} />
                            <span className="min-w-0">
                                <span className="block truncate text-sm font-semibold hover:underline">{person.full_name}</span>
                                {person.career && <span className="block truncate text-xs text-muted-foreground">{person.career.name}</span>}
                            </span>
                        </Link>
                        <FollowButton userId={person.id} name={person.full_name} />
                    </li>
                ))}
            </ul>
        </section>
    );
}
