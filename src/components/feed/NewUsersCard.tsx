import { Link } from 'react-router-dom';
import { Avatar } from '@/components/ui/Avatar';
import { FeedWidgetCard } from './FeedWidgetCard';
import { FollowButton } from './FollowButton';

export interface FeedNewUser {
    id: string;
    full_name: string;
    avatar_url: string | null;
    career?: { name: string } | null;
}

/** En pantallas grandes las sugerencias ya están en el panel derecho. */
export function NewUsersCard({ users }: { users: FeedNewUser[] }) {
    return (
        <FeedWidgetCard title="Quizá conozcas a" className="lg:hidden">
            <ul className="scrollbar-hide -mx-4 flex gap-3 overflow-x-auto px-4">
                {users.map(user => (
                    <li key={user.id} className="flex w-36 shrink-0 flex-col items-center rounded-xl border p-3 text-center">
                        <Link to={`/profile/${user.id}`} className="flex w-full flex-col items-center">
                            <Avatar name={user.full_name} url={user.avatar_url} size="lg" />
                            <span className="mt-2 w-full truncate text-sm font-semibold">{user.full_name}</span>
                            <span className="mb-3 w-full truncate text-xs text-muted-foreground">{user.career?.name ?? 'ITSON'}</span>
                        </Link>
                        <FollowButton userId={user.id} name={user.full_name} />
                    </li>
                ))}
            </ul>
        </FeedWidgetCard>
    );
}
