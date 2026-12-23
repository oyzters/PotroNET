import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CloudOffIcon, MapIcon } from 'lucide-react';
import { Traces } from '@/components/brand/Traces';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import type { Career } from '@/hooks/useCareers';
import { SUBJECT_STATUS, visibleStatuses, type Subject, type SubjectStatus } from '@/lib/academics';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

type Statuses = Record<string, SubjectStatus>;
interface Loaded { userId: string; name: string; career: Career | null; subjects: Subject[]; failed?: boolean }

export function RoadmapPage() {
    const { userId: param } = useParams();
    const { session, user } = useAuth();
    const toast = useToast();
    const token = session?.access_token;
    const userId = param ?? user?.id ?? '';
    const isOwn = userId === user?.id;
    const [loaded, setLoaded] = useState<Loaded | null>(null);
    const [statuses, setStatuses] = useState<Statuses>({});
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (!token || !userId) return;
        let active = true;
        (async () => {
            const { profile } = await api<{ profile: { full_name: string; career: Career | null } }>(`/profiles/${userId}`, { token });
            const [catalog, progress] = profile.career
                ? await Promise.all([
                    api<{ subjects: Subject[] }>(`/subjects?career_id=${profile.career.id}`, { token }),
                    api<{ user_subjects: { subject_id: string; status: SubjectStatus }[] }>(`/subjects/user?user_id=${userId}`, { token }),
                ])
                : [{ subjects: [] }, { user_subjects: [] }];
            if (!active) return;
            setStatuses(Object.fromEntries(progress.user_subjects.map(s => [s.subject_id, s.status])));
            setLoaded({ userId, name: profile.full_name, career: profile.career, subjects: catalog.subjects });
        })().catch(() => { if (active) setLoaded({ userId, name: '', career: null, subjects: [], failed: true }); });
        return () => { active = false; };
    }, [token, userId, attempt]);

    const statusOf = (id: string) => statuses[id] ?? 'NO_CURSADA';

    const save = async (changes: Statuses) => {
        const before = Object.fromEntries(Object.keys(changes).map(id => [id, statusOf(id)]));
        setStatuses(prev => ({ ...prev, ...changes }));
        try {
            await api('/subjects/user', { method: 'PATCH', token, body: JSON.stringify({ statuses: changes }) });
        } catch (e) {
            setStatuses(prev => ({ ...prev, ...before }));
            toast.error(e instanceof Error ? e.message : 'No se pudo guardar. Inténtalo de nuevo.');
        }
    };

    if (loaded?.userId !== userId) return <ListSkeleton count={8} />;
    if (loaded.failed) return <EmptyState icon={CloudOffIcon} title="No se pudo cargar" description="Revisa tu conexión." action={<Button variant="outline" onClick={() => setAttempt(n => n + 1)}>Reintentar</Button>} />;
    if (!loaded.career) return isOwn
        ? <EmptyState icon={MapIcon} title="Falta tu carrera" description="Elígela en tu perfil y aquí verás todas tus materias." action={<Button asChild><Link to={`/profile/${userId}`}>Ir a mi perfil</Link></Button>} />
        : <EmptyState icon={MapIcon} title="Sin mapa curricular" description="Esta persona no ha elegido carrera." />;

    const { subjects } = loaded;
    const semesters = [...new Set(subjects.map(s => s.semester))].sort((a, b) => a - b);
    const count = (status: SubjectStatus) => subjects.filter(s => statusOf(s.id) === status).length;
    const approved = count('APROBADA');
    const percent = subjects.length ? Math.round((approved / subjects.length) * 100) : 0;
    const shown = visibleStatuses(isOwn);

    return (
        <div className="space-y-6">
            <header className="corner-cut-lg relative overflow-hidden bg-cobalt p-5 text-white md:p-8">
                <Traces seed={loaded.career.id} height={200} className="text-cobalt-line/50" />
                <div className="relative flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
                    <div className="min-w-0">
                        <h1 className="font-display text-2xl md:text-3xl">{isOwn ? 'Mapa curricular' : `Mapa de ${loaded.name.split(' ')[0]}`}</h1>
                        <p className="mt-1 text-white/85">{loaded.career.name}</p>
                    </div>
                    <p><span className="font-display text-6xl tabular-nums leading-none md:text-7xl">{percent}%</span><span className="mt-1 block text-sm text-white/85">{approved} de {subjects.length} materias aprobadas</span></p>
                </div>
            </header>

            {subjects.length === 0
                ? <EmptyState icon={MapIcon} title="Aún no hay materias" description="Estamos cargando el plan de estudios de esta carrera." />
                : (
                    <>
                        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                            {shown.map(status => (
                                <li key={status} className="flex items-center gap-2"><span className={cn('size-3 rounded-sm', SUBJECT_STATUS[status].color)} aria-hidden="true" />{SUBJECT_STATUS[status].plural}: {count(status)}</li>
                            ))}
                        </ul>
                        {isOwn && <p className="text-sm text-muted-foreground">Toca el estado de una materia para cambiarlo. Se guarda solo.</p>}

                        <div className="grid items-start gap-x-8 gap-y-8 md:grid-cols-2 xl:grid-cols-3">
                            {semesters.map(semester => {
                                const list = subjects.filter(s => s.semester === semester);
                                const pending = list.filter(s => statusOf(s.id) !== 'APROBADA');
                                return (
                                    <section key={semester} aria-labelledby={`semester-${semester}`}>
                                        <div className="flex min-h-9 items-center justify-between gap-3 border-b-2 border-foreground pb-1">
                                            <h2 id={`semester-${semester}`} className="font-display text-lg">Semestre {semester}</h2>
                                            {isOwn && pending.length > 0
                                                ? <Button variant="ghost" size="sm" className="-mr-3.5" onClick={() => save(Object.fromEntries(pending.map(s => [s.id, 'APROBADA'])))}>Aprobar todas</Button>
                                                : <span className="text-sm tabular-nums text-muted-foreground">{list.length - pending.length} de {list.length}</span>}
                                        </div>
                                        <ul>
                                            {list.map(subject => (
                                                <li key={subject.id} className="flex min-h-12 items-center gap-3 border-b py-2">
                                                    <span className={cn('size-3 shrink-0 rounded-sm', SUBJECT_STATUS[statusOf(subject.id)].color)} aria-hidden="true" />
                                                    <span className="min-w-0 flex-1 text-pretty">{subject.name}</span>
                                                    {isOwn ? (
                                                        <select
                                                            value={statusOf(subject.id)}
                                                            onChange={e => save({ [subject.id]: e.target.value as SubjectStatus })}
                                                            aria-label={`Estado de ${subject.name}`}
                                                            className="h-9 shrink-0 cursor-pointer rounded-lg bg-secondary px-2 text-sm hover:bg-input"
                                                        >
                                                            {shown.map(status => <option key={status} value={status}>{SUBJECT_STATUS[status].label}</option>)}
                                                        </select>
                                                    ) : <span className="shrink-0 text-sm text-muted-foreground">{SUBJECT_STATUS[statusOf(subject.id)].label}</span>}
                                                </li>
                                            ))}
                                        </ul>
                                    </section>
                                );
                            })}
                        </div>
                    </>
                )}
        </div>
    );
}
