import { XIcon } from 'lucide-react';
import type { PendingFile } from '@/hooks/useMediaUpload';
import { cn } from '@/lib/utils';

interface MediaPreviewProps {
    files: PendingFile[];
    progress: Record<string, number>;
    disabled: boolean;
    onRemove: (id: string) => void;
}

export function MediaPreview({ files, progress, disabled, onRemove }: MediaPreviewProps) {
    if (files.length === 0) return null;
    return (
        <ul className={cn('grid gap-2', files.length > 1 && 'grid-cols-2')}>
            {files.map(item => (
                <li key={item.id} className={cn('relative overflow-hidden rounded-xl border bg-muted', files.length > 1 ? 'aspect-square' : 'max-h-80')}>
                    {item.kind === 'image'
                        ? <img src={item.previewUrl} alt={item.file.name} className="size-full max-h-80 object-cover" />
                        : <video src={item.previewUrl} aria-label={item.file.name} className="size-full max-h-80 object-cover" muted playsInline />}
                    {progress[item.id] !== undefined && (
                        <div role="progressbar" aria-label={`Subiendo ${item.file.name}`} aria-valuenow={progress[item.id]} aria-valuemin={0} aria-valuemax={100} className="absolute inset-x-0 bottom-0 h-1 bg-black/40">
                            <div className="h-full bg-primary transition-[width]" style={{ width: `${progress[item.id]}%` }} />
                        </div>
                    )}
                    {!disabled && (
                        <button type="button" onClick={() => onRemove(item.id)} aria-label={`Quitar ${item.file.name}`} className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80">
                            <XIcon className="size-4" />
                        </button>
                    )}
                </li>
            ))}
        </ul>
    );
}
