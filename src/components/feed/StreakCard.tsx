import { FeedWidgetCard } from './FeedWidgetCard';

export function StreakCard({ reputation }: { reputation: number }) {
    return (
        <FeedWidgetCard title="Tu reputación" linkLabel="Ver ranking" linkTo="/rankings">
            <p className="text-3xl font-bold tabular-nums">{reputation}</p>
            <p className="text-sm text-muted-foreground">
                {reputation > 0 ? 'Publica, comenta y califica a tus profes para seguir subiendo.' : 'Publica, comenta y califica a tus profes para ganar puntos.'}
            </p>
        </FeedWidgetCard>
    );
}
