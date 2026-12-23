import { Link } from 'react-router-dom';
import { Avatar } from '@/components/ui/Avatar';
import { FeedWidgetCard } from './FeedWidgetCard';

export interface FeedTutoringOffer {
    id: string;
    subject_name: string;
    tutor: { id: string; full_name: string; avatar_url: string | null };
}

export function TutoringCard({ offers }: { offers: FeedTutoringOffer[] }) {
    return (
        <FeedWidgetCard title="Tutorías disponibles" linkLabel="Ver todas" linkTo="/tutoring">
            <ul className="space-y-1">
                {offers.slice(0, 3).map(offer => (
                    <li key={offer.id}>
                        <Link to={`/tutoring?q=${encodeURIComponent(offer.subject_name)}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-accent">
                            <Avatar name={offer.tutor.full_name} url={offer.tutor.avatar_url} />
                            <span className="min-w-0">
                                <span className="block truncate font-medium">{offer.subject_name}</span>
                                <span className="block truncate text-sm text-muted-foreground">con {offer.tutor.full_name}</span>
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
        </FeedWidgetCard>
    );
}
