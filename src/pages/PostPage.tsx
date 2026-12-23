import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeftIcon, FileXIcon } from 'lucide-react';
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
            <div className="flex h-14 items-center gap-1 border-b px-2">
                <Button variant="ghost" size="icon" className="size-11" onClick={goBack} aria-label="Volver"><ArrowLeftIcon className="size-5" /></Button>
                <h1 className="font-display text-xl">Publicación</h1>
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
