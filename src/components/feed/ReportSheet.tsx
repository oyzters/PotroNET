import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { MODERATION_CATEGORIES, type ModerationCategory } from '@/components/moderation/categories';
import { CategoryPicker } from '@/components/moderation/CategoryPicker';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/Sheet';
import { Spinner } from '@/components/ui/Spinner';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api';

interface ReportSheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    type: 'publication' | 'comment' | 'user' | 'review';
    targetId: string;
}

export function ReportSheet({ open, onOpenChange, type, targetId }: ReportSheetProps) {
    const { session } = useAuth();
    const toast = useToast();
    const [category, setCategory] = useState<ModerationCategory | ''>('');
    const [details, setDetails] = useState('');
    const [sending, setSending] = useState(false);

    const submit = async () => {
        if (!session?.access_token || !category) return;
        setSending(true);
        try {
            await api('/reports', {
                method: 'POST',
                token: session.access_token,
                body: JSON.stringify({
                    report_type: type,
                    target_id: targetId,
                    reason: MODERATION_CATEGORIES.find(c => c.value === category)!.label,
                    description: details.trim(),
                }),
            });
            onOpenChange(false);
            setCategory('');
            setDetails('');
            toast.success('Reporte enviado. El equipo de moderación lo revisará.');
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'No se pudo enviar el reporte');
        } finally {
            setSending(false);
        }
    };

    return (
        <Sheet
            open={open}
            onOpenChange={onOpenChange}
            title="Reportar"
            description="La otra persona no sabrá que la reportaste."
            busy={sending}
            footer={<Button className="w-full" disabled={!category || sending} onClick={submit}>{sending ? <Spinner /> : 'Enviar reporte'}</Button>}
        >
            <div className="space-y-4 p-4">
                <CategoryPicker value={category} onChange={setCategory} />
                <Textarea value={details} onChange={e => setDetails(e.target.value)} maxLength={500} placeholder="Detalles (opcional)" aria-label="Detalles del reporte" />
            </div>
        </Sheet>
    );
}
