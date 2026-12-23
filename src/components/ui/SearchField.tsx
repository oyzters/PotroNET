import { SearchIcon, XIcon } from 'lucide-react';

interface SearchFieldProps {
    value: string;
    onChange: (value: string) => void;
    label: string;
}

export function SearchField({ value, onChange, label }: SearchFieldProps) {
    return (
        <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
                type="search"
                value={value}
                onChange={e => onChange(e.target.value)}
                placeholder={label}
                aria-label={label}
                maxLength={80}
                className="h-11 w-full rounded-full border border-transparent bg-secondary pl-11 pr-11 text-base outline-none placeholder:text-muted-foreground focus:border-ring focus:bg-background [&::-webkit-search-cancel-button]:hidden"
            />
            {value && (
                <button type="button" onClick={() => onChange('')} aria-label="Borrar búsqueda" className="absolute right-1 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:text-foreground">
                    <XIcon className="size-4" />
                </button>
            )}
        </div>
    );
}
