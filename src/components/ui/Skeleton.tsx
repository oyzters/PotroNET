import { cn } from '@/lib/utils';

export function Skeleton({ className = '' }: { className?: string }) {
    return <div className={cn('skeleton rounded-md', className)} aria-hidden="true" />;
}

export function PostSkeleton({ withImage = false }: { withImage?: boolean }) {
    return (
        <div className="flex gap-3 border-b px-4 py-4">
            <Skeleton className="size-10 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2.5">
                <Skeleton className="h-3.5 w-36" />
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-3/5" />
                {withImage && <Skeleton className="aspect-video w-full rounded-xl" />}
            </div>
        </div>
    );
}

export function FeedSkeleton() {
    return (
        <>
            <PostSkeleton />
            <PostSkeleton withImage />
            <PostSkeleton />
        </>
    );
}

export function ProfileSkeleton() {
    return (
        <div className="space-y-4 px-4 py-6">
            <div className="flex items-start justify-between">
                <Skeleton className="size-24 rounded-full" />
                <Skeleton className="h-9 w-28 rounded-full" />
            </div>
            <div className="space-y-2">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-64" />
            </div>
            <Skeleton className="h-4 w-56" />
        </div>
    );
}

export function ListSkeleton({ count = 5 }: { count?: number }) {
    return (
        <>
            {Array.from({ length: count }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 border-b px-4 py-3">
                    <Skeleton className="size-10 shrink-0 rounded-full" />
                    <div className="flex-1 space-y-2">
                        <Skeleton className="h-3.5 w-32" />
                        <Skeleton className="h-3 w-20" />
                    </div>
                </div>
            ))}
        </>
    );
}

export function ChatSkeleton() {
    return <ListSkeleton count={6} />;
}
