import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useDropzone } from 'react-dropzone';
import { ImageIcon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { announcePublication } from '@/contexts/ComposerContext';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/Spinner';
import { useMediaUpload } from '@/hooks/useMediaUpload';
import { api } from '@/lib/api';
import { ACCEPTED_MIME } from '@/lib/upload';
import { cn } from '@/lib/utils';
import type { Publication } from '@/types/feed';
import { MediaPreview } from './MediaPreview';

const MAX_LENGTH = 500;
const MAX_FILES = 4;

interface CreatePostProps {
    onCreated?: () => void;
    onBusyChange?: (busy: boolean) => void;
    autoFocus?: boolean;
    /** Lo que ya se eligió en la galería. */
    initialFiles?: File[];
}

export function CreatePost({ onCreated, onBusyChange, autoFocus, initialFiles }: CreatePostProps) {
    const { session, profile } = useAuth();
    const inputRef = useRef<HTMLInputElement>(null);
    const [content, setContent] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const { files, addFiles, removeFile, reset, uploadAll, progress, error: fileError } = useMediaUpload({ maxFiles: MAX_FILES });

    const { getRootProps, isDragActive } = useDropzone({
        onDrop: (accepted, rejected) => addFiles([...accepted, ...rejected.map(r => r.file)]),
        noClick: true,
        noKeyboard: true,
        disabled: submitting,
    });

    const seeded = useRef(false);
    useEffect(() => {
        if (seeded.current || !initialFiles?.length) return;
        seeded.current = true;
        addFiles(initialFiles);
    }, [initialFiles, addFiles]);

    useEffect(() => { onBusyChange?.(submitting); }, [submitting, onBusyChange]);

    const canSubmit = (content.trim().length > 0 || files.length > 0) && !submitting;
    const remaining = MAX_LENGTH - content.length;
    const error = submitError ?? fileError;

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (!canSubmit || !session?.access_token) return;
        setSubmitting(true);
        setSubmitError(null);
        try {
            const media = await uploadAll();
            const { publication } = await api<{ publication: Publication }>('/publications', {
                method: 'POST',
                token: session.access_token,
                body: JSON.stringify({ content: content.trim(), media }),
            });
            setContent('');
            reset();
            announcePublication(publication);
            onCreated?.();
        } catch (err) {
            setSubmitError(err instanceof Error ? err.message : 'No se pudo publicar. Inténtalo de nuevo.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form {...getRootProps({ onSubmit: submit, role: undefined, tabIndex: undefined })} className={cn('flex gap-3 rounded-lg', isDragActive && 'outline-2 outline-dashed outline-offset-4 outline-primary')}>
            <Avatar name={profile?.full_name} url={profile?.avatar_url} />
            <div className="min-w-0 flex-1 space-y-3">
                <textarea
                    value={content}
                    onChange={e => setContent(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit(); }}
                    placeholder={files.length > 0 ? 'Escribe un pie de foto' : '¿Qué quieres compartir?'}
                    aria-label="Texto de la publicación"
                    maxLength={MAX_LENGTH}
                    rows={2}
                    autoFocus={autoFocus}
                    disabled={submitting}
                    className="block max-h-72 w-full resize-none bg-transparent pt-2 text-lg leading-snug outline-none field-sizing-content placeholder:text-muted-foreground"
                />
                <MediaPreview files={files} progress={progress} disabled={submitting} onRemove={removeFile} />
                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                <div className="flex items-center justify-between gap-3">
                    <Button type="button" variant="ghost" size="sm" className="-ml-3 text-primary hover:text-primary" disabled={submitting || files.length >= MAX_FILES} onClick={() => inputRef.current?.click()}>
                        <ImageIcon aria-hidden="true" />
                        Foto o video
                    </Button>
                    <input
                        ref={inputRef}
                        type="file"
                        multiple
                        accept={ACCEPTED_MIME.join(',')}
                        className="hidden"
                        onChange={e => { addFiles([...(e.target.files ?? [])]); e.target.value = ''; }}
                    />
                    <div className="flex items-center gap-3">
                        {remaining <= 100 && (
                            <span className={cn('text-sm tabular-nums', remaining <= 20 ? 'text-destructive' : 'text-muted-foreground')}>
                                {remaining}<span className="sr-only"> caracteres restantes</span>
                            </span>
                        )}
                        <Button type="submit" disabled={!canSubmit}>{submitting ? <Spinner label="Publicando" /> : 'Publicar'}</Button>
                    </div>
                </div>
            </div>
        </form>
    );
}
