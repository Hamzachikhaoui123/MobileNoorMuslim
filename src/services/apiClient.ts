import {API_BASE_URL} from '../config/api';

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number = 0,
    public retryAfter?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function apiGet<T>(path: string): Promise<T> {
  if (!API_BASE_URL) {
    throw new ApiError(
      'URL du backend non configurée. Vérifiez votre fichier .env.',
    );
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  const url = `${API_BASE_URL}${normalizedPath}`;

  let response: Response;

  try {
    response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    });
  } catch {
    throw new ApiError(
      'Impossible de contacter le serveur. Vérifiez votre connexion.',
    );
  }

  const responseText = await response.text();

  let data: any = null;

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      if (response.ok) {
        throw new ApiError('Le serveur a retourné une réponse invalide.', response.status);
      }
    }
  }

  if (!response.ok) {
    if (response.status === 429) {
      throw new ApiError(
        data?.message ??
          'Trop de requêtes. Veuillez réessayer plus tard.',
        429,
        response.headers.get('Retry-After') ?? undefined,
      );
    }

    throw new ApiError(
      data?.message ?? `Erreur serveur : ${response.status}`,
      response.status,
    );
  }

  return data as T;
}