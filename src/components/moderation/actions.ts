export interface ModerationAction {
    id: string;
    action_type: string;
    category: string | null;
    reason: string | null;
    created_at: string;
    meta: { new_role?: string } | null;
    target_user: { id: string; full_name: string } | null;
    moderator: { id: string; full_name: string } | null;
}

/** Qué hizo quien modera, para leerse después de su nombre. */
export const ACTIONS: Record<string, string> = {
    delete_publication: 'retiró una publicación de',
    delete_comment: 'retiró un comentario de',
    delete_review: 'retiró una reseña',
    send_notice: 'mandó un aviso',
    warn_user: 'le envió una advertencia a',
    ban_user: 'suspendió a',
    unban_user: 'reactivó a',
    delete_user: 'eliminó una cuenta',
    role_change: 'cambió el rol de',
    resolve_report: 'atendió un reporte',
    dismiss_report: 'descartó un reporte',
};

export const ROLE_NAMES: Record<string, string> = { user: 'Estudiante', admin: 'Moderación', sudo: 'Administración' };
