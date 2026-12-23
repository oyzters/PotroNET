import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { UsersIcon } from 'lucide-react';
import { useNavigationType } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useComposer, useOnPublicationCreated } from '@/contexts/ComposerContext';
import { useToast } from '@/contexts/ToastContext';
import { CreatePost } from '@/components/feed/CreatePost';
import { NewUsersCard, type FeedNewUser } from '@/components/feed/NewUsersCard';
import { ProfessorSuggestionCard, type FeedProfessor } from '@/components/feed/ProfessorSuggestionCard';
import { PublicationCard } from '@/components/feed/PublicationCard';
import { RankingCard, type RankingUser } from '@/components/feed/RankingCard';
import { StreakCard } from '@/components/feed/StreakCard';
import { TutoringCard, type FeedTutoringOffer } from '@/components/feed/TutoringCard';
import { Stories } from '@/components/stories/Stories';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FeedSkeleton } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { api } from '@/lib/api';
import type { Publication, PublicationsResponse } from '@/types/feed';

const PAGE_SIZE = 10;

type FeedStatus = 'loading' | 'idle' | 'fetching-more' | 'error' | 'exhausted';

/* Al volver atrás el feed reaparece donde estaba, sin pedirlo otra vez. */
interface FeedSnapshot { userId: string; publications: Publication[]; nextPage: number; exhausted: boolean; scrollY: number; widgets: Widgets | null }
let snapshot: FeedSnapshot | null = null;

interface Widgets { people: FeedNewUser[]; ranking: RankingUser[]; professors: FeedProfessor[]; tutoring: FeedTutoringOffer[] }

function useWidgets(token: string | undefined, initial: Widgets | null): Widgets | null {
    const [widgets, setWidgets] = useState(initial);
    const loaded = widgets !== null;
    useEffect(() => {
        if (!token || loaded) return;
        let active = true;
        const list = <T,>(path: string, key: string) =>
            api<Record<string, T[]>>(path, { token }).then(data => data[key] ?? []).catch(() => [] as T[]);
        Promise.all([
            list<FeedNewUser>('/profiles/suggestions?limit=10', 'profiles'),
            list<RankingUser>('/rankings?limit=3', 'rankings'),
            list<FeedProfessor>('/professors?sort=rating&limit=3', 'professors'),
            list<FeedTutoringOffer>('/tutoring?limit=3', 'offers'),
        ]).then(([people, ranking, professors, tutoring]) => {
            if (active) setWidgets({ people, ranking, professors, tutoring });
        });
        return () => { active = false; };
    }, [token, loaded]);
    return widgets;
}

