import { useId } from 'react';
import { MODERATION_CATEGORIES, type ModerationCategory } from './categories';

interface CategoryPickerProps {
    value: ModerationCategory | '';
    onChange: (category: ModerationCategory) => void;
}

export function CategoryPicker({ value, onChange }: CategoryPickerProps) {
    const name = useId();
    return (
        <fieldset>
            <legend className="mb-2 text-sm font-semibold">¿Qué está pasando?</legend>
            <div className="divide-y overflow-hidden rounded-xl border">
                {MODERATION_CATEGORIES.map(category => (
                    <label key={category.value} className="flex cursor-pointer items-center gap-3 px-3 py-2.5 has-checked:bg-accent">
                        <span className="min-w-0 flex-1">
                            <span className="block text-sm font-medium">{category.label}</span>
                            <span className="block text-sm text-muted-foreground">{category.description}</span>
                        </span>
                        <input type="radio" name={name} checked={value === category.value} onChange={() => onChange(category.value)} className="size-4" />
                    </label>
                ))}
            </div>
        </fieldset>
    );
}
