import type { Publication, PublicationMedia } from '@/types/feed';

/** Fotos y videos; las publicaciones viejas solo traen `image_url`. */
export function mediaOf(publication: Publication): PublicationMedia[] {
    if (publication.media?.length) return publication.media;
    return publication.image_url ? [{ type: 'image', url: publication.image_url }] : [];
}
