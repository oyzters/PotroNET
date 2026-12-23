const API_URL = import.meta.env.VITE_API_URL || '/api';

interface FetchOptions extends RequestInit {
    token?: string;
}

export class ApiError extends Error {
    status: number;

    constructor(message: string, status: number) {
        super(message);
        this.status = status;
    }
}

export async function api<T = unknown>(
    endpoint: string,
    options: FetchOptions = {}
): Promise<T> {
    const { token, ...fetchOptions } = options;

    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(options.headers as Record<string, string>),
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}${endpoint}`, { ...fetchOptions, headers }).catch(() => {
        throw new ApiError('No hay conexión. Revisa tu internet e inténtalo de nuevo.', 0);
    });

    // Un error del servidor puede llegar sin JSON
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new ApiError(data?.error || 'Algo falló. Inténtalo de nuevo.', response.status);
    return data as T;
}
