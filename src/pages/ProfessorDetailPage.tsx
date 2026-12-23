import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeftIcon, CloudOffIcon, FlagIcon, GraduationCapIcon, MessageSquareIcon, StarIcon } from 'lucide-react';
import { Traces } from '@/components/brand/Traces';
import { ReportSheet } from '@/components/feed/ReportSheet';
import { reviewCount } from '@/components/professors/Rating';
import { ReviewSheet, type Review } from '@/components/professors/ReviewSheet';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/input';
import { Sheet } from '@/components/ui/Sheet';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { api, ApiError } from '@/lib/api';
import { fullDate, timeAgo } from '@/lib/time';
import type { Professor } from './ProfessorsPage';

type Count = [string, number];
interface Detail { professor: Professor; reviews: Review[]; aggregated: { topQualities: Count[]; topWeaknesses: Count[] } }
interface Loaded { id: string; detail: Detail | null; mine: Review | null; missing?: boolean }

export function ProfessorDetailPage() {
    const { id = '' } = useParams();
    const { session } = useAuth();
    const token = session?.access_token;
    const navigate = useNavigate();
    const [loaded, setLoaded] = useState<Loaded | null>(null);
    const [panel, setPanel] = useState<'review' | 'nickname' | null>(null);
    const [reported, setReported] = useState<string | null>(null);

    const load = useCallback(() => {
        if (!token) return;
        Promise.all([
            api<Detail>(`/professors/${id}`, { token }),
            api<{ review: Review | null }>(`/professors/reviews?professor_id=${id}`, { token }),
        ])
            .then(([detail, { review }]) => setLoaded({ id, detail, mine: review }))
            .catch(e => setLoaded({ id, detail: null, mine: null, missing: e instanceof ApiError && [400, 404].includes(e.status) }));
    }, [id, token]);
    useEffect(load, [load]);

    const back = <Button variant="ghost" size="icon" className="-ml-2" onClick={() => window.history.length > 1 ? navigate(-1) : navigate('/professors')} aria-label="Volver"><ArrowLeftIcon /></Button>;
    if (loaded?.id !== id) return <><div className="flex h-14 items-center px-4">{back}</div><ListSkeleton count={5} /></>;
    if (!loaded.detail) return (
        <>
            <div className="flex h-14 items-center px-4">{back}</div>
            {loaded.missing
                ? <EmptyState icon={GraduationCapIcon} title="No encontramos ese perfil" description="Puede que ya no esté en la lista." />
                : <EmptyState icon={CloudOffIcon} title="No se pudo cargar" description="Revisa tu conexión." action={<Button variant="outline" onClick={load}>Reintentar</Button>} />}
        </>
    );

    const { detail: { professor, reviews, aggregated }, mine } = loaded;
    const rated = professor.total_reviews > 0;

    return (
        <>
            <header className="relative overflow-hidden bg-cobalt px-4 pb-6 pt-2 text-white">
                <Traces seed={professor.id} height={220} className="text-cobalt-line/50" />
                <div className="relative">
                    <Button variant="ghost" size="icon" className="-ml-2 text-white hover:bg-white/15 hover:text-white" onClick={() => window.history.length > 1 ? navigate(-1) : navigate('/professors')} aria-label="Volver"><ArrowLeftIcon /></Button>
                    <div className="mt-2 flex items-end justify-between gap-4">
                        <div className="min-w-0">
                            <h1 className="font-display text-3xl text-balance">{professor.full_name}</h1>
                            {professor.nickname && <p className="mt-1 font-semibold text-electric">«{professor.nickname}»</p>}
                            <p className="mt-1 text-white/85">{[professor.career?.name, professor.department].filter(Boolean).join(' · ') || 'Sin departamento'}</p>
                        </div>
                        <p className="shrink-0 text-right">
                            <span className="block font-display text-6xl tabular-nums leading-none">{rated ? Number(professor.avg_rating).toFixed(1) : '–'}</span>
                            <span className="text-sm text-white/85">{rated ? `de 5, ${reviewCount(professor.total_reviews)}` : 'Sin reseñas'}</span>
                        </p>
                    </div>
                </div>
            </header>

            <div className="flex flex-wrap gap-2 border-b px-4 py-4">
                <Button onClick={() => setPanel('review')}><StarIcon /> {mine ? 'Editar tu reseña' : 'Escribir reseña'}</Button>
                <Button variant="outline" onClick={() => setPanel('nickname')}>Sugerir apodo</Button>
            </div>

            {(aggregated.topQualities.length > 0 || aggregated.topWeaknesses.length > 0) && (
                <div className="grid gap-6 border-b px-4 py-5 sm:grid-cols-2">
                    <Mentions title="Lo bueno" items={aggregated.topQualities} total={reviews.length} bar="bg-success" />
                    <Mentions title="Lo que puede mejorar" items={aggregated.topWeaknesses} total={reviews.length} bar="bg-warning" />
                </div>
            )}

            <section aria-labelledby="reviews-title">
                <h2 id="reviews-title" className="px-4 pt-5 font-display text-xl">Reseñas</h2>
                {reviews.length === 0
                    ? <EmptyState icon={MessageSquareIcon} title="Aún no hay reseñas" description="Si ya te dio clase, la tuya ayuda a quien viene." />
                    : <ul>{reviews.map(review => <ReviewItem key={review.id} review={review} mine={review.id === mine?.id} onReport={() => setReported(review.id)} />)}</ul>}
            </section>

            {panel === 'review' && <ReviewSheet open onOpenChange={open => { if (!open) setPanel(null); }} professorId={id} current={mine} onSaved={load} />}
            {panel === 'nickname' && <NicknameSheet professorId={id} onClose={() => setPanel(null)} />}
            <ReportSheet open={!!reported} onOpenChange={open => { if (!open) setReported(null); }} type="review" targetId={reported ?? ''} />
        </>
    );
}

