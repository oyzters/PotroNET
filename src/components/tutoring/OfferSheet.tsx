import { useState, type FormEvent } from 'react';
import { PlusIcon, XIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Sheet } from '@/components/ui/Sheet';
import { Spinner } from '@/components/ui/Spinner';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';
import { formatSlots, plusHour, WEEK, type Slot } from '@/lib/availability';

const MAX_SLOTS = 3;

export function OfferSheet({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
    const { session } = useAuth();
    const toast = useToast();
    const [subject, setSubject] = useState('');
    const [description, setDescription] = useState('');
    const [slots, setSlots] = useState<Slot[]>([{ days: [], start: '16:00', end: '18:00' }]);
    const [saving, setSaving] = useState(false);

    const change = (index: number, next: Partial<Slot>) => setSlots(prev => prev.map((slot, i) => i === index ? { ...slot, ...next } : slot));
    const noDays = slots.some(s => s.days.length === 0);
    const wrongHours = slots.some(s => !s.start || s.end <= s.start);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api('/tutoring', { method: 'POST', token: session?.access_token, body: JSON.stringify({ subject_name: subject, description, schedule: formatSlots(slots) }) });
            toast.success('Tu tutoría ya aparece en la lista');
            onCreated();
            onClose();
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'No se pudo publicar');
            setSaving(false);
        }
    };

    return (
        <Sheet
            open
            onOpenChange={open => { if (!open) onClose(); }}
            title="Ofrecer tutoría"
            busy={saving}
            footer={(
                <Button type="submit" form="offer-form" className="w-full" disabled={saving || !subject.trim() || noDays || wrongHours}>
                    {saving ? <Spinner /> : !subject.trim() ? 'Escribe la materia' : noDays ? 'Elige los días' : wrongHours ? 'Revisa las horas' : 'Publicar tutoría'}
                </Button>
            )}
        >
            <form id="offer-form" onSubmit={submit} className="p-4">
                <FieldGroup className="gap-5">
                    <Field className="gap-2"><FieldLabel htmlFor="of-subject">Materia</FieldLabel><Input id="of-subject" value={subject} onChange={e => setSubject(e.target.value)} maxLength={120} required /></Field>
                    <fieldset className="space-y-3">
                        <legend className="mb-2 text-sm font-medium">¿Cuándo puedes?</legend>
                        {slots.map((slot, index) => (
                            <div key={index} className="space-y-3 rounded-xl border p-3">
                                <div className="grid grid-cols-6 gap-1.5">
                                    {WEEK.map(({ day, short, name }) => (
                                        <label key={day} className="flex h-10 cursor-pointer items-center justify-center rounded-lg bg-secondary text-sm font-medium transition-colors has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
                                            <input type="checkbox" className="sr-only" aria-label={name} checked={slot.days.includes(day)} onChange={e => change(index, { days: e.target.checked ? [...slot.days, day] : slot.days.filter(d => d !== day) })} />
                                            {short}
                                        </label>
                                    ))}
                                </div>
                                <div className="flex items-center gap-2 text-sm">
                                    <span className="text-muted-foreground">De</span>
                                    <Input type="time" aria-label="Desde" value={slot.start} onChange={e => change(index, { start: e.target.value, ...(slot.end <= e.target.value && e.target.value ? { end: plusHour(e.target.value) } : {}) })} />
                                    <span className="text-muted-foreground">a</span>
                                    <Input type="time" aria-label="Hasta" value={slot.end} onChange={e => change(index, { end: e.target.value })} />
                                    {slots.length > 1 && <Button type="button" variant="ghost" size="icon" onClick={() => setSlots(prev => prev.filter((_, i) => i !== index))} aria-label="Quitar este horario"><XIcon /></Button>}
                                </div>
                            </div>
                        ))}
                        {slots.length < MAX_SLOTS && <Button type="button" variant="outline" size="sm" onClick={() => setSlots(prev => [...prev, { days: [], start: '10:00', end: '12:00' }])}><PlusIcon /> Agregar otro horario</Button>}
                    </fieldset>
                    <Field className="gap-2"><FieldLabel htmlFor="of-desc">Qué ves y cómo trabajas (opcional)</FieldLabel><Textarea id="of-desc" value={description} onChange={e => setDescription(e.target.value)} maxLength={500} /></Field>
                </FieldGroup>
            </form>
        </Sheet>
    );
}
