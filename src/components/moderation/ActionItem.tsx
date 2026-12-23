import { Link } from 'react-router-dom';
import { fullDate, timeAgo } from '@/lib/time';
import { ACTIONS, ROLE_NAMES, type ModerationAction } from './actions';

export function ActionItem({ action }: { action: ModerationAction }) {
    return (
        <li className="border-b px-4 py-3">
            <p>
                <span className="font-medium">{action.moderator?.full_name ?? 'Alguien que ya no está'}</span> {ACTIONS[action.action_type] ?? action.action_type}{' '}
                {action.target_user && <Link to={`/profile/${action.target_user.id}`} className="font-medium hover:underline">{action.target_user.full_name}</Link>}
                {action.meta?.new_role && ` a ${ROLE_NAMES[action.meta.new_role] ?? action.meta.new_role}`}
            </p>
            {action.reason && <p className="mt-0.5 text-sm text-muted-foreground [overflow-wrap:anywhere]">{action.reason}</p>}
            <time dateTime={action.created_at} title={fullDate(action.created_at)} className="text-sm text-muted-foreground">{timeAgo(action.created_at)}</time>
        </li>
    );
}
