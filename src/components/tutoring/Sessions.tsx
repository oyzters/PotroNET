import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarIcon, CloudOffIcon, MessageCircleIcon } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';
import { localToday } from '@/lib/availability';
import { cn } from '@/lib/utils';
import type { SessionStatus, TutoringSession } from './types';

const STATUS: Record<SessionStatus, { label: string; className: string }> = {
    pending: { label: 'Por confirmar', className: 'bg-warning text-warning-foreground' },
    confirmed: { label: 'Confirmada', className: 'bg-success text-success-foreground' },
    completed: { label: 'Terminada', className: 'bg-secondary text-muted-foreground' },
    cancelled: { label: 'Cancelada', className: 'bg-secondary text-muted-foreground' },
};

export function Sessions({ onExplore }: { onExplore: () => void }) {
    const { session, user } = useAuth();
    const toast = useToast();
    const token = session?.access_token;
    const [sessions, setSessions] = useState<TutoringSession[] | null>(null);
    const [failed, setFailed] = useState(false);
    const [saving, setSaving] = useState<string | null>(null);
    const [cancelling, setCancelling] = useState<TutoringSession | null>(null);

    const load = useCallback(() => {
        api<{ sessions: TutoringSession[] }>('/tutoring/sessions', { token })
            .then(data => { setSessions(data.sessions); setFailed(false); })
            .catch(() => setFailed(true));
    }, [token]);
    useEffect(load, [load]);

    const change = async (id: string, status: SessionStatus) => {
        setSaving(id);
        try {
            const data = await api<{ session: TutoringSession }>(`/tutoring/sessions/${id}`, { method: 'PATCH', token, body: JSON.stringify({ status }) });
            setSessions(prev => prev?.map(s => s.id === id ? data.session : s) ?? null);
            setCancelling(null);
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'No se pudo guardar');
            load();
        } finally {
            setSaving(null);
        }
    };

    if (failed && !sessions) return <EmptyState icon={CloudOffIcon} title="No se pudo cargar" description="Revisa tu conexión." action={<Button variant="outline" onClick={load}>Reintentar</Button>} />;
    if (!sessions) return <ListSkeleton count={4} />;
    if (sessions.length === 0) return <EmptyState icon={CalendarIcon} title="Sin sesiones agendadas" description="Aquí verás las que pidas y las que te pidan." action={<Button onClick={onExplore}>Ver tutorías</Button>} />;

    const today = localToday();
    const isOpen = (s: TutoringSession) => s.status === 'confirmed' || (s.status === 'pending' && s.session_date >= today);
    const byDate = (a: TutoringSession, b: TutoringSession) => `${a.session_date}${a.time_start}`.localeCompare(`${b.session_date}${b.time_start}`);
    const groups = [
        { title: 'Próximas', items: sessions.filter(isOpen).sort(byDate) },
        { title: 'Anteriores', items: sessions.filter(s => !isOpen(s)) },
    ].filter(group => group.items.length > 0);

    return (
        <>
            {groups.map(({ title, items }) => (
                <section key={title} aria-label={title}>
                    <h2 className="px-4 pb-1 pt-5 font-display text-lg">{title}</h2>
                    <ul>
                        {items.map(item => {
                            const teaching = item.tutor.id === user?.id;
                            const other = teaching ? item.student : item.tutor;
                            const busy = saving === item.id;
                            const overdue = item.status === 'pending' && item.session_date < today;
                            const date = new Date(`${item.session_date}T12:00:00`);
                            return (
                                <li key={item.id} className="flex gap-4 border-b px-4 py-4">
                                    <p className="w-12 shrink-0 text-center">
                                        <span className="block text-sm capitalize text-muted-foreground">{date.toLocaleDateString('es-MX', { month: 'short' })}</span>
                                        <span className="block font-display text-3xl tabular-nums">{date.getDate()}</span>
                                    </p>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h3 className="font-semibold">{item.offer.subject_name}</h3>
                                            <span className={cn('rounded-md px-1.5 py-0.5 text-xs font-medium', STATUS[overdue ? 'cancelled' : item.status].className)}>{overdue ? 'Sin respuesta' : STATUS[item.status].label}</span>
                                        </div>
                                        <p className="text-sm text-muted-foreground">
                                            <span className="capitalize">{date.toLocaleDateString('es-MX', { weekday: 'long' })}</span>, de {item.time_start.slice(0, 5)} a {item.time_end.slice(0, 5)}{item.location && ` en ${item.location}`}
                                        </p>
                                        <Link to={`/profile/${other.id}`} className="mt-2 flex items-center gap-2 text-sm hover:underline"><Avatar name={other.full_name} url={other.avatar_url} size="xs" />{teaching ? 'Le das clase a' : 'Te da clase'} {other.full_name}</Link>
                                        {item.notes && <p className="mt-2 rounded-lg bg-muted p-3 text-sm [overflow-wrap:anywhere]">{item.notes}</p>}
                                        {isOpen(item) && (
                                            <div className="mt-3 flex flex-wrap gap-1.5 *:px-3">
                                                {teaching && item.status === 'pending' && <Button size="sm" disabled={busy} onClick={() => change(item.id, 'confirmed')}>Confirmar</Button>}
                                                {teaching && item.status === 'confirmed' && item.session_date <= today && <Button size="sm" disabled={busy} onClick={() => change(item.id, 'completed')}>Marcar terminada</Button>}
                                                <Button size="sm" variant="outline" asChild><Link to={`/messages/${other.id}`}><MessageCircleIcon /> Mensaje</Link></Button>
                                                <Button size="sm" variant="ghost" disabled={busy} onClick={() => setCancelling(item)}>{teaching && item.status === 'pending' ? 'Rechazar' : 'Cancelar'}</Button>
                                            </div>
                                        )}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            ))}
            <ConfirmDialog open={!!cancelling} onOpenChange={open => { if (!open) setCancelling(null); }} title="¿Cancelar esta sesión?" confirmLabel="Cancelar sesión" onConfirm={() => cancelling && change(cancelling.id, 'cancelled')} busy={!!saving}>
                Le avisaremos a la otra persona. Si cambian de idea, hay que pedirla otra vez.
            </ConfirmDialog>
        </>
    );
}
