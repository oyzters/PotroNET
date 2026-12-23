import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckIcon, SearchIcon } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { FormError } from '@/components/auth/fields';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { fold } from '@/lib/text';
import { cn } from '@/lib/utils';
import type { Career } from '@/types/profile';

const BIO_MAX = 150;
const SEMESTERS = Array.from({ length: 12 }, (_, i) => i + 1);

export function OnboardingPage() {
    const { session, profile, refreshProfile } = useAuth();
    const navigate = useNavigate();
    const token = session?.access_token;
    const [step, setStep] = useState<'career' | 'about'>('career');
    const [careers, setCareers] = useState<Career[] | null>(null);
    const [query, setQuery] = useState('');
    const [careerId, setCareerId] = useState('');
    const [semester, setSemester] = useState(0);
    const [bio, setBio] = useState('');
    const [interests, setInterests] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (profile?.career_id) navigate('/feed', { replace: true });
    }, [profile?.career_id, navigate]);

    useEffect(() => {
        if (!token) return;
        api<{ careers: Career[] }>('/careers', { token })
            .then(data => { setCareers(data.careers); setError(''); })
            .catch(() => setError('No se pudo cargar la lista de carreras.'));
    }, [token, attempt]);

    const matches = useMemo(() => careers?.filter(c => fold(c.name).includes(fold(query.trim()))) ?? [], [careers, query]);

    const save = async () => {
        if (!token || !profile) return;
        setSaving(true);
        setError('');
        try {
            await api(`/profiles/${profile.id}`, {
                method: 'PATCH',
                token,
                body: JSON.stringify({
                    career_id: careerId,
                    semester,
                    bio: bio.trim(),
                    interests: interests.split(',').map(i => i.trim()).filter(Boolean),
                }),
            });
            await refreshProfile();
            navigate('/feed', { replace: true });
        } catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo guardar tu perfil');
            setSaving(false);
        }
    };

    if (step === 'about') {
        return (
            <AuthLayout title="Preséntate" description="Es opcional. Lo puedes cambiar después en tu perfil.">
                <FieldGroup className="gap-5">
                    <FormError>{error}</FormError>
                    <Field className="gap-2">
                        <FieldLabel htmlFor="bio">Biografía</FieldLabel>
                        <Textarea id="bio" value={bio} onChange={e => setBio(e.target.value)} maxLength={BIO_MAX} />
                        <FieldDescription>{bio.length}/{BIO_MAX}</FieldDescription>
                    </Field>
                    <Field className="gap-2">
                        <FieldLabel htmlFor="interests">Intereses</FieldLabel>
                        <Input id="interests" value={interests} onChange={e => setInterests(e.target.value)} placeholder="programación, robótica" className="h-11 md:text-base" />
                        <FieldDescription>Separados por comas, hasta 10.</FieldDescription>
                    </Field>
                    <div className="flex gap-3">
                        <Button size="lg" variant="outline" onClick={() => setStep('career')} disabled={saving}>Atrás</Button>
                        <Button size="lg" className="flex-1" onClick={save} disabled={saving}>{saving ? <Spinner label="Guardando" /> : 'Entrar a PotroNET'}</Button>
                    </div>
                </FieldGroup>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout title="¿Qué estudias?" description="Con esto te sugerimos gente y armamos tu mapa curricular.">
            <FieldGroup className="gap-5">
                <FormError>{error && <>{error} {!careers && <button type="button" className="font-semibold underline" onClick={() => setAttempt(n => n + 1)}>Reintentar</button>}</>}</FormError>
                <fieldset>
                    <legend className="mb-2 text-sm font-medium">Carrera</legend>
                    <div className="relative">
                        <SearchIcon className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground" aria-hidden="true" />
                        <Input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar carrera" aria-label="Buscar carrera" className="h-11 pl-9 md:text-base" />
                    </div>
                    <div className="mt-2 h-60 divide-y overflow-y-auto rounded-lg border">
                        {!careers && !error && Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="m-3 h-5" />)}
                        {matches.map(career => (
                            <label key={career.id} className={cn('flex min-h-12 cursor-pointer items-center gap-3 px-3 py-2 text-sm has-focus-visible:bg-accent', careerId === career.id ? 'bg-tint font-semibold text-primary' : 'hover:bg-accent')}>
                                <input type="radio" name="career" value={career.id} checked={careerId === career.id} onChange={() => setCareerId(career.id)} className="sr-only" />
                                <span className="flex-1">{career.name}</span>
                                {careerId === career.id && <CheckIcon className="size-4" aria-hidden="true" />}
                            </label>
                        ))}
                        {careers && matches.length === 0 && <p className="p-4 text-sm text-muted-foreground">Ninguna carrera coincide con «{query.trim()}».</p>}
                    </div>
                </fieldset>
                <fieldset>
                    <legend className="mb-2 text-sm font-medium">Semestre</legend>
                    <div className="grid grid-cols-6 gap-2">
                        {SEMESTERS.map(n => (
                            <label key={n} className={cn('corner-cut flex h-11 cursor-pointer items-center justify-center border font-display text-lg has-focus-visible:ring-3 has-focus-visible:ring-ring/50', semester === n ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-accent')}>
                                <input type="radio" name="semester" value={n} checked={semester === n} onChange={() => setSemester(n)} className="sr-only" />
                                {n}
                            </label>
                        ))}
                    </div>
                </fieldset>
                <Button size="lg" onClick={() => setStep('about')} disabled={!careerId || !semester}>Continuar</Button>
            </FieldGroup>
        </AuthLayout>
    );
}
