import { useLocation, type Location } from 'react-router-dom';

interface OverlayState { background?: Location }

/** La pantalla que se queda debajo, si esta dirección se abrió encima de otra. */
export function backgroundOf(location: Location): Location | undefined {
    return (location.state as OverlayState | null)?.background;
}

/** Estado para abrir `/post/…` o `/reels?post=…` encima de la pantalla actual, que conserva su lugar. */
export function useOverlayState(): OverlayState {
    const location = useLocation();
    return { background: backgroundOf(location) ?? location };
}
