import { Link } from 'react-router-dom';
import { SuggestedPeople } from '@/components/feed/SuggestedPeople';

const LINKS = [
    { to: '/guidelines', label: 'Normas' },
    { to: '/terms', label: 'Términos' },
    { to: '/privacy', label: 'Privacidad' },
];

export function RightPanel() {
    return (
        <aside className="sticky top-0 hidden h-dvh w-80 shrink-0 overflow-y-auto px-5 py-4 lg:block">
            <SuggestedPeople />
            <footer className="mt-4 flex flex-wrap gap-x-3 gap-y-1 px-1 text-xs text-muted-foreground">
                {LINKS.map(link => <Link key={link.to} to={link.to} className="hover:underline">{link.label}</Link>)}
                <span>PotroNET {new Date().getFullYear()}</span>
            </footer>
        </aside>
    );
}
