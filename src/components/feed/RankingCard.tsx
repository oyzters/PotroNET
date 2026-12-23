import { Link } from 'react-router-dom';
import { Traces } from '@/components/brand/Traces';
import { Avatar } from '@/components/ui/Avatar';

export interface RankingUser {
    id: string;
    full_name: string;
    avatar_url: string | null;
    popularity_score: number;
    followers_count: number;
}

export function RankingCard({ users }: { users: RankingUser[] }) {
    return (
        <section aria-label="Ranking de la comunidad" className="relative overflow-hidden border-b bg-cobalt px-4 py-6 text-white">
            <Traces seed="ranking" height={260} className="text-cobalt-line/60" />
            <div className="relative">
                <h2 className="font-display text-2xl">Los que mueven al campus</h2>
                <ol className="mt-4">
                    {users.slice(0, 3).map((user, i) => (
                        <li key={user.id}>
                            <Link to={`/profile/${user.id}`} className="group flex items-center gap-3 py-2">
                                <span className="w-9 font-display text-4xl tabular-nums text-electric">{i + 1}</span>
                                <Avatar name={user.full_name} url={user.avatar_url} />
                                <span className="min-w-0 flex-1 truncate font-semibold group-hover:underline">{user.full_name}</span>
                                <span className="font-display text-lg tabular-nums">{user.popularity_score}<span className="sr-only"> puntos</span></span>
                            </Link>
                        </li>
                    ))}
                </ol>
                <Link to="/rankings" className="corner-cut mt-3 inline-flex h-9 items-center bg-white px-4 text-sm font-semibold text-ink transition-colors hover:bg-electric">Ver el ranking</Link>
            </div>
        </section>
    );
}
