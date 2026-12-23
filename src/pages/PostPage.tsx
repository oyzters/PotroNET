import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeftIcon, FileXIcon } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { PublicationCard } from '@/components/feed/PublicationCard';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PostSkeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { api, ApiError } from '@/lib/api';
import type { Publication } from '@/types/feed';

export function PostPage() {
    const { id } = useParams();
    return <Post key={id} id={id!} />;
}

/** La publicación encima de otra pantalla: completa en el teléfono, ventana en escritorio. */
export function PostOverlay() {
    const { id } = useParams();
    const navigate = useNavigate();
    return (
        <Dialog.Root open onOpenChange={() => navigate(-1)}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-[44] bg-overlay" />
                <Dialog.Content
                    aria-describedby={undefined}
                    onOpenAutoFocus={e => { e.preventDefault(); (e.currentTarget as HTMLElement).focus(); }}
                    className="fixed inset-0 z-[45] overflow-y-auto overscroll-contain bg-background outline-none md:inset-auto md:left-1/2 md:top-1/2 md:h-[92dvh] md:w-[600px] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-2xl md:border md:shadow-overlay"
                >
                    <Dialog.Title className="sr-only">Publicación</Dialog.Title>
                    <Post key={id} id={id!} />
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}

function Post({ id }: { id: string }) {
    const { session } = useAuth();
    const navigate = useNavigate();
    const token = session?.access_token;
    const [publication, setPublication] = useState<Publication | null>(null);
    const [problem, setProblem] = useState<'missing' | 'error' | null>(null);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        api<{ publication: Publication }>(`/publications/${id}`, { token })
            .then(data => { setPublication(data.publication); setProblem(null); })
            .catch(e => setProblem(e instanceof ApiError && (e.status === 404 || e.status === 400) ? 'missing' : 'error'));
    }, [id, token, attempt]);

    const goBack = () => { if (history.state?.idx > 0) navigate(-1); else navigate('/feed'); };

    return (
        <>
            <div className="pt-safe sticky top-0 z-20 border-b bg-background">
                <div className="flex h-14 items-center gap-1 px-2">
                    <Button variant="ghost" size="icon" className="size-11" onClick={goBack} aria-label="Volver"><ArrowLeftIcon className="size-5" /></Button>
                    <h1 className="font-display text-xl">Publicación</h1>
                </div>
            </div>
            {publication && <PublicationCard publication={publication} onRemoved={goBack} standalone />}
            {!publication && !problem && <PostSkeleton withImage />}
            {!publication && problem === 'missing' && (
                <EmptyState icon={FileXIcon} title="Esta publicación ya no existe" description="Quien la escribió la borró o se retiró." action={<Button asChild variant="outline"><Link to="/feed">Ir al inicio</Link></Button>} />
            )}
            {!publication && problem === 'error' && (
                <EmptyState icon={FileXIcon} title="No se pudo cargar" action={<Button variant="outline" onClick={() => setAttempt(n => n + 1)}>Reintentar</Button>} />
            )}
        </>
    );
}
