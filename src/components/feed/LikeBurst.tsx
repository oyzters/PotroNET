import { HeartIcon } from 'lucide-react';

/** Corazón que confirma el doble toque. */
export function LikeBurst({ show }: { show: boolean }) {
    if (!show) return null;
    return (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <HeartIcon className="size-24 fill-like text-like animate-in fade-in-0 zoom-in-50 duration-150" />
        </span>
    );
}
