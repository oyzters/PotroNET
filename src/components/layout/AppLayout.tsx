import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Spinner } from '@/components/ui/Spinner';
import { cn } from '@/lib/utils';
import { BottomNavigation } from './BottomNavigation';
import { MobileHeader } from './MobileHeader';
import { RightPanel } from './RightPanel';
import { Sidebar } from './Sidebar';

/* Pantallas que necesitan todo el ancho: mapas y tablas */
const WIDE = ['/messages', '/roadmap', '/reels'];
/* Pantallas con su propio encabezado en el teléfono */
const OWN_HEADER = ['/reels', '/messages', '/search', '/post'];
/* Pantallas cuyas filas llegan de borde a borde */
const FLUSH = ['/feed', '/reels', '/post', '/profile', '/search', '/notifications', '/messages', '/professors', '/tutoring', '/resources', '/friends', '/rankings', '/moderation', '/sudo-tools'];

const matches = (paths: string[], pathname: string) => paths.some(p => pathname === p || pathname.startsWith(`${p}/`));

export function AppLayout() {
    const { pathname } = useLocation();
    const wide = matches(WIDE, pathname);

    return (
        <div className={cn('mx-auto flex min-h-dvh', wide ? 'max-w-7xl' : 'max-w-[1240px] justify-center')}>
            <Sidebar />
            <div className={cn('pb-safe-nav min-w-0 flex-1 md:pb-0', !wide && 'md:max-w-[620px] lg:border-r')}>
                {!matches(OWN_HEADER, pathname) && <MobileHeader />}
                <main className={cn(!matches(FLUSH, pathname) && 'px-4 py-4 md:px-6')}>
                    <Suspense fallback={<div className="flex justify-center py-16 text-muted-foreground"><Spinner className="size-6" /></div>}>
                        <Outlet />
                    </Suspense>
                </main>
            </div>
            {!wide && <RightPanel />}
            <BottomNavigation />
        </div>
    );
}
