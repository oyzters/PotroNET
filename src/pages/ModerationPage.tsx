import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleCheckIcon, HistoryIcon } from 'lucide-react';
import { ActionItem } from '@/components/moderation/ActionItem';
import type { ModerationAction } from '@/components/moderation/actions';
import type { ModerationCategory } from '@/components/moderation/categories';
import { ModerationModal } from '@/components/moderation/ModerationModal';
import { WarnUserModal } from '@/components/moderation/WarnUserModal';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PagedList } from '@/components/ui/PagedList';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs } from '@/components/ui/Tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { usePagedList } from '@/hooks/usePagedList';
import { api } from '@/lib/api';
import { fullDate, timeAgo } from '@/lib/time';

type ReportType = 'publication' | 'comment' | 'user' | 'review';
interface Report {
    id: string;
    report_type: ReportType;
    target_id: string;
    reason: string;
    description: string | null;
    created_at: string;
    reporter: { id: string; full_name: string } | null;
    target: { text: string; media: { type: string; url: string }[]; author: { id: string; full_name: string } | null; path: string | null } | null;
}
interface Overview { stats: { pendingReports: number; actionsToday: number; activeWarnings: number }; recentActions: ModerationAction[] }

const TYPES: Record<ReportType, string> = { publication: 'Publicación', comment: 'Comentario', user: 'Perfil', review: 'Reseña' };
/** Lo que se puede retirar: su ruta en la API y cómo se nombra. */
const REMOVABLE = {
    publication: { path: 'publications', kind: 'publicación' },
    comment: { path: 'comments', kind: 'comentario' },
    review: { path: 'reviews', kind: 'reseña' },
} as const;
const removable = (type: ReportType) => type === 'user' ? null : REMOVABLE[type];
const TABS = [{ id: 'reports', label: 'Reportes' }, { id: 'activity', label: 'Actividad' }] as const;
type Tab = typeof TABS[number]['id'];

