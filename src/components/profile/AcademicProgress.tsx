import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Skeleton } from '@/components/ui/Skeleton';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

interface Subject { id: string; name: string; semester: number }
type Status = 'APROBADA' | 'CURSANDO' | 'REPROBADA' | 'NO_CURSADA';

const STATUS: Record<Status, { label: string; color: string }> = {
    APROBADA: { label: 'Aprobadas', color: 'bg-success' },
    CURSANDO: { label: 'Cursando', color: 'bg-warning' },
    REPROBADA: { label: 'Reprobadas', color: 'bg-destructive' },
    NO_CURSADA: { label: 'Sin cursar', color: 'bg-input' },
};

export function AcademicProgress({ userId, careerId }: { userId: string; careerId: string }) {
    const { session } = useAuth();
    const token = session?.access_token;
    const [subjects, setSubjects] = useState<Subject[] | null>(null);
    const [statuses, setStatuses] = useState<Record<string, Status>>({});
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        if (!token) return;
        let active = true;
        Promise.all([
            api<{ subjects: Subject[] }>(`/subjects?career_id=${careerId}`, { token }),
            api<{ user_subjects: { subject_id: string; status: Status }[] }>(`/subjects/user?user_id=${userId}`, { token }),
        ]).then(([catalog, progress]) => {
            if (!active) return;
            setSubjects(catalog.subjects);
            setStatuses(Object.fromEntries(progress.user_subjects.map(s => [s.subject_id, s.status])));
        }).catch(() => { if (active) setFailed(true); });
        return () => { active = false; };
    }, [token, userId, careerId]);

    if (failed) return <p className="text-sm text-muted-foreground">No se pudo cargar el avance académico.</p>;
    if (!subjects) return <Skeleton className="h-32 w-full rounded-xl" />;
    if (subjects.length === 0) return <p className="text-sm text-muted-foreground">Esta carrera aún no tiene materias registradas.</p>;

    const statusOf = (id: string) => statuses[id] ?? 'NO_CURSADA';
    const count = (status: Status) => subjects.filter(s => statusOf(s.id) === status).length;
    const semesters = [...new Set(subjects.map(s => s.semester))].sort((a, b) => a - b);
    const percent = Math.round((count('APROBADA') / subjects.length) * 100);

    return (
        <section aria-label="Avance académico" className="space-y-4">
            <div className="flex items-baseline justify-between">
                <h2 className="font-semibold">Avance académico</h2>
                <Link to={`/roadmap/${userId}`} className="text-sm font-medium text-primary hover:underline">Ver mapa curricular</Link>
            </div>
            <p><span className="text-3xl font-bold tabular-nums">{percent}%</span> <span className="text-sm text-muted-foreground">{count('APROBADA')} de {subjects.length} materias aprobadas</span></p>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                {(Object.keys(STATUS) as Status[]).map(status => (
                    <li key={status} className="flex items-center gap-1.5">
                        <span className={cn('size-2.5 rounded-sm', STATUS[status].color)} aria-hidden="true" />
                        {STATUS[status].label}: {count(status)}
                    </li>
                ))}
            </ul>
            <ol className="space-y-2">
                {semesters.map(semester => (
                    <li key={semester} className="flex items-center gap-3">
                        <span className="w-24 shrink-0 text-sm text-muted-foreground">Semestre {semester}</span>
                        <span className="flex flex-1 gap-1">
                            {subjects.filter(s => s.semester === semester).map(subject => (
                                <span key={subject.id} title={subject.name} className={cn('h-3 flex-1 rounded-sm', STATUS[statusOf(subject.id)].color)} />
                            ))}
                        </span>
                    </li>
                ))}
            </ol>
        </section>
    );
}
