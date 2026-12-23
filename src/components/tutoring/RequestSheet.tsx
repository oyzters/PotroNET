import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Sheet } from '@/components/ui/Sheet';
import { Spinner } from '@/components/ui/Spinner';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';
import { describeSchedule, localToday, plusHour } from '@/lib/availability';
import type { Offer } from './types';

export function RequestSheet({ offer, onClose, onRequested }: { offer: Offer; onClose: () => void; onRequested: () => void }) {
    const { session } = useAuth();
    const toast = useToast();
    const [form, setForm] = useState({ session_date: '', time_start: '', time_end: '', location: '', notes: '' });
    const [sending, setSending] = useState(false);
    const set = (field: keyof typeof form) => (e: { target: { value: string } }) => setForm(prev => ({ ...prev, [field]: e.target.value }));
    const wrongHours = !!form.time_start && !!form.time_end && form.time_end <= form.time_start;
    const schedule = describeSchedule(offer.schedule);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setSending(true);
        try {
            await api('/tutoring/sessions', { method: 'POST', token: session?.access_token, body: JSON.stringify({ offer_id: offer.id, ...form }) });
            toast.success(`Listo. ${offer.tutor.full_name.split(' ')[0]} recibirá tu solicitud.`);
            onRequested();
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'No se pudo enviar la solicitud');
            setSending(false);
        }
    };

    return (
        <Sheet
            open
            onOpenChange={open => { if (!open) onClose(); }}
            title={`Pedir tutoría de ${offer.subject_name}`}
            description={schedule ? `Puede: ${schedule}` : `Con ${offer.tutor.full_name}`}
            busy={sending}
            footer={<Button type="submit" form="request-form" className="w-full" disabled={sending || !form.session_date || !form.time_start || !form.time_end || wrongHours}>{sending ? <Spinner /> : 'Enviar solicitud'}</Button>}
        >
            <form id="request-form" onSubmit={submit} className="p-4">
                <FieldGroup className="gap-5">
                    <Field className="gap-2"><FieldLabel htmlFor="rq-date">Día</FieldLabel><Input id="rq-date" type="date" min={localToday()} value={form.session_date} onChange={set('session_date')} required /></Field>
                    <div>
                        <div className="grid grid-cols-2 gap-3">
                            <Field className="gap-2"><FieldLabel htmlFor="rq-start">Desde</FieldLabel><Input id="rq-start" type="time" value={form.time_start} onChange={e => { const start = e.target.value; setForm(prev => ({ ...prev, time_start: start, time_end: start && prev.time_end <= start ? plusHour(start) : prev.time_end })); }} required /></Field>
                            <Field className="gap-2"><FieldLabel htmlFor="rq-end">Hasta</FieldLabel><Input id="rq-end" type="time" value={form.time_end} onChange={set('time_end')} aria-invalid={wrongHours} required /></Field>
                        </div>
                        {wrongHours && <p role="alert" className="mt-2 text-sm text-destructive">La hora de fin debe ser después de la de inicio.</p>}
                    </div>
                    <Field className="gap-2"><FieldLabel htmlFor="rq-place">Lugar (opcional)</FieldLabel><Input id="rq-place" value={form.location} onChange={set('location')} maxLength={120} placeholder="Biblioteca, LV-700 o en línea" /></Field>
                    <Field className="gap-2"><FieldLabel htmlFor="rq-notes">¿Qué quieres ver? (opcional)</FieldLabel><Textarea id="rq-notes" value={form.notes} onChange={set('notes')} maxLength={500} /></Field>
                </FieldGroup>
            </form>
        </Sheet>
    );
}
