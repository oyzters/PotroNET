import { useState, type FormEvent } from 'react';
import { Trash2Icon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Sheet } from '@/components/ui/Sheet';
import { Spinner } from '@/components/ui/Spinner';
import { Textarea } from '@/components/ui/textarea';
import { plusHour } from '@/lib/availability';
import { cn } from '@/lib/utils';
import { COLORS, DAYS, shortTime, WEEKDAYS, type ScheduleBlock, type ScheduleColor, type ScheduleDraft } from './scheduleTypes';

interface ScheduleBlockSheetProps {
    block: ScheduleBlock | null;
    day: number;
    start: string;
    onClose: () => void;
    onSave: (draft: ScheduleDraft) => Promise<void>;
    onDelete?: () => Promise<void>;
}

export function ScheduleBlockSheet({ block, day, start, onClose, onSave, onDelete }: ScheduleBlockSheetProps) {
    const [draft, setDraft] = useState<ScheduleDraft>({
        subject_name: block?.subject_name ?? '', day_of_week: block?.day_of_week ?? day,
        start_time: shortTime(block?.start_time ?? start), end_time: shortTime(block?.end_time ?? plusHour(start)),
        professor: block?.professor ?? '', classroom: block?.classroom ?? '', color: block?.color ?? 'blue', notes: block?.notes ?? '',
    });
    const [busy, setBusy] = useState<'save' | 'delete' | null>(null);
    const [error, setError] = useState('');
    const set = (change: Partial<ScheduleDraft>) => { setError(''); setDraft(prev => ({ ...prev, ...change })); };

    const run = async (kind: 'save' | 'delete', action: () => Promise<void>) => {
        setBusy(kind);
        setError('');
        try {
            await action();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo guardar');
            setBusy(null);
        }
    };
    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (draft.end_time <= draft.start_time) return setError('La hora de fin debe ser después de la de inicio');
        void run('save', () => onSave(draft));
    };

    return (
        <Sheet
            open
            onOpenChange={open => { if (!open) onClose(); }}
            title={block ? 'Editar clase' : 'Agregar clase'}
            busy={!!busy}
            footer={(
                <>
                    {error && <p role="alert" className="mb-3 text-sm text-destructive">{error}</p>}
                    <div className="flex gap-2">
                        {onDelete && <Button variant="outline" size="icon" disabled={!!busy} onClick={() => run('delete', onDelete)} aria-label="Eliminar clase">{busy === 'delete' ? <Spinner /> : <Trash2Icon className="text-destructive" />}</Button>}
                        <Button type="submit" form="schedule-form" className="flex-1" disabled={!!busy || !draft.subject_name.trim()}>{busy === 'save' ? <Spinner /> : block ? 'Guardar cambios' : 'Agregar clase'}</Button>
                    </div>
                </>
            )}
        >
            <form id="schedule-form" onSubmit={submit} className="p-4">
                <FieldGroup className="gap-5">
                    <Field className="gap-2"><FieldLabel htmlFor="sc-subject">Materia</FieldLabel><Input id="sc-subject" value={draft.subject_name} onChange={e => set({ subject_name: e.target.value })} maxLength={120} autoFocus={!block} required /></Field>
                    <Field className="gap-2">
                        <FieldLabel htmlFor="sc-day">Día</FieldLabel>
                        <NativeSelect id="sc-day" value={draft.day_of_week} onChange={e => set({ day_of_week: Number(e.target.value) })}>{WEEKDAYS.map(d => <option key={d} value={d}>{DAYS[d]}</option>)}</NativeSelect>
                    </Field>
                    <div className="grid grid-cols-2 gap-3">
                        <Field className="gap-2"><FieldLabel htmlFor="sc-start">Desde</FieldLabel><Input id="sc-start" type="time" value={draft.start_time} onChange={e => set({ start_time: e.target.value, ...(e.target.value && draft.end_time <= e.target.value ? { end_time: plusHour(e.target.value) } : {}) })} required /></Field>
                        <Field className="gap-2"><FieldLabel htmlFor="sc-end">Hasta</FieldLabel><Input id="sc-end" type="time" value={draft.end_time} onChange={e => set({ end_time: e.target.value })} required /></Field>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <Field className="gap-2"><FieldLabel htmlFor="sc-room">Salón (opcional)</FieldLabel><Input id="sc-room" value={draft.classroom ?? ''} onChange={e => set({ classroom: e.target.value })} maxLength={60} /></Field>
                        <Field className="gap-2"><FieldLabel htmlFor="sc-prof">Profesor (opcional)</FieldLabel><Input id="sc-prof" value={draft.professor ?? ''} onChange={e => set({ professor: e.target.value })} maxLength={120} /></Field>
                    </div>
                    <fieldset>
                        <legend className="mb-2 text-sm font-medium">Color</legend>
                        <div className="flex flex-wrap gap-2">
                            {(Object.keys(COLORS) as ScheduleColor[]).map(color => (
                                <label key={color} className={cn('size-9 cursor-pointer rounded-lg ring-offset-2 ring-offset-popover has-checked:ring-2 has-checked:ring-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring', COLORS[color].className)}>
                                    <input type="radio" name="color" className="sr-only" aria-label={COLORS[color].name} checked={draft.color === color} onChange={() => set({ color })} />
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    <Field className="gap-2"><FieldLabel htmlFor="sc-notes">Nota (opcional)</FieldLabel><Textarea id="sc-notes" value={draft.notes ?? ''} onChange={e => set({ notes: e.target.value })} maxLength={300} /></Field>
                </FieldGroup>
            </form>
        </Sheet>
    );
}
