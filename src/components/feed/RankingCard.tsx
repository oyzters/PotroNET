import { Link } from 'react-router-dom';
import { Avatar } from '@/components/ui/Avatar';
import { FeedWidgetCard } from './FeedWidgetCard';

export interface RankingUser {
    id: string;
    full_name: string;
    avatar_url: string | null;
    popularity_score: number;
    followers_count: number;
}

export function RankingCard({ users }: { users: RankingUser[] }) {
    return (
        <FeedWidgetCard title="Ranking de la comunidad" linkLabel="Ver completo" linkTo="/rankings">
            <ol className="space-y-1">
                {users.slice(0, 3).map((user, i) => (
                    <li key={user.id}>
                        <Link to={`/profile/${user.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-accent">
                            <span className="w-4 text-center font-semibold tabular-nums text-muted-foreground">{i + 1}</span>
                            <Avatar name={user.full_name} url={user.avatar_url} size="sm" />
                            <span className="min-w-0 flex-1 truncate font-medium">{user.full_name}</span>
                            <span className="text-sm tabular-nums text-muted-foreground">{user.popularity_score} puntos</span>
                        </Link>
                    </li>
                ))}
            </ol>
        </FeedWidgetCard>
    );
}
