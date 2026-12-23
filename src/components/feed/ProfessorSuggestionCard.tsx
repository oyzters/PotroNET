import { Link } from 'react-router-dom';
import { StarIcon } from 'lucide-react';
import { FeedWidgetCard } from './FeedWidgetCard';

export interface FeedProfessor {
    id: string;
    full_name: string;
    avg_rating: number;
    total_reviews: number;
    career?: { id: string; name: string } | null;
}

export function ProfessorSuggestionCard({ professors }: { professors: FeedProfessor[] }) {
    return (
        <FeedWidgetCard title="¿Ya calificaste a tus profes?" linkLabel="Ver profesores" linkTo="/professors">
            <ul className="space-y-1">
                {professors.slice(0, 3).map(professor => (
                    <li key={professor.id}>
                        <Link to={`/professors/${professor.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-accent">
                            <span className="min-w-0 flex-1">
                                <span className="block truncate font-medium">{professor.full_name}</span>
                                <span className="block truncate text-sm text-muted-foreground">
                                    {professor.total_reviews === 0 ? 'Sin reseñas' : professor.total_reviews === 1 ? '1 reseña' : `${professor.total_reviews} reseñas`}
                                    {professor.career && ` en ${professor.career.name}`}
                                </span>
                            </span>
                            {professor.avg_rating > 0 && (
                                <span className="flex items-center gap-1 font-semibold tabular-nums">
                                    <StarIcon className="size-4 fill-rating text-rating" aria-hidden="true" />
                                    {professor.avg_rating.toFixed(1)}
                                </span>
                            )}
                        </Link>
                    </li>
                ))}
            </ul>
        </FeedWidgetCard>
    );
}