function Mentions({ title, items, total, bar }: { title: string; items: Count[]; total: number; bar: string }) {
    if (items.length === 0) return null;
    return (
        <section>
            <h2 className="mb-3 font-semibold">{title}</h2>
            <ul className="space-y-3">
                {items.map(([label, count]) => (
                    <li key={label}>
                        <p className="flex justify-between gap-3 text-sm"><span className="first-letter:uppercase">{label}</span><span className="tabular-nums text-muted-foreground">{count} de {total}</span></p>
                        <div className="mt-1 h-1.5 rounded-full bg-muted"><div className={`h-full rounded-full ${bar}`} style={{ width: `${Math.min(100, (count / total) * 100)}%` }} /></div>
                    </li>
                ))}
            </ul>
        </section>
    );
}

function ReviewItem({ review, mine, onReport }: { review: Review; mine: boolean; onReport: () => void }) {
    const tags = [...review.qualities ?? [], ...review.weaknesses ?? []];
    return (
        <li className="border-b px-4 py-4">
            <div className="flex items-center gap-2 text-sm">
                <span className="flex items-center gap-1 text-base font-semibold tabular-nums"><StarIcon className="size-4 fill-rating text-rating" aria-hidden="true" />{Number(review.overall_rating).toFixed(1)}</span>
                {review.subject_name && <span className="truncate font-medium">{review.subject_name}</span>}
                <time dateTime={review.created_at} title={fullDate(review.created_at)} className="shrink-0 text-muted-foreground">{timeAgo(review.created_at)}</time>
                {mine
                    ? <span className="ml-auto rounded-md bg-tint px-1.5 py-0.5 text-xs font-medium text-primary">Tu reseña</span>
                    : <Button variant="ghost" size="icon-sm" className="ml-auto text-muted-foreground" onClick={onReport} aria-label="Reportar reseña"><FlagIcon /></Button>}
            </div>
            {review.comment && <p className="mt-2 whitespace-pre-wrap [overflow-wrap:anywhere]">{review.comment}</p>}
            {tags.length > 0 && <p className="mt-2 text-sm text-muted-foreground first-letter:uppercase">{tags.join(', ')}</p>}
        </li>
    );
}

function NicknameSheet({ professorId, onClose }: { professorId: string; onClose: () => void }) {
    const { session } = useAuth();
    const toast = useToast();
    const [nickname, setNickname] = useState('');
    const [sending, setSending] = useState(false);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setSending(true);
        try {
            await api(`/professors/${professorId}/nickname-suggestions`, { method: 'POST', token: session?.access_token, body: JSON.stringify({ nickname }) });
            toast.success('Sugerencia enviada. La revisamos antes de mostrarla.');
            onClose();
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'No se pudo enviar la sugerencia');
            setSending(false);
        }
    };

    return (
        <Sheet open onOpenChange={open => { if (!open) onClose(); }} title="Sugerir apodo" description="¿Cómo le dicen en clase? Lo revisamos antes de mostrarlo." size="sm" busy={sending}>
            <form onSubmit={submit} className="space-y-3 p-4">
                <Input value={nickname} onChange={e => setNickname(e.target.value)} maxLength={40} aria-label="Apodo" autoFocus />
                <Button type="submit" className="w-full" disabled={sending || !nickname.trim()}>{sending ? <Spinner /> : 'Enviar sugerencia'}</Button>
            </form>
        </Sheet>
    );
}
