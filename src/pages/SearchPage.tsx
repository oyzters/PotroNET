import { useEffect, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpenIcon, ClockIcon, CompassIcon, FileTextIcon, GraduationCapIcon, SearchIcon, SearchXIcon, StarIcon, XIcon, type LucideIcon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { PostGrid } from '@/components/feed/PostGrid';
import { PublicationCard } from '@/components/feed/PublicationCard';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { usePagedList } from '@/hooks/usePagedList';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { Publication } from '@/types/feed';

const RECENT_KEY = 'potronet-recent-searches';
const MAX_RECENT = 8;
const DEBOUNCE_MS = 300;

interface Named { id: string; name: string }
interface SearchResults {
    publications: Publication[];
    users: { id: string; full_name: string; avatar_url: string | null; career: Named | null }[];
    professors: { id: string; full_name: string; department: string | null; avg_rating: number; total_reviews: number }[];
    tutoring: { id: string; subject_name: string; tutor: { id: string; full_name: string } }[];
    resources: { id: string; title: string; subject_name: string | null }[];
}
type Section = keyof SearchResults;

const SECTIONS: { id: Section; label: string }[] = [
    { id: 'users', label: 'Personas' },
    { id: 'publications', label: 'Publicaciones' },
    { id: 'professors', label: 'Profesores' },
    { id: 'tutoring', label: 'Tutorías' },
    { id: 'resources', label: 'Recursos' },
];

function loadRecent(): string[] {
    try {
        const saved: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
        return Array.isArray(saved) ? saved.filter(s => typeof s === 'string') : [];
    } catch { return []; }
}

export function SearchPage() {
    const { session } = useAuth();
    const token = session?.access_token;
    // La búsqueda vive en la URL: se puede compartir y sobrevive a «atrás»
    const [params, setParams] = useSearchParams();
    const query = params.get('q') ?? '';
    const term = query.trim();
    const searchable = term.replace(/^#/, '').length >= 2;

    const [answer, setAnswer] = useState<{ term: string; results: SearchResults | null } | null>(null);
    const [section, setSection] = useState<Section | null>(null);
    const [attempt, setAttempt] = useState(0);
    const [recent, setRecent] = useState(loadRecent);
    // Sin búsqueda se ve la cuadrícula; al tocar el campo, las recientes
    const [searching, setSearching] = useState(false);
    const explore = usePagedList<Publication>('/publications?media=true&limit=24', 'publications');

    const updateRecent = (next: string[]) => {
        setRecent(next);
        try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* sin almacenamiento */ }
    };
    const setQuery = (value: string) => setParams(value ? { q: value } : {}, { replace: true });
    const remember = () => { if (searchable) updateRecent([term, ...recent.filter(r => r.toLowerCase() !== term.toLowerCase())].slice(0, MAX_RECENT)); };

    useEffect(() => {
        if (!token || !searchable) return;
        let active = true;
        const timer = setTimeout(() => {
            api<SearchResults>(`/search?q=${encodeURIComponent(term)}`, { token })
                .then(results => { if (active) { setAnswer({ term, results }); setSection(null); } })
                .catch(() => { if (active) setAnswer({ term, results: null }); });
        }, DEBOUNCE_MS);
        return () => { active = false; clearTimeout(timer); };
    }, [term, searchable, token, attempt]);

    const results = answer?.results;
    const available = results ? SECTIONS.filter(s => results[s.id].length > 0) : [];
    const current = available.find(s => s.id === section)?.id ?? available[0]?.id;

    return (
        <>
            <h1 className="sr-only">Explorar</h1>
            <form role="search" onSubmit={e => { e.preventDefault(); remember(); (document.activeElement as HTMLElement | null)?.blur(); }} className="sticky top-0 z-30 flex items-center gap-2 bg-background px-3 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))] md:px-4 md:py-3">
                <div className="relative flex-1">
                    <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                    <input
                        type="search"
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        onFocus={() => setSearching(true)}
                        placeholder="Buscar"
                        aria-label="Buscar en PotroNET"
                        className="h-11 w-full rounded-full border border-transparent bg-secondary pl-11 pr-11 text-base outline-none placeholder:text-muted-foreground focus:border-ring focus:bg-background [&::-webkit-search-cancel-button]:hidden"
                    />
                    {query && (
                        <button type="button" onClick={() => setQuery('')} aria-label="Borrar búsqueda" className="absolute right-1 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:text-foreground">
                            <XIcon className="size-4" />
                        </button>
                    )}
                </div>
                {(searching || term) && <Button type="button" variant="ghost" className="-mr-2" onClick={() => { setSearching(false); setQuery(''); }}>Cancelar</Button>}
            </form>

            {/* Se oculta en vez de quitarse: al cancelar la búsqueda sigue en su lugar */}
            <div hidden={searching || !!term}>
                <PostGrid list={explore} label="Fotos y videos" mosaic empty={<EmptyState icon={CompassIcon} title="Aún no hay fotos ni videos" description="Aquí aparecerá lo que comparta tu comunidad." />} />
            </div>

            {!term && searching && (recent.length === 0
                ? <EmptyState icon={SearchIcon} title="Busca en PotroNET" description="Escribe un nombre, una materia o un #tema." />
                : (
                    <section aria-label="Búsquedas recientes" className="py-3">
                        <div className="flex items-center justify-between px-4">
                            <h2 className="font-semibold">Recientes</h2>
                            <Button variant="ghost" size="sm" className="-mr-3" onClick={() => updateRecent([])}>Borrar todo</Button>
                        </div>
                        <ul>
                            {recent.map(item => (
                                <li key={item} className="flex items-center pr-2 hover:bg-accent">
                                    <button type="button" onClick={() => setQuery(item)} className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left">
                                        <ClockIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                                        <span className="truncate">{item}</span>
                                    </button>
                                    <button type="button" onClick={() => updateRecent(recent.filter(r => r !== item))} aria-label={`Quitar «${item}»`} className="flex size-10 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"><XIcon className="size-4" /></button>
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}

            {term && !searchable && <p className="px-4 py-6 text-center text-sm text-muted-foreground">Escribe al menos 2 caracteres</p>}
            {searchable && !answer && <ListSkeleton count={5} />}
            {searchable && answer && !results && (
                <EmptyState icon={SearchXIcon} title="No se pudo buscar" description="Revisa tu conexión." action={<Button variant="outline" onClick={() => { setAnswer(null); setAttempt(n => n + 1); }}>Reintentar</Button>} />
            )}
            {searchable && results && !current && <EmptyState icon={SearchXIcon} title={`Sin resultados para «${answer.term}»`} description="Prueba con otra palabra o revisa la ortografía." />}

            {searchable && results && current && (
                <div onClick={remember} className={cn('transition-opacity', answer.term !== term && 'opacity-60')}>
                    {available.length > 1 && (
                        <div role="group" aria-label="Tipo de resultado" className="scrollbar-hide flex gap-2 overflow-x-auto border-b px-4 py-3">
                            {available.map(({ id, label }) => (
                                <Button key={id} size="sm" variant={id === current ? 'default' : 'secondary'} aria-pressed={id === current} onClick={() => setSection(id)}>{label}</Button>
                            ))}
                        </div>
                    )}
                    {current === 'publications' && results.publications.map(p => (
                        <PublicationCard key={p.id} publication={p} onRemoved={id => setAnswer({ ...answer, results: { ...results, publications: results.publications.filter(x => x.id !== id) } })} />
                    ))}
                    {current === 'users' && results.users.map(u => (
                        <Row key={u.id} to={`/profile/${u.id}`} lead={<Avatar name={u.full_name} url={u.avatar_url} />} title={u.full_name} subtitle={u.career?.name} />
                    ))}
                    {current === 'professors' && results.professors.map(p => (
                        <Row key={p.id} to={`/professors/${p.id}`} lead={<IconLead icon={GraduationCapIcon} />} title={p.full_name} subtitle={p.department} trail={p.total_reviews > 0 && (
                            <span className="flex items-center gap-1 font-semibold tabular-nums"><StarIcon className="size-4 fill-rating text-rating" aria-hidden="true" />{Number(p.avg_rating).toFixed(1)}</span>
                        )} />
                    ))}
                    {current === 'tutoring' && results.tutoring.map(t => (
                        <Row key={t.id} to={`/tutoring?q=${encodeURIComponent(t.subject_name)}`} lead={<IconLead icon={BookOpenIcon} />} title={t.subject_name} subtitle={`con ${t.tutor.full_name}`} />
                    ))}
                    {current === 'resources' && results.resources.map(r => (
                        <Row key={r.id} to={`/resources?q=${encodeURIComponent(r.title)}`} lead={<IconLead icon={FileTextIcon} />} title={r.title} subtitle={r.subject_name} />
                    ))}
                </div>
            )}
        </>
    );
}

function IconLead({ icon: Icon }: { icon: LucideIcon }) {
    return <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground"><Icon className="size-5" aria-hidden="true" /></span>;
}

function Row({ to, lead, title, subtitle, trail }: { to: string; lead: ReactNode; title: string; subtitle?: string | null; trail?: ReactNode }) {
    return (
        <Link to={to} className="flex items-center gap-3 border-b px-4 py-3 transition-colors hover:bg-accent">
            {lead}
            <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{title}</span>
                {subtitle && <span className="block truncate text-sm text-muted-foreground">{subtitle}</span>}
            </span>
            {trail}
        </Link>
    );
}
