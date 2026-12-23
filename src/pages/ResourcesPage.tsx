import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ExternalLinkIcon, FileTextIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { PagedList } from '@/components/ui/PagedList';
import { PageHeader } from '@/components/ui/PageHeader';
import { SearchField } from '@/components/ui/SearchField';
import { Sheet } from '@/components/ui/Sheet';
import { Spinner } from '@/components/ui/Spinner';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useCareers, type Career } from '@/hooks/useCareers';
import { useDebounced } from '@/hooks/useDebounced';
import { usePagedList } from '@/hooks/usePagedList';
import { useRole } from '@/hooks/useRole';
import { api } from '@/lib/api';
import { fullDate, timeAgo } from '@/lib/time';

interface Resource {
    id: string;
    title: string;
    description: string | null;
    resource_type: string;
    file_url: string;
    subject_name: string | null;
    created_at: string;
    uploader: { id: string; full_name: string };
    career: Career | null;
}

const TYPES: Record<string, string> = { pdf: 'PDF', resumen: 'Resumen', presentacion: 'Presentación', guia: 'Guía', examen: 'Examen', otro: 'Otro' };
const siteOf = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return 'enlace'; } };

export function ResourcesPage() {
    const { session, user } = useAuth();
    const { isModerator } = useRole();
    const toast = useToast();
    const careers = useCareers();
    const [params] = useSearchParams();
    const [search, setSearch] = useState(params.get('q') ?? '');
    const [type, setType] = useState('');
    const [careerId, setCareerId] = useState('');
    const [sharing, setSharing] = useState(false);
    const [removing, setRemoving] = useState<Resource | null>(null);
    const [busy, setBusy] = useState(false);

    const query = new URLSearchParams({ limit: '20' });
    const term = useDebounced(search.trim());
    if (term) query.set('search', term);
    if (type) query.set('type', type);
    if (careerId) query.set('career_id', careerId);
    const list = usePagedList<Resource>(`/resources?${query}`, 'resources');

    const remove = async () => {
        if (!removing) return;
        setBusy(true);
        try {
            await api(`/resources/${removing.id}`, { method: 'DELETE', token: session?.access_token });
            list.remove(removing.id);
            setRemoving(null);
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'No se pudo eliminar');
        } finally {
            setBusy(false);
        }
    };

    return (
        <>
            <PageHeader title="Recursos" description="Apuntes, guías y exámenes que comparte la comunidad.">
                <Button onClick={() => setSharing(true)}><PlusIcon /> Compartir</Button>
            </PageHeader>
            <div className="space-y-3 border-b px-4 pb-4">
                <SearchField value={search} onChange={setSearch} label="Buscar por título o materia" />
                <div className="flex gap-2">
                    <NativeSelect aria-label="Tipo" className="flex-1" value={type} onChange={e => setType(e.target.value)}>
                        <option value="">Tipo</option>
                        {Object.entries(TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </NativeSelect>
                    <NativeSelect aria-label="Carrera" className="flex-1" value={careerId} onChange={e => setCareerId(e.target.value)}>
                        <option value="">Carrera</option>
                        {careers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </NativeSelect>
                </div>
            </div>

            <PagedList
                list={list}
                label="Recursos"
                empty={<EmptyState icon={FileTextIcon} title="Nada por aquí" description="Comparte el enlace de tus apuntes y ayuda a quien sigue." action={<Button onClick={() => setSharing(true)}>Compartir recurso</Button>} />}
            >
                {resource => (
                    <li key={resource.id} className="relative flex items-start gap-3 border-b px-4 py-4 transition-colors hover:bg-accent">
                        <div className="min-w-0 flex-1">
                            <a href={resource.file_url} target="_blank" rel="noopener noreferrer nofollow" className="font-medium [overflow-wrap:anywhere] after:absolute after:inset-0">
                                {resource.title}<span className="sr-only"> (abre {siteOf(resource.file_url)})</span>
                            </a>
                            {resource.description && <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{resource.description}</p>}
                            <p className="mt-1 text-sm text-muted-foreground">
                                {[TYPES[resource.resource_type] ?? 'Otro', resource.subject_name, resource.career?.name].filter(Boolean).join(' · ')}
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">
                                <Link to={`/profile/${resource.uploader.id}`} className="relative z-10 font-medium text-foreground hover:underline">{resource.uploader.full_name}</Link>{' '}
                                <time dateTime={resource.created_at} title={fullDate(resource.created_at)}>{timeAgo(resource.created_at)}</time>
                            </p>
                        </div>
                        <span className="flex shrink-0 items-center gap-1.5 pt-0.5 text-sm text-muted-foreground"><span className="hidden max-w-36 truncate sm:block">{siteOf(resource.file_url)}</span><ExternalLinkIcon className="size-4" aria-hidden="true" /></span>
                        {(resource.uploader.id === user?.id || isModerator) && (
                            <Button variant="ghost" size="icon-sm" className="relative z-10 text-muted-foreground" onClick={() => setRemoving(resource)} aria-label={`Eliminar ${resource.title}`}><Trash2Icon /></Button>
                        )}
                    </li>
                )}
            </PagedList>

            {sharing && <ShareSheet careers={careers} onClose={() => setSharing(false)} onShared={list.reload} />}
            <ConfirmDialog open={!!removing} onOpenChange={open => { if (!open) setRemoving(null); }} title="¿Eliminar este recurso?" confirmLabel="Eliminar" onConfirm={remove} busy={busy}>
                «{removing?.title}» dejará de aparecer aquí. El archivo original no se toca.
            </ConfirmDialog>
        </>
    );
}

function ShareSheet({ careers, onClose, onShared }: { careers: Career[]; onClose: () => void; onShared: () => void }) {
    const { session, profile } = useAuth();
    const toast = useToast();
    const [form, setForm] = useState({ title: '', file_url: '', resource_type: 'pdf', subject_name: '', career_id: profile?.career_id ?? '', description: '' });
    const [saving, setSaving] = useState(false);
    const set = (field: keyof typeof form) => (e: { target: { value: string } }) => setForm(prev => ({ ...prev, [field]: e.target.value }));

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api('/resources', { method: 'POST', token: session?.access_token, body: JSON.stringify({ ...form, career_id: form.career_id || null }) });
            toast.success('Recurso compartido');
            onShared();
            onClose();
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'No se pudo compartir');
            setSaving(false);
        }
    };

    return (
        <Sheet
            open
            onOpenChange={open => { if (!open) onClose(); }}
            title="Compartir recurso"
            busy={saving}
            footer={<Button type="submit" form="share-resource" className="w-full" disabled={saving || !form.title.trim() || !form.file_url.trim()}>{saving ? <Spinner /> : 'Compartir'}</Button>}
        >
            <form id="share-resource" onSubmit={submit} className="p-4">
                <FieldGroup className="gap-5">
                    <Field className="gap-2"><FieldLabel htmlFor="rs-title">Título</FieldLabel><Input id="rs-title" value={form.title} onChange={set('title')} maxLength={120} required /></Field>
                    <Field className="gap-2">
                        <FieldLabel htmlFor="rs-url">Enlace</FieldLabel>
                        <Input id="rs-url" type="url" inputMode="url" value={form.file_url} onChange={set('file_url')} placeholder="https://" required />
                        <FieldDescription>De Drive, OneDrive u otro sitio. Revisa que cualquiera con el enlace pueda abrirlo.</FieldDescription>
                    </Field>
                    <Field className="gap-2">
                        <FieldLabel htmlFor="rs-type">Tipo</FieldLabel>
                        <NativeSelect id="rs-type" value={form.resource_type} onChange={set('resource_type')}>{Object.entries(TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</NativeSelect>
                    </Field>
                    <Field className="gap-2"><FieldLabel htmlFor="rs-subject">Materia (opcional)</FieldLabel><Input id="rs-subject" value={form.subject_name} onChange={set('subject_name')} maxLength={120} /></Field>
                    <Field className="gap-2">
                        <FieldLabel htmlFor="rs-career">Carrera (opcional)</FieldLabel>
                        <NativeSelect id="rs-career" value={form.career_id} onChange={set('career_id')}><option value="">Todas</option>{careers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</NativeSelect>
                    </Field>
                    <Field className="gap-2"><FieldLabel htmlFor="rs-desc">Descripción (opcional)</FieldLabel><Textarea id="rs-desc" value={form.description} onChange={set('description')} maxLength={500} /></Field>
                </FieldGroup>
            </form>
        </Sheet>
    );
}
