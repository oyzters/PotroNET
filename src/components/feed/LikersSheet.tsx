import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HeartIcon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { Sheet } from '@/components/ui/Sheet';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { api } from '@/lib/api';
import type { Author } from '@/types/feed';

export function LikersSheet({ open, onOpenChange, publicationId }: { open: boolean; onOpenChange: (open: boolean) => void; publicationId: string }) {
    const { session } = useAuth();
    const token = session?.access_token;
    const [likers, setLikers] = useState<Author[] | null>(null);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!open || !token) return;
        api<{ likers: Author[] }>(`/publications/${publicationId}/likes?limit=50`, { token })
            .then(data => { setLikers(data.likers); setError(''); })
            .catch(e => setError(e instanceof Error ? e.message : 'No se pudo cargar la lista'));
    }, [open, publicationId, token]);

    return (
        <Sheet open={open} onOpenChange={onOpenChange} title="Me gusta">
            <div className="min-h-40">
                {error && <p role="alert" className="p-6 text-center text-sm text-muted-foreground">{error}</p>}
                {!error && !likers && <ListSkeleton count={3} />}
                {!error && likers?.length === 0 && <EmptyState icon={HeartIcon} title="Aún no hay me gusta" />}
                {!error && likers?.map(person => (
                    <Link key={person.id} to={`/profile/${person.id}`} className="flex items-center gap-3 px-4 py-2.5 font-medium transition-colors hover:bg-accent">
                        <Avatar name={person.full_name} url={person.avatar_url} />
                        {person.full_name}
                    </Link>
                ))}
            </div>
        </Sheet>
    );
}
