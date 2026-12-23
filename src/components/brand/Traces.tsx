import { useMemo } from 'react';
import { cn } from '@/lib/utils';

const WIDTH = 600;
const LANE = 26;

/** Números repetibles a partir de un texto: el mismo id siempre da el mismo dibujo. */
function seededRandom(seed: string) {
    let state = 2166136261;
    for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
    return () => {
        state = Math.imul(state ^ (state >>> 15), 2246822507);
        state = Math.imul(state ^ (state >>> 13), 3266489909);
        return ((state ^= state >>> 16) >>> 0) / 4294967296;
    };
}

interface Trace { d: string; x: number; y: number }

/** Líneas con quiebres de 45° que terminan en un nodo, como las del potro. */
function buildTraces(seed: string, height: number): Trace[] {
    const random = seededRandom(seed);
    const lanes = Math.floor(height / LANE);
    const traces: Trace[] = [];
    for (let lane = 0; lane < lanes; lane++) {
        if (random() < 0.25) continue;
        const fromRight = random() < 0.5;
        const point = (x: number) => (fromRight ? WIDTH - x : x);
        let x = 0;
        let y = lane * LANE + LANE / 2;
        let d = `M${point(0)} ${y}`;
        const bends = 1 + Math.floor(random() * 2);
        for (let i = 0; i < bends; i++) {
            x += 40 + random() * 110;
            d += `H${point(x)}`;
            const step = random() < 0.5 ? -LANE : LANE;
            if (y + step < LANE / 2 || y + step > height - LANE / 2) continue;
            x += LANE;
            y += step;
            d += `L${point(x)} ${y}`;
        }
        x += 20 + random() * 60;
        traces.push({ d: `${d}H${point(x - 6)}`, x: point(x), y });
    }
    return traces;
}

/** Trazo de la marca. Con `seed` cada persona o sección tiene el suyo. */
export function Traces({ seed, height = 160, className }: { seed: string; height?: number; className?: string }) {
    const traces = useMemo(() => buildTraces(seed, height), [seed, height]);
    return (
        <svg viewBox={`0 0 ${WIDTH} ${height}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={cn('absolute inset-0 size-full', className)} fill="none" stroke="currentColor" strokeWidth="3">
            {traces.map(({ d, x, y }, i) => (
                <g key={i}>
                    <path d={d} />
                    <circle cx={x} cy={y} r="6" />
                </g>
            ))}
        </svg>
    );
}
