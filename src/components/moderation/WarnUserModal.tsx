import { useState } from 'react';
import { useToast } from '@/contexts/ToastContext';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/Sheet';
import { Spinner } from '@/components/ui/Spinner';
import { Textarea } from '@/components/ui/textarea';
import type { ModerationCategory } from './categories';
import { CategoryPicker } from './CategoryPicker';

interface WarnUserModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (category: ModerationCategory, message: string) => Promise<void>;
    userName: string;
}

export function WarnUserModal({ isOpen, onClose, onConfirm, userName }: WarnUserModalProps) {
    const toast = useToast();
    const [category, setCategory] = useState<ModerationCategory | ''>('');
    const [message, setMessage] = useState('');
    const [saving, setSaving] = useState(false);

    const confirm = async () => {
        if (!category || !message.trim()) return;
        setSaving(true);
        try {
            await onConfirm(category, message.trim());
            setCategory('');
            setMessage('');
            onClose();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'No se pudo enviar la advertencia');
        } finally {
            setSaving(false);
        }
    };

    return (
        <Sheet
            open={isOpen}
            onOpenChange={open => { if (!open) onClose(); }}
            title={`Advertir a ${userName}`}
            description="Recibirá una notificación y un correo. Queda en su historial."
            busy={saving}
            footer={<Button className="w-full" disabled={!category || !message.trim() || saving} onClick={confirm}>{saving ? <Spinner /> : 'Enviar advertencia'}</Button>}
        >
            <div className="space-y-4 p-4">
                <CategoryPicker value={category} onChange={setCategory} />
                <Textarea value={message} onChange={e => setMessage(e.target.value)} maxLength={500} rows={3} placeholder="Explica por qué recibe esta advertencia" aria-label="Mensaje para la persona" />
            </div>
        </Sheet>
    );
}
