import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet } from '@/components/ui/Sheet';
import { Spinner } from '@/components/ui/Spinner';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api';
import type { Career, Profile, ScheduleVisibility } from '@/types/profile';

const BIO_MAX = 150;
const SEMESTERS = Array.from({ length: 12 }, (_, i) => String(i + 1));

interface EditProfileSheetProps {
    profile: Profile;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSaved: (profile: Profile) => void;
}

export function EditProfileSheet({ profile, open, onOpenChange, onSaved }: EditProfileSheetProps) {
    const { session } = useAuth();
    const toast = useToast();
    const token = session?.access_token;
    const [careers, setCareers] = useState<Career[]>([]);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [form, setForm] = useState({
        full_name: profile.full_name,
        bio: profile.bio ?? '',
        career_id: profile.career_id ?? '',
        semester: String(profile.semester || 1),
        interests: (profile.interests ?? []).join(', '),
        schedule_visibility: profile.schedule_visibility ?? 'public' as ScheduleVisibility,
    });
    const set = <K extends keyof typeof form>(key: K, value: typeof form[K]) => setForm(prev => ({ ...prev, [key]: value }));

    useEffect(() => {
        api<{ careers: Career[] }>('/careers', { token })
            .then(data => setCareers(data.careers))
            .catch(() => setError('No se pudo cargar la lista de carreras'));
    }, [token]);

    const save = async () => {
        if (!token || !form.full_name.trim()) return;
        setSaving(true);
        setError('');
        try {
            const data = await api<{ profile: Profile }>(`/profiles/${profile.id}`, {
                method: 'PATCH',
                token,
                body: JSON.stringify({
                    ...form,
                    full_name: form.full_name.trim(),
                    bio: form.bio.trim(),
                    career_id: form.career_id || null,
                    semester: Number(form.semester),
                    interests: form.interests.split(',').map(i => i.trim()).filter(Boolean),
                }),
            });
            onSaved(data.profile);
            onOpenChange(false);
            toast.success('Perfil actualizado');
        } catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo guardar el perfil');
        } finally {
            setSaving(false);
        }
    };

    return (
        <Sheet
            open={open}
            onOpenChange={onOpenChange}
            title="Editar perfil"
            busy={saving}
            footer={<Button className="w-full" onClick={save} disabled={saving || !form.full_name.trim()}>{saving ? <Spinner label="Guardando" /> : 'Guardar cambios'}</Button>}
        >
            <FieldGroup className="p-4">
                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                <Field>
                    <FieldLabel htmlFor="edit-name">Nombre</FieldLabel>
                    <Input id="edit-name" value={form.full_name} onChange={e => set('full_name', e.target.value)} maxLength={80} autoComplete="name" />
                </Field>
                <Field>
                    <FieldLabel htmlFor="edit-bio">Biografía</FieldLabel>
                    <Textarea id="edit-bio" value={form.bio} onChange={e => set('bio', e.target.value)} maxLength={BIO_MAX} placeholder="Cuéntanos sobre ti" />
                    <FieldDescription>{form.bio.length}/{BIO_MAX}</FieldDescription>
                </Field>
                <Field>
                    <FieldLabel htmlFor="edit-interests">Intereses</FieldLabel>
                    <Input id="edit-interests" value={form.interests} onChange={e => set('interests', e.target.value)} placeholder="programación, robótica" />
                    <FieldDescription>Separados por comas, hasta 10.</FieldDescription>
                </Field>
                <Field>
                    <FieldLabel htmlFor="edit-career">Carrera</FieldLabel>
                    <Select value={form.career_id} onValueChange={value => set('career_id', value)}>
                        <SelectTrigger id="edit-career"><SelectValue placeholder="Selecciona tu carrera" /></SelectTrigger>
                        <SelectContent className="z-[120]"><SelectGroup>{careers.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectGroup></SelectContent>
                    </Select>
                </Field>
                <Field>
                    <FieldLabel htmlFor="edit-semester">Semestre</FieldLabel>
                    <Select value={form.semester} onValueChange={value => set('semester', value)}>
                        <SelectTrigger id="edit-semester"><SelectValue /></SelectTrigger>
                        <SelectContent className="z-[120]"><SelectGroup>{SEMESTERS.map(s => <SelectItem key={s} value={s}>Semestre {s}</SelectItem>)}</SelectGroup></SelectContent>
                    </Select>
                </Field>
                <Field>
                    <FieldLabel htmlFor="edit-schedule">Quién puede ver tu horario</FieldLabel>
                    <Select value={form.schedule_visibility} onValueChange={value => set('schedule_visibility', value as ScheduleVisibility)}>
                        <SelectTrigger id="edit-schedule"><SelectValue /></SelectTrigger>
                        <SelectContent className="z-[120]"><SelectGroup>
                            <SelectItem value="public">Toda la comunidad</SelectItem>
                            <SelectItem value="followers">Solo quien me sigue</SelectItem>
                            <SelectItem value="private">Solo yo</SelectItem>
                        </SelectGroup></SelectContent>
                    </Select>
                </Field>
            </FieldGroup>
        </Sheet>
    );
}
