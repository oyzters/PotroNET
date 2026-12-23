import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { mediaKind, uploadMedia, validateMedia, type MediaKind, type UploadedMedia } from '@/lib/upload';

export type MediaItem = UploadedMedia;

export interface PendingFile {
    id: string;
    file: File;
    previewUrl: string;
    kind: MediaKind;
}

export function useMediaUpload({ maxFiles = 4 }: { maxFiles?: number } = {}) {
    const { session } = useAuth();
    const token = session?.access_token;
    const [files, setFiles] = useState<PendingFile[]>([]);
    const [isUploading, setIsUploading] = useState(false);
    const [progress, setProgress] = useState<Record<string, number>>({});
    const [error, setError] = useState<string | null>(null);

    // Las vistas previas ocupan memoria hasta que se liberan
    const filesRef = useRef(files);
    useEffect(() => { filesRef.current = files; }, [files]);
    useEffect(() => () => filesRef.current.forEach(f => URL.revokeObjectURL(f.previewUrl)), []);

    const addFiles = useCallback((incoming: File[]) => {
        const slots = maxFiles - filesRef.current.length;
        const problems = incoming.map(validateMedia);
        const valid = incoming.filter((_, i) => !problems[i]);
        const accepted = valid.slice(0, Math.max(slots, 0)).map(file => ({
            id: crypto.randomUUID(),
            file,
            previewUrl: URL.createObjectURL(file),
            kind: mediaKind(file),
        }));
        setError(problems.find(Boolean) ?? (valid.length > slots ? `Puedes adjuntar hasta ${maxFiles} archivos.` : null));
        setFiles(prev => [...prev, ...accepted]);
    }, [maxFiles]);

    const removeFile = useCallback((id: string) => {
        setError(null);
        setFiles(prev => {
            const target = prev.find(f => f.id === id);
            if (target) URL.revokeObjectURL(target.previewUrl);
            return prev.filter(f => f.id !== id);
        });
    }, []);

    const reset = useCallback(() => {
        filesRef.current.forEach(f => URL.revokeObjectURL(f.previewUrl));
        setFiles([]);
        setProgress({});
        setError(null);
    }, []);

    const uploadAll = useCallback(async (): Promise<UploadedMedia[]> => {
        if (files.length === 0) return [];
        if (!token) throw new Error('Tu sesión terminó. Vuelve a entrar para subir archivos.');
        setIsUploading(true);
        setError(null);
        setProgress({});
        try {
            const uploaded: UploadedMedia[] = [];
            for (const item of files) {
                uploaded.push(await uploadMedia(item.file, {
                    token,
                    folder: 'posts',
                    onProgress: percent => setProgress(prev => ({ ...prev, [item.id]: percent })),
                }));
            }
            return uploaded;
        } finally {
            setIsUploading(false);
        }
    }, [files, token]);

    return { files, addFiles, removeFile, reset, uploadAll, isUploading, progress, error };
}
