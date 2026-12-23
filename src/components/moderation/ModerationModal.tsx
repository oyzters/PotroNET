import { useState } from 'react';
import { useToast } from '@/contexts/ToastContext';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/Sheet';
import { Spinner } from '@/components/ui/Spinner';
import { Textarea } from '@/components/ui/textarea';
import type { ModerationCategory } from './categories';
import { CategoryPicker } from './CategoryPicker';

interface ModerationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (category: ModerationCategory, reason: string) => Promise<void>;
    contentPreview: string;
    authorName: string;
    kind?: 'publicación' | 'comentario' | 'reseña';
}

export function ModerationModal({ isOpen, onClose, onConfirm, contentPreview, authorName, kind = 'publicación' }: ModerationModalProps) {
    const toast = useToast();
    const [category, setCategory] = useState<ModerationCategory | ''>('');
    const [reason, setReason] = useState('');
    const [saving, setSaving] = useState(false);

    const confirm = async () => {
        if (!category) return;
        setSaving(true);
        try {
            await onConfirm(category, reason.trim());
            setCategory('');
            setReason('');
            onClose();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'No se pudo retirar');
        } finally {
            setSaving(false);
        }
    };

    return (
        <Sheet
            open={isOpen}
            onOpenChange={open => { if (!open) onClose(); }}
            title={`Retirar ${kind}`}
            description={`${authorName} recibirá un aviso con el motivo.`}
            busy={saving}
            footer={<Button variant="destructive" className="w-full" disabled={!category || saving} onClick={confirm}>{saving ? <Spinner /> : `Retirar ${kind}`}</Button>}
        >
            <div className="space-y-4 p-4">
                {contentPreview && <blockquote className="line-clamp-3 rounded-lg bg-muted p-3 text-sm">{contentPreview}</blockquote>}
                <CategoryPicker value={category} onChange={setCategory} />
                <Textarea value={reason} onChange={e => setReason(e.target.value)} maxLength={300} placeholder="Nota para la persona (opcional)" aria-label="Nota para la persona" />
            </div>
        </Sheet>
    );
}
