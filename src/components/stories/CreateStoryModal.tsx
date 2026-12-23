import { useEffect, useRef, useState } from 'react';
import { ImageIcon } from 'lucide-react';
import { Sheet } from '@/components/ui/Sheet';
import type { Story } from '@/hooks/useStories';
import { ACCEPTED_MIME, validateMedia } from '@/lib/upload';
import { StoryEditor } from './StoryEditor';

interface CreateStoryModalProps {
    open: boolean;
    onClose: () => void;
    onCreated: (story: Story) => void;
}

export function CreateStoryModal({ open, onClose, onCreated }: CreateStoryModalProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [selection, setSelection] = useState<{ file: File; url: string } | null>(null);
    const [error, setError] = useState('');

    useEffect(() => () => { if (selection) URL.revokeObjectURL(selection.url); }, [selection]);

    const pick = (file?: File) => {
        if (!file) return;
        const problem = validateMedia(file);
        setError(problem ?? '');
        if (!problem) setSelection({ file, url: URL.createObjectURL(file) });
    };

    const close = () => {
        setSelection(null);
        setError('');
        onClose();
    };

    if (open && selection) {
        return <StoryEditor file={selection.file} previewUrl={selection.url} onDiscard={close} onPublished={story => { onCreated(story); close(); }} />;
    }

    return (
        <Sheet open={open} onOpenChange={next => { if (!next) close(); }} title="Nueva historia" description="La verán tus amigos durante 24 horas." size="sm">
            <div className="space-y-3 p-4">
                <button type="button" onClick={() => inputRef.current?.click()} className="flex h-44 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-input font-medium transition-colors hover:bg-accent">
                    <ImageIcon className="size-8 text-muted-foreground" aria-hidden="true" />
                    Elegir foto o video
                </button>
                <input ref={inputRef} type="file" accept={ACCEPTED_MIME.join(',')} className="hidden" onChange={e => { pick(e.target.files?.[0]); e.target.value = ''; }} />
                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            </div>
        </Sheet>
    );
}
