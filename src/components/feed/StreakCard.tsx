import { Link } from 'react-router-dom';
import { Traces } from '@/components/brand/Traces';

export function StreakCard({ reputation }: { reputation: number }) {
    return (
        <section aria-label="Tu reputación" className="relative overflow-hidden border-b bg-ink px-4 py-6 text-white">
            <Traces seed="reputacion" className="text-ink-line" />
            <div className="relative flex items-center gap-5">
                <p className="font-display text-6xl tabular-nums text-electric">{reputation}</p>
                <div>
                    <h2 className="font-display text-xl">Tu reputación</h2>
                    <p className="mt-1 text-sm text-white/85">Publica, comenta y califica a tus profes para subir en el <Link to="/rankings" className="font-semibold underline underline-offset-2">ranking</Link>.</p>
                </div>
            </div>
        </section>
    );
}
