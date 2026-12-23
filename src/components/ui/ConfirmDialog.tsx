import type { ReactNode } from 'react';
import { Sheet } from './Sheet';
import { Button } from './button';
import { Spinner } from './Spinner';

interface ConfirmDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    children: ReactNode;
    confirmLabel: string;
    onConfirm: () => void;
    busy?: boolean;
    destructive?: boolean;
}

/** Confirmación para acciones que no se pueden deshacer. */
export function ConfirmDialog({ open, onOpenChange, title, children, confirmLabel, onConfirm, busy, destructive = true }: ConfirmDialogProps) {
    return (
        <Sheet
            open={open}
            onOpenChange={onOpenChange}
            title={title}
            size="sm"
            busy={busy}
            footer={(
                <div className="flex gap-2">
                    <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)} disabled={busy}>Cancelar</Button>
                    <Button variant={destructive ? 'destructive' : 'default'} className="flex-1" onClick={onConfirm} disabled={busy}>
                        {busy ? <Spinner /> : confirmLabel}
                    </Button>
                </div>
            )}
        >
            <div className="px-4 py-4 text-sm text-muted-foreground">{children}</div>
        </Sheet>
    );
}
