import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpenIcon, CalendarIcon, PlusIcon } from 'lucide-react';
import { OfferSheet } from '@/components/tutoring/OfferSheet';
import { RequestSheet } from '@/components/tutoring/RequestSheet';
import { Sessions } from '@/components/tutoring/Sessions';
import type { Offer } from '@/components/tutoring/types';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { PagedList } from '@/components/ui/PagedList';
import { PageHeader } from '@/components/ui/PageHeader';
import { SearchField } from '@/components/ui/SearchField';
import { Tabs } from '@/components/ui/Tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useDebounced } from '@/hooks/useDebounced';
import { usePagedList } from '@/hooks/usePagedList';
import { api } from '@/lib/api';
import { describeSchedule } from '@/lib/availability';

const TABS = [{ id: 'offers', label: 'Tutorías' }, { id: 'sessions', label: 'Mis sesiones' }] as const;
type Tab = typeof TABS[number]['id'];

export function TutoringPage() {
    const [params, setParams] = useSearchParams();
    const tab: Tab = params.get('tab') === 'sessions' ? 'sessions' : 'offers';
    const setTab = (next: Tab) => setParams(next === 'sessions' ? { tab: next } : {}, { replace: true });
    const [offering, setOffering] = useState(false);
    const [created, setCreated] = useState(0);

    return (
        <>
            <PageHeader title="Tutorías" description="Aprende con alguien que ya pasó la materia, o ayuda tú.">
                <Button onClick={() => setOffering(true)}><PlusIcon /> Ofrecer</Button>
            </PageHeader>
            <Tabs label="Tutorías" tabs={[...TABS]} value={tab} onChange={setTab} />
            <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
                {tab === 'offers' ? <Offers key={created} initialSearch={params.get('q') ?? ''} onOffer={() => setOffering(true)} onRequested={() => setTab('sessions')} /> : <Sessions onExplore={() => setTab('offers')} />}
            </div>
            {offering && <OfferSheet onClose={() => setOffering(false)} onCreated={() => { setTab('offers'); setCreated(n => n + 1); }} />}
        </>
    );
}

function Offers({ initialSearch, onOffer, onRequested }: { initialSearch: string; onOffer: () => void; onRequested: () => void }) {
    const { session, user } = useAuth();
    const toast = useToast();
    const [search, setSearch] = useState(initialSearch);
    const [requesting, setRequesting] = useState<Offer | null>(null);
    const [removing, setRemoving] = useState<Offer | null>(null);
    const [busy, setBusy] = useState(false);
    const term = useDebounced(search.trim());
    const list = usePagedList<Offer>(`/tutoring?limit=20${term ? `&subject=${encodeURIComponent(term)}` : ''}`, 'offers');

    const remove = async () => {
        if (!removing) return;
        setBusy(true);
        try {
            await api(`/tutoring/${removing.id}`, { method: 'DELETE', token: session?.access_token });
            list.remove(removing.id);
            setRemoving(null);
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'No se pudo retirar');
        } finally {
            setBusy(false);
        }
    };

    return (
        <>
            <div className="border-b p-4"><SearchField value={search} onChange={setSearch} label="Buscar por materia" /></div>
            <PagedList
                list={list}
                label="Tutorías disponibles"
                empty={<EmptyState icon={BookOpenIcon} title={term ? `Nadie ofrece «${term}»` : 'Aún no hay tutorías'} description="¿Se te da bien una materia? Ofrécela tú." action={<Button onClick={onOffer}>Ofrecer tutoría</Button>} />}
            >
                {offer => {
                    const own = offer.tutor.id === user?.id;
                    const schedule = describeSchedule(offer.schedule);
                    return (
                        <li key={offer.id} className="border-b px-4 py-4">
                            <div className="flex items-start justify-between gap-3">
                                <h2 className="min-w-0 pt-1 font-semibold [overflow-wrap:anywhere]">{offer.subject_name}</h2>
                                {own
                                    ? <Button size="sm" variant="outline" onClick={() => setRemoving(offer)}>Retirar</Button>
                                    : <Button size="sm" onClick={() => setRequesting(offer)} aria-label={`Pedir tutoría de ${offer.subject_name}`}>Pedir</Button>}
                            </div>
                            {offer.description && <p className="mt-1 [overflow-wrap:anywhere]">{offer.description}</p>}
                            {schedule && <p className="mt-2 flex items-start gap-2 text-sm text-muted-foreground"><CalendarIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{schedule}</p>}
                            <Link to={`/profile/${offer.tutor.id}`} className="mt-2 flex w-fit max-w-full items-center gap-2 text-sm hover:underline">
                                <Avatar name={offer.tutor.full_name} url={offer.tutor.avatar_url} size="xs" />
                                <span className="truncate">{own ? 'La das tú' : offer.tutor.full_name}{!own && offer.tutor.career && <span className="text-muted-foreground"> · {offer.tutor.career.name}</span>}</span>
                            </Link>
                        </li>
                    );
                }}
            </PagedList>
            {requesting && <RequestSheet offer={requesting} onClose={() => setRequesting(null)} onRequested={onRequested} />}
            <ConfirmDialog open={!!removing} onOpenChange={open => { if (!open) setRemoving(null); }} title="¿Retirar esta tutoría?" confirmLabel="Retirar" onConfirm={remove} busy={busy}>
                Dejará de aparecer en la lista. Las sesiones que ya agendaste siguen en pie.
            </ConfirmDialog>
        </>
    );
}
