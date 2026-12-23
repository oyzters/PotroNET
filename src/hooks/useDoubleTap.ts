import { useEffect, useRef, type MouseEvent } from 'react';

const DOUBLE_TAP_MS = 250;

/** Un toque hace una cosa y dos toques otra. Con teclado siempre cuenta como uno. */
export function useDoubleTap(onSingle: () => void, onDouble: () => void) {
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    useEffect(() => () => clearTimeout(timer.current), []);

    return (e: MouseEvent) => {
        if (e.detail === 0) return onSingle();
        if (timer.current) {
            clearTimeout(timer.current);
            timer.current = undefined;
            return onDouble();
        }
        timer.current = setTimeout(() => { timer.current = undefined; onSingle(); }, DOUBLE_TAP_MS);
    };
}
