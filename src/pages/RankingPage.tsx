import { useState } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCapIcon, TrophyIcon } from 'lucide-react';
import { Traces } from '@/components/brand/Traces';
import { Rating, reviewCount } from '@/components/professors/Rating';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { PagedList } from '@/components/ui/PagedList';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs } from '@/components/ui/Tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useCareers } from '@/hooks/useCareers';
import { usePagedList } from '@/hooks/usePagedList';
import { cn } from '@/lib/utils';
import type { Professor } from './ProfessorsPage';

interface RankedUser {
    id: string;
    full_name: string;
    avatar_url: string | null;
    career_name: string | null;
    popularity_score: number;
}

const TABS = [{ id: 'users', label: 'Estudiantes' }, { id: 'professors', label: 'Profesores' }] as const;
type Tab = typeof TABS[number]['id'];

export function RankingPage() {
    const [tab, setTab] = useState<Tab>('users');
    return (
        <>
            <PageHeader title="Ranking" description="Cuentan tu reputación, tus amigos y tus seguidores." />
            <Tabs label="Ranking" tabs={[...TABS]} value={tab} onChange={setTab} />
            <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
                {tab === 'users' ? <Students /> : <Professors />}
            </div>
        </>
    );
}

function Students() {
    const { user } = useAuth();
    const careers = useCareers();
    const [careerId, setCareerId] = useState('');
    const list = usePagedList<RankedUser>(`/rankings?limit=20${careerId ? `&career_id=${careerId}` : ''}`, 'rankings');
    const podium = list.items?.slice(0, 3) ?? [];

    return (
        <>
            <div className="border-b p-4">
                <NativeSelect aria-label="Carrera" value={careerId} onChange={e => setCareerId(e.target.value)}>
                    <option value="">Todas las carreras</option>
                    {careers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </NativeSelect>
            </div>
            {podium.length === 3 && !list.failed && <Podium users={podium} me={user?.id} />}
            <PagedList list={list} label="Estudiantes" empty={<EmptyState icon={TrophyIcon} title="Nadie en esta carrera todavía" description="Publica y comenta para ser quien abra la lista." />}>
                {(person, i) => podium.length === 3 && i < 3 ? null : (
                    <li key={person.id}>
                        <Link to={`/profile/${person.id}`} className={cn('flex items-center gap-3 border-b px-4 py-3 transition-colors hover:bg-accent', person.id === user?.id && 'bg-tint')}>
                            <span className="w-8 shrink-0 font-display text-xl tabular-nums text-muted-foreground">{i + 1}</span>
                            <Avatar name={person.full_name} url={person.avatar_url} />
                            <span className="min-w-0 flex-1">
                                <span className="block truncate font-medium">{person.full_name}{person.id === user?.id && ' (tú)'}</span>
                                {person.career_name && <span className="block truncate text-sm text-muted-foreground">{person.career_name}</span>}
                            </span>
                            <span className="font-display text-lg tabular-nums">{person.popularity_score}<span className="sr-only"> puntos</span></span>
                        </Link>
                    </li>
                )}
            </PagedList>
        </>
    );
}

/* Alto de cada escalón, en el orden en que se ven: segundo, primero y tercero */
const STEPS = [
    { place: 1, step: 'h-20' },
    { place: 0, step: 'h-28' },
    { place: 2, step: 'h-14' },
];

function Podium({ users, me }: { users: RankedUser[]; me?: string }) {
    return (
        <section aria-label="Primeros tres lugares" className="relative overflow-hidden bg-cobalt px-4 pt-6 text-white">
            <Traces seed="podio" height={260} className="text-cobalt-line/60" />
            <ol className="relative grid grid-cols-3 items-end gap-2">
                {STEPS.map(({ place, step }) => {
                    const person = users[place];
                    return (
                        <li key={person.id} className="min-w-0">
                            <Link to={`/profile/${person.id}`} className="group flex flex-col items-center text-center">
                                <Avatar name={person.full_name} url={person.avatar_url} size="lg" className={cn(place === 0 && 'size-20 ring-4 ring-electric')} />
                                <span className="mt-2 w-full truncate font-semibold group-hover:underline">{person.id === me ? 'Tú' : person.full_name.split(' ')[0]}</span>
                                <span className="text-sm text-white/85">{person.popularity_score} puntos</span>
                                <span className={cn('corner-cut-lg mt-3 flex w-full items-start justify-center rounded-b-none pt-2 font-display text-4xl', step, place === 0 ? 'bg-electric text-ink' : 'bg-ink text-white')}>
                                    <span className="sr-only">Lugar </span>{place + 1}
                                </span>
                            </Link>
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}

function Professors() {
    const list = usePagedList<Professor>('/professors?sort=rating&rated=1&limit=20', 'professors');
    return (
        <PagedList list={list} label="Profesores" empty={<EmptyState icon={GraduationCapIcon} title="Aún no hay reseñas" />}>
            {(professor, i) => (
                <li key={professor.id}>
                    <Link to={`/professors/${professor.id}`} className="flex items-center gap-3 border-b px-4 py-3 transition-colors hover:bg-accent">
                        <span className="w-8 shrink-0 font-display text-xl tabular-nums text-muted-foreground">{i + 1}</span>
                        <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium">{professor.full_name}</span>
                            <span className="block truncate text-sm text-muted-foreground">{[professor.career?.name, reviewCount(professor.total_reviews)].filter(Boolean).join(' · ')}</span>
                        </span>
                        <Rating value={professor.avg_rating} total={professor.total_reviews} />
                    </Link>
                </li>
            )}
        </PagedList>
    );
}