export function FeedPage() {
    const { session, user, profile } = useAuth();
    const { openComposer } = useComposer();
    const toast = useToast();
    const token = session?.access_token;
    const restored = useNavigationType() === 'POP' && snapshot?.userId === user?.id ? snapshot : null;

    const [publications, setPublications] = useState<Publication[]>(restored?.publications ?? []);
    const [status, setStatus] = useState<FeedStatus>(restored ? (restored.exhausted ? 'exhausted' : 'idle') : 'loading');
    const [refreshing, setRefreshing] = useState(false);
    const widgets = useWidgets(token, restored?.widgets ?? null);

    const restoredRef = useRef(restored);
    const nextPageRef = useRef(restored?.nextPage ?? 1);
    const inFlightRef = useRef(false);
    const sentinelRef = useRef<HTMLDivElement>(null);
    const tokenRef = useRef(token);
    const scrollRef = useRef(restored?.scrollY ?? 0);
    useEffect(() => { tokenRef.current = token; }, [token]);

    const fetchPage = useCallback(async (page: number) => {
        if (!tokenRef.current || inFlightRef.current) return;
        inFlightRef.current = true;
        if (page > 1) setStatus('fetching-more');
        try {
            const data = await api<PublicationsResponse>(`/publications?page=${page}&limit=${PAGE_SIZE}`, { token: tokenRef.current });
            setPublications(prev => {
                if (page === 1) return data.publications;
                const seen = new Set(prev.map(p => p.id));
                return [...prev, ...data.publications.filter(p => !seen.has(p.id))];
            });
            nextPageRef.current = page + 1;
            setStatus(page < data.pagination.totalPages ? 'idle' : 'exhausted');
        } catch {
            setStatus('error');
        } finally {
            inFlightRef.current = false;
        }
    }, []);

    // Depende de la cuenta y no del token: el token se renueva cada hora y no debe reiniciar el feed.
    useEffect(() => {
        if (!user?.id || restoredRef.current) return;
        void fetchPage(1);
    }, [user?.id, fetchPage]);

    useLayoutEffect(() => {
        if (restoredRef.current) window.scrollTo(0, restoredRef.current.scrollY);
    }, []);

    useEffect(() => {
        const onScroll = () => { scrollRef.current = window.scrollY; };
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    const latestRef = useRef({ publications, status, widgets });
    useEffect(() => { latestRef.current = { publications, status, widgets }; }, [publications, status, widgets]);
    useEffect(() => {
        const userId = user?.id;
        return () => {
            const latest = latestRef.current;
            if (!userId || latest.publications.length === 0) return;
            snapshot = {
                userId,
                publications: latest.publications,
                nextPage: nextPageRef.current,
                exhausted: latest.status === 'exhausted',
                scrollY: scrollRef.current,
                widgets: latest.widgets,
            };
        };
    }, [user?.id]);

    // Tocar «Inicio» estando en el feed: sube y busca lo nuevo.
    useEffect(() => {
        const refresh = async () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            setRefreshing(true);
            await fetchPage(1);
            setRefreshing(false);
        };
        window.addEventListener('feed-tab-press', refresh);
        return () => window.removeEventListener('feed-tab-press', refresh);
    }, [fetchPage]);

    useOnPublicationCreated(useCallback((publication: Publication) => {
        setPublications(prev => [publication, ...prev]);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, []));

    // Se vuelve a observar tras cada carga: el observador solo avisa cuando cambia la visibilidad.
    useEffect(() => {
        const sentinel = sentinelRef.current;
        if (!sentinel || status !== 'idle') return;
        const observer = new IntersectionObserver(
            ([entry]) => { if (entry.isIntersecting) void fetchPage(nextPageRef.current); },
            { rootMargin: '600px' },
        );
        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [status, fetchPage]);

    const handleRemoved = useCallback((id: string) => setPublications(prev => prev.filter(p => p.id !== id)), []);

    const widgetAfter = (index: number): ReactNode => {
        if (!widgets) return null;
        if (index === 1 && widgets.people.length > 0) return <NewUsersCard users={widgets.people} />;
        if (index === 4 && widgets.ranking.length > 0) return <RankingCard users={widgets.ranking} />;
        if (index === 8 && widgets.professors.length > 0) return <ProfessorSuggestionCard professors={widgets.professors} />;
        if (index === 12 && widgets.tutoring.length > 0) return <TutoringCard offers={widgets.tutoring} />;
        if (index === 16 && profile) return <StreakCard reputation={profile.reputation || 0} />;
        return null;
    };

    return (
        <>
            <h1 className="sr-only">Inicio</h1>
            <Stories />

            <div className="hidden border-b p-4 md:block">
                <CreatePost onCreated={() => toast.success('Publicación compartida')} />
            </div>

            {refreshing && <div className="flex justify-center border-b py-3 text-muted-foreground"><Spinner className="size-5" label="Buscando publicaciones nuevas" /></div>}

            {status === 'loading' && <FeedSkeleton />}
            {publications.length === 0 && status === 'exhausted' && (
                <EmptyState icon={UsersIcon} title="Aún no hay publicaciones" description="Comparte la primera con tu comunidad." action={<Button onClick={openComposer}>Publicar</Button>} />
            )}

            {publications.map((publication, index) => (
                <Fragment key={publication.id}>
                    <PublicationCard publication={publication} onRemoved={handleRemoved} />
                    {widgetAfter(index)}
                </Fragment>
            ))}

            <div ref={sentinelRef} className="flex justify-center py-6 text-sm text-muted-foreground">
                {status === 'fetching-more' && <Spinner className="size-5" />}
                {status === 'exhausted' && publications.length > 0 && 'Ya viste todas las publicaciones'}
                {status === 'error' && (
                    <div className="text-center" role="alert">
                        <p className="mb-2">No se pudieron cargar las publicaciones</p>
                        <Button variant="outline" size="sm" onClick={() => fetchPage(nextPageRef.current)}>Reintentar</Button>
                    </div>
                )}
            </div>
        </>
    );
}
