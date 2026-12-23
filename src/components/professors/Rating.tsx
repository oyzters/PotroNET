import { StarIcon } from 'lucide-react';

export const reviewCount = (total: number) => total === 0 ? 'Sin reseñas' : total === 1 ? '1 reseña' : `${total} reseñas`;

/** Promedio de reseñas; quien no tiene ninguna no muestra un cero. */
export function Rating({ value, total }: { value: number; total: number }) {
    if (total === 0) return null;
    return (
        <span className="flex shrink-0 items-center gap-1 font-semibold tabular-nums">
            <StarIcon className="size-4 fill-rating text-rating" aria-hidden="true" />
            {Number(value).toFixed(1)}
            <span className="sr-only"> de 5</span>
        </span>
    );
}
