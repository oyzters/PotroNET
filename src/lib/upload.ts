import imageCompression from 'browser-image-compression';
import { api } from '@/lib/api';

export const ACCEPTED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm'];
const MB = 1024 * 1024;
export const MAX_MB = { image: 10, video: 50 } as const;

export type MediaKind = 'image' | 'video';

export interface UploadedMedia {
    type: MediaKind;
    url: string;
    key: string;
}

export function mediaKind(file: File): MediaKind {
    return file.type.startsWith('video/') ? 'video' : 'image';
}

/** Devuelve el problema en palabras de la persona, o null si el archivo sirve. */
export function validateMedia(file: File): string | null {
    if (!ACCEPTED_MIME.includes(file.type)) return `«${file.name}» no se puede subir. Usa JPG, PNG, WebP, MP4 o WebM.`;
    const kind = mediaKind(file);
    if (file.size > MAX_MB[kind] * MB) return `«${file.name}» pesa demasiado. El máximo es ${MAX_MB[kind]} MB para ${kind === 'image' ? 'fotos' : 'videos'}.`;
    return null;
}

function put(url: string, body: Blob, contentType: string, onProgress?: (percent: number) => void): Promise<void> {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('PUT', url);
        xhr.setRequestHeader('Content-Type', contentType);
        xhr.upload.onprogress = e => { if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100)); };
        xhr.onload = () => (xhr.status >= 200 && xhr.status < 300)
            ? resolve()
            : reject(new Error('No se pudo subir el archivo. Inténtalo de nuevo.'));
        xhr.onerror = () => reject(new Error('Se cortó la conexión mientras se subía el archivo.'));
        xhr.send(body);
    });
}

/** Comprime la foto, pide un enlace firmado y sube el archivo directo al almacenamiento. */
export async function uploadMedia(
    file: File,
    { token, folder, onProgress }: { token: string; folder: 'posts' | 'stories' | 'messages'; onProgress?: (percent: number) => void },
): Promise<UploadedMedia> {
    const kind = mediaKind(file);
    let payload: File = file;
    if (kind === 'image') {
        // Sin worker: el suyo descarga código de un CDN que la política de contenido bloquea
        payload = await imageCompression(file, { maxSizeMB: 1, maxWidthOrHeight: 1920, initialQuality: 0.8, useWebWorker: false })
            .catch(() => file); // sin compresión se sube el original
    }
    const fileType = payload.type || file.type;

    const signed = await api<{ signedUrl: string; key: string; publicUrl: string }>('/uploads/signed-url', {
        method: 'POST',
        token,
        body: JSON.stringify({ fileName: payload.name || file.name, fileType, fileSize: payload.size, folder }),
    });
    await put(signed.signedUrl, payload, fileType, onProgress);
    return { type: kind, url: signed.publicUrl, key: signed.key };
}
