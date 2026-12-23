import { useState } from 'react';
import { StarIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Sheet } from '@/components/ui/Sheet';
import { Spinner } from '@/components/ui/Spinner';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

export interface Review {
    id: string;
    teaching_quality: number;
    clarity: number;
    student_treatment: number;
    exam_difficulty: number;
    overall_rating: number;
    qualities: string[] | null;
    weaknesses: string[] | null;
    comment: string | null;
    subject_name: string | null;
    created_at: string;
}

const RATINGS = [
    { key: 'teaching_quality', label: 'Calidad de enseñanza' },
    { key: 'clarity', label: 'Claridad al explicar' },
    { key: 'student_treatment', label: 'Trato con estudiantes' },
    { key: 'exam_difficulty', label: 'Dificultad de evaluaciones' },
] as const;
type RatingKey = typeof RATINGS[number]['key'];

/* Los mismos textos que acepta la API */
const QUALITIES = ['explica claramente', 'domina la materia', 'accesible para dudas', 'clases dinámicas', 'puntual', 'justo al evaluar', 'motiva al estudiante', 'material de apoyo'];
const WEAKNESSES = ['evalúa muy difícil', 'poca disponibilidad', 'mala organización', 'clases aburridas', 'impuntual', 'injusto al calificar', 'no responde dudas', 'material insuficiente'];

interface ReviewSheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    professorId: string;
    current: Review | null;
    onSaved: () => void;
}

export function ReviewSheet({ open, onOpenChange, professorId, current, onSaved }: ReviewSheetProps) {
    const { session } = useAuth();
    const toast = useToast();
    const [ratings, setRatings] = useState<Record<RatingKey, number>>({
        teaching_quality: current?.teaching_quality ?? 0, clarity: current?.clarity ?? 0,
        student_treatment: current?.student_treatment ?? 0, exam_difficulty: current?.exam_difficulty ?? 0,
    });
    const [qualities, setQualities] = useState(current?.qualities ?? []);
    const [weaknesses, setWeaknesses] = useState(current?.weaknesses ?? []);
    const [subject, setSubject] = useState(current?.subject_name ?? '');
    const [comment, setComment] = useState(current?.comment ?? '');
    const [saving, setSaving] = useState(false);
    const incomplete = Object.values(ratings).some(value => value === 0);

    const save = async () => {
        setSaving(true);
        try {
            await api('/professors/reviews', {
                method: current ? 'PUT' : 'POST', token: session?.access_token,
                body: JSON.stringify({ professor_id: professorId, ...ratings, qualities, weaknesses, comment, subject_name: subject }),
            });
            toast.success(current ? 'Reseña actualizada' : 'Reseña publicada');
            onSaved();
            onOpenChange(false);
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'No se pudo guardar tu reseña');
            setSaving(false);
        }
    };

    return (
        <Sheet
            open={open}
            onOpenChange={onOpenChange}
            title={current ? 'Editar tu reseña' : 'Escribir reseña'}
            description="Es anónima: tu nombre no aparece."
            busy={saving}
            footer={<Button className="w-full" onClick={save} disabled={saving || incomplete}>{saving ? <Spinner /> : incomplete ? 'Califica los cuatro puntos' : current ? 'Guardar cambios' : 'Publicar reseña'}</Button>}
        >
            <div className="space-y-6 p-4">
                <div className="space-y-1">
                    {RATINGS.map(({ key, label }) => <StarInput key={key} name={key} label={label} value={ratings[key]} onChange={value => setRatings(prev => ({ ...prev, [key]: value }))} />)}
                </div>
                <TagPicker legend="Lo bueno" options={QUALITIES} value={qualities} onChange={setQualities} />
                <TagPicker legend="Lo que puede mejorar" options={WEAKNESSES} value={weaknesses} onChange={setWeaknesses} />
                <Field className="gap-2"><FieldLabel htmlFor="review-subject">Materia que te dio (opcional)</FieldLabel><Input id="review-subject" value={subject} onChange={e => setSubject(e.target.value)} maxLength={120} /></Field>
                <Field className="gap-2"><FieldLabel htmlFor="review-comment">Comentario (opcional)</FieldLabel><Textarea id="review-comment" value={comment} onChange={e => setComment(e.target.value)} maxLength={1000} rows={4} placeholder="¿Qué le dirías a quien va a inscribirse?" /></Field>
            </div>
        </Sheet>
    );
}

/** Cinco opciones de radio con forma de estrella: funciona con toque y con las flechas del teclado. */
function StarInput({ name, label, value, onChange }: { name: string; label: string; value: number; onChange: (value: number) => void }) {
    return (
        <fieldset className="flex items-center justify-between gap-3">
            <legend className="contents"><span className="text-sm font-medium">{label}</span></legend>
            <span className="-mr-2 flex">
                {[1, 2, 3, 4, 5].map(n => (
                    <label key={n} className="flex size-10 cursor-pointer items-center justify-center rounded-lg has-focus-visible:outline-2 has-focus-visible:outline-ring">
                        <input type="radio" name={name} value={n} checked={value === n} onChange={() => onChange(n)} className="sr-only" aria-label={`${n} de 5`} />
                        <StarIcon className={cn('size-7', n <= value ? 'fill-rating text-rating' : 'text-input')} aria-hidden="true" />
                    </label>
                ))}
            </span>
        </fieldset>
    );
}

function TagPicker({ legend, options, value, onChange }: { legend: string; options: string[]; value: string[]; onChange: (value: string[]) => void }) {
    return (
        <fieldset>
            <legend className="mb-2 text-sm font-medium">{legend}</legend>
            <div className="flex flex-wrap gap-2">
                {options.map(option => (
                    <label key={option} className="cursor-pointer rounded-lg border px-3 py-2 text-sm transition-colors hover:bg-accent has-checked:border-primary has-checked:bg-tint has-checked:font-medium has-checked:text-primary has-focus-visible:outline-2 has-focus-visible:outline-ring">
                        <input type="checkbox" className="sr-only" checked={value.includes(option)} onChange={e => onChange(e.target.checked ? [...value, option] : value.filter(v => v !== option))} />
                        {option}
                    </label>
                ))}
            </div>
        </fieldset>
    );
}
