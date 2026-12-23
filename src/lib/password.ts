/** Las mismas reglas que valida la API al crear la cuenta. */
export const PASSWORD_RULES = [
    { label: '10 caracteres', ok: (p: string) => p.length >= 10 },
    { label: 'Una mayúscula', ok: (p: string) => /[A-Z]/.test(p) },
    { label: 'Un número', ok: (p: string) => /[0-9]/.test(p) },
];

export const isValidPassword = (password: string) => PASSWORD_RULES.every(rule => rule.ok(password));
