import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/Sheet';
import { Spinner } from '@/components/ui/Spinner';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api';
import type { Publication } from '@/types/feed';

const MAX_LENGTH = 500;

interface EditPublicationSheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    publicationId: string;
    content: string;
    onSaved: (content: string) => void;
}

export function EditPublicationSheet({ open, onOpenChange, publicationId, content, onSaved }: EditPublicationSheetProps) {
    const { session } = useAuth();
    const [draft, setDraft] = useState(content);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const changed = draft.trim() && draft.trim() !== content.trim();

    const save = async () => {
        if (!session?.access_token || !changed) return;
        setSaving(true);
        setError('');
        try {
            const data = await api<{ publication: Publication }>(`/publications/${publicationId}`, {
                method: 'PATCH', token: session.access_token, body: JSON.stringify({ content: draft.trim() }),
            });
            onSaved(data.publication.content);
            onOpenChange(false);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo guardar');
        } finally {
            setSaving(false);
        }
    };

    return (
        <Sheet
            open={open}
            onOpenChange={onOpenChange}
            title="Editar publicación"
            busy={saving}
            footer={<Button className="w-full" onClick={save} disabled={!changed || saving}>{saving ? <Spinner label="Guardando" /> : 'Guardar cambios'}</Button>}
        >
            <div className="space-y-2 p-4">
                <Textarea value={draft} onChange={e => setDraft(e.target.value)} maxLength={MAX_LENGTH} rows={5} autoFocus disabled={saving} aria-label="Texto de la publicación" />
                <p className="text-right text-sm tabular-nums text-muted-foreground">{draft.length}/{MAX_LENGTH}</p>
                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            </div>
        </Sheet>
    );
}
