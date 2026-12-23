import { useState } from 'react';
import { cn } from '@/lib/utils';

const SIZES = {
    xs: 'size-6 text-xs',
    sm: 'size-8 text-xs',
    md: 'size-10 text-sm',
    lg: 'size-14 text-lg',
    xl: 'size-24 text-3xl',
} as const;

interface AvatarProps {
    name?: string | null;
    url?: string | null;
    size?: keyof typeof SIZES;
    className?: string;
}

/** Foto de perfil; si no hay foto o falla la carga, muestra las iniciales. */
export function Avatar({ name, url, size = 'md', className }: AvatarProps) {
    const [failedUrl, setFailedUrl] = useState<string | null>(null);
    const initials = (name ?? '')
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map(part => part[0]?.toUpperCase())
        .join('');

    return (
        <span
            className={cn(
                'inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--primary)_18%,var(--background))] font-semibold text-primary',
                SIZES[size],
                className,
            )}
        >
            {url && failedUrl !== url
                ? <img src={url} alt="" className="size-full object-cover" onError={() => setFailedUrl(url)} />
                : <span aria-hidden="true">{initials || '?'}</span>}
        </span>
    );
}
