import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { GraduationCapIcon, PlusIcon } from 'lucide-react';
import { Rating, reviewCount } from '@/components/professors/Rating';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { PagedList } from '@/components/ui/PagedList';
import { PageHeader } from '@/components/ui/PageHeader';
import { SearchField } from '@/components/ui/SearchField';
import { Sheet } from '@/components/ui/Sheet';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useCareers, type Career } from '@/hooks/useCareers';
import { useDebounced } from '@/hooks/useDebounced';
import { usePagedList } from '@/hooks/usePagedList';
import { api } from '@/lib/api';

export interface Professor {
    id: string;
    full_name: string;
    nickname: string | null;
    department: string | null;
    avg_rating: number;
    total_reviews: number;
    career: Career | null;
}

export function ProfessorsPage() {
    const careers = useCareers();
    const [params] = useSearchParams();
    const [search, setSearch] = useState(params.get('q') ?? '');
    const [careerId, setCareerId] = useState('');
    const [sort, setSort] = useState('rating');
    const [requesting, setRequesting] = useState(false);

    const query = new URLSearchParams({ sort, limit: '20' });
    const term = useDebounced(search.trim());
    if (term) query.set('search', term);
    if (careerId) query.set('career_id', careerId);
    const list = usePagedList<Professor>(`/professors?${query}`, 'professors');

    return (
        <>
            <PageHeader title="Profesores" description="Lee reseñas anónimas antes de inscribirte y deja la tuya." />
            <div className="space-y-3 border-b px-4 pb-4">
                <SearchField value={search} onChange={setSearch} label="Buscar por nombre o apodo" />
                <div className="flex gap-2">
                    <NativeSelect aria-label="Carrera" className="flex-1" value={careerId} onChange={e => setCareerId(e.target.value)}>
                        <option value="">Carrera</option>
                        {careers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </NativeSelect>
                    <NativeSelect aria-label="Orden" className="flex-1" value={sort} onChange={e => setSort(e.target.value)}>
                        <option value="rating">Calificación</option>
                        <option value="reviews">Reseñas</option>
                        <option value="name">Nombre</option>
                    </NativeSelect>
                </div>
            </div>

            <PagedList
                list={list}
                label="Profesores"
                empty={<EmptyState icon={GraduationCapIcon} title="No encontramos a nadie" description="Revisa el nombre o pide que lo agreguemos." action={<Button onClick={() => setRequesting(true)}>Pedir que lo agreguen</Button>} />}
            >
                {professor => (
                    <li key={professor.id}>
                        <Link to={`/professors/${professor.id}`} className="flex items-center gap-3 border-b px-4 py-3 transition-colors hover:bg-accent">
                            <Avatar name={professor.full_name} />
                            <span className="min-w-0 flex-1">
                                <span className="block truncate font-medium">{professor.full_name}</span>
                                <span className="block truncate text-sm text-muted-foreground">
                                    {[professor.nickname && `«${professor.nickname}»`, professor.career?.name ?? professor.department, reviewCount(professor.total_reviews)].filter(Boolean).join(' · ')}
                                </span>
                            </span>
                            <Rating value={professor.avg_rating} total={professor.total_reviews} />
                        </Link>
                    </li>
                )}
            </PagedList>

            {!!list.items?.length && (
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-6">
                    <p className="text-sm text-muted-foreground">¿Falta alguien en la lista?</p>
                    <Button variant="outline" onClick={() => setRequesting(true)}><PlusIcon /> Pedir que lo agreguen</Button>
                </div>
            )}
            <RequestSheet open={requesting} onOpenChange={setRequesting} careers={careers} initialName={term} key={String(requesting)} />
        </>
    );
}

function RequestSheet({ open, onOpenChange, careers, initialName }: { open: boolean; onOpenChange: (open: boolean) => void; careers: Career[]; initialName: string }) {
    const { session } = useAuth();
    const toast = useToast();
    const [form, setForm] = useState({ professor_name: initialName, nickname: '', department: '', career_id: '' });
    const [sending, setSending] = useState(false);
    const set = (field: keyof typeof form) => (e: { target: { value: string } }) => setForm(prev => ({ ...prev, [field]: e.target.value }));

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setSending(true);
        try {
            await api('/professors/requests', { method: 'POST', token: session?.access_token, body: JSON.stringify({ ...form, career_id: form.career_id || null }) });
            toast.success('Solicitud enviada. La revisamos antes de publicar el perfil.');
            onOpenChange(false);
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'No se pudo enviar la solicitud');
            setSending(false);
        }
    };

    return (
        <Sheet
            open={open}
            onOpenChange={onOpenChange}
            title="Agregar profesor"
            description="Revisamos cada solicitud antes de publicarla."
            busy={sending}
            footer={<Button type="submit" form="professor-request" className="w-full" disabled={sending || form.professor_name.trim().length < 3}>{sending ? <Spinner /> : 'Enviar solicitud'}</Button>}
        >
            <form id="professor-request" onSubmit={submit} className="p-4">
                <FieldGroup className="gap-5">
                    <Field className="gap-2"><FieldLabel htmlFor="pr-name">Nombre completo</FieldLabel><Input id="pr-name" value={form.professor_name} onChange={set('professor_name')} maxLength={120} required /></Field>
                    <Field className="gap-2"><FieldLabel htmlFor="pr-nick">Apodo (opcional)</FieldLabel><Input id="pr-nick" value={form.nickname} onChange={set('nickname')} maxLength={40} /></Field>
                    <Field className="gap-2"><FieldLabel htmlFor="pr-dept">Departamento (opcional)</FieldLabel><Input id="pr-dept" value={form.department} onChange={set('department')} maxLength={120} /></Field>
                    <Field className="gap-2">
                        <FieldLabel htmlFor="pr-career">Carrera (opcional)</FieldLabel>
                        <NativeSelect id="pr-career" value={form.career_id} onChange={set('career_id')}>
                            <option value="">Sin especificar</option>
                            {careers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </NativeSelect>
                    </Field>
                </FieldGroup>
            </form>
        </Sheet>
    );
}