export function ModerationPage() {
    const { session } = useAuth();
    const toast = useToast();
    const token = session?.access_token;
    const [tab, setTab] = useState<Tab>('reports');
    const [overview, setOverview] = useState<Overview | null>(null);
    const [acting, setActing] = useState<{ kind: 'remove' | 'warn'; report: Report } | null>(null);
    const [saving, setSaving] = useState<string | null>(null);
    const list = usePagedList<Report>('/moderation/reports?status=pending', 'reports');

    const refresh = useCallback(() => {
        api<Overview>('/moderation/stats', { token }).then(setOverview).catch(() => { /* las cifras son complementarias */ });
    }, [token]);
    useEffect(refresh, [refresh]);

    const resolve = async (report: Report, status: 'resolved' | 'dismissed') => {
        setSaving(report.id);
        try {
            await api(`/moderation/reports/${report.id}`, { method: 'PATCH', token, body: JSON.stringify({ status }) });
            list.remove(report.id);
            refresh();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'No se pudo guardar');
        } finally {
            setSaving(null);
        }
    };

    const remove = async (category: ModerationCategory, reason: string) => {
        const { report } = acting!;
        await api(`/moderation/${removable(report.report_type)!.path}/${report.target_id}/remove`, { method: 'POST', token, body: JSON.stringify({ category, reason }) });
        // La API ya atendió todos los reportes sobre lo mismo
        list.reload();
        refresh();
        toast.success('Contenido retirado');
    };
    const warn = async (category: ModerationCategory, message: string) => {
        const { report } = acting!;
        await api(`/moderation/users/${report.target!.author!.id}/warn`, { method: 'POST', token, body: JSON.stringify({ category, message }) });
        toast.success('Advertencia enviada');
        await resolve(report, 'resolved');
    };

    const stats = overview && [
        { value: overview.stats.pendingReports, label: 'por revisar' },
        { value: overview.stats.actionsToday, label: 'acciones hoy' },
        { value: overview.stats.activeWarnings, label: 'advertencias' },
    ];

    return (
        <>
            <PageHeader title="Moderación" />
            <dl className="grid min-h-16 grid-cols-3 gap-4 px-4 pb-4">
                {stats?.map(({ value, label }) => (
                    <div key={label} className="flex flex-col-reverse"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="font-display text-3xl tabular-nums">{value}</dd></div>
                ))}
            </dl>
            <Tabs label="Moderación" tabs={[...TABS]} value={tab} onChange={setTab} />

            <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
                {tab === 'reports' && (
                    <PagedList list={list} label="Reportes por revisar" empty={<EmptyState icon={CircleCheckIcon} title="Todo revisado" description="Los reportes nuevos aparecen aquí." />}>
                        {report => (
                            <li key={report.id} className="border-b px-4 py-4">
                                <p className="font-semibold">{report.reason}</p>
                                <p className="text-sm text-muted-foreground">
                                    {TYPES[report.report_type]}{report.reporter && <> · reportó <Link to={`/profile/${report.reporter.id}`} className="hover:underline">{report.reporter.full_name}</Link></>} · <time dateTime={report.created_at} title={fullDate(report.created_at)}>{timeAgo(report.created_at)}</time>
                                </p>
                                {report.description && <p className="mt-2 [overflow-wrap:anywhere]">{report.description}</p>}
                                <Target report={report} />
                                <div className="mt-3 flex flex-wrap gap-1.5 *:px-3">
                                    {report.target && removable(report.report_type) && <Button size="sm" variant="destructive" onClick={() => setActing({ kind: 'remove', report })}>Retirar</Button>}
                                    {report.target?.author && <Button size="sm" variant="outline" onClick={() => setActing({ kind: 'warn', report })}>Advertir</Button>}
                                    <Button size="sm" variant="outline" disabled={saving === report.id} onClick={() => resolve(report, 'resolved')}>Atendido</Button>
                                    <Button size="sm" variant="ghost" disabled={saving === report.id} onClick={() => resolve(report, 'dismissed')}>Descartar</Button>
                                </div>
                            </li>
                        )}
                    </PagedList>
                )}
                {tab === 'activity' && (overview?.recentActions.length
                    ? <ul>{overview.recentActions.map(action => <ActionItem key={action.id} action={action} />)}</ul>
                    : <EmptyState icon={HistoryIcon} title="Sin actividad reciente" />)}
            </div>

            {acting?.kind === 'remove' && <ModerationModal isOpen onClose={() => setActing(null)} onConfirm={remove} kind={removable(acting.report.report_type)!.kind} contentPreview={acting.report.target?.text ?? ''} authorName={acting.report.target?.author?.full_name ?? 'Quien la escribió'} />}
            {acting?.kind === 'warn' && <WarnUserModal isOpen onClose={() => setActing(null)} onConfirm={warn} userName={acting.report.target?.author?.full_name ?? ''} />}
        </>
    );
}

function Target({ report: { target } }: { report: Report }) {
    if (!target) return <p className="mt-3 rounded-xl bg-muted p-3 text-sm text-muted-foreground">Lo que se reportó ya no existe.</p>;
    const photo = target.media.find(m => m.type === 'image');
    const body = (
        <>
            {photo && <img src={photo.url} alt="" className="size-16 shrink-0 rounded-lg object-cover" />}
            <span className="min-w-0">
                {target.author && <span className="block font-medium">{target.author.full_name}</span>}
                <span className="line-clamp-4 text-sm [overflow-wrap:anywhere]">{target.text || (target.media.length ? 'Sin texto, solo archivos' : 'Sin texto')}</span>
            </span>
        </>
    );
    const box = 'mt-3 flex gap-3 rounded-xl border p-3';
    return target.path ? <Link to={target.path} className={`${box} transition-colors hover:bg-accent`}>{body}</Link> : <div className={box}>{body}</div>;
}
