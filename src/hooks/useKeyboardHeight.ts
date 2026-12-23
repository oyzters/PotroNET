import { useEffect, useRef } from 'react';

/**
 * En iOS el teclado tapa la página en vez de encogerla. Ajusta el alto del elemento a lo que
 * queda visible; al cerrarse el teclado vuelve a mandar el CSS.
 */
export function useKeyboardHeight<T extends HTMLElement>() {
    const ref = useRef<T>(null);
    useEffect(() => {
        const viewport = window.visualViewport;
        if (!viewport) return;
        const update = () => {
            const el = ref.current;
            if (!el) return;
            const covered = window.innerHeight - viewport.height > 100 && viewport.scale === 1;
            el.style.height = covered ? `${viewport.height}px` : '';
            el.style.transform = covered ? `translateY(${viewport.offsetTop}px)` : '';
        };
        viewport.addEventListener('resize', update);
        viewport.addEventListener('scroll', update);
        return () => {
            viewport.removeEventListener('resize', update);
            viewport.removeEventListener('scroll', update);
        };
    }, []);
    return ref;
}
