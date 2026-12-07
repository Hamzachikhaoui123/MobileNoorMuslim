
import {API_BASE_URL} from '../../../config/api';

export interface Mosque {
  id: number;
  name: string;
  type: string;
  latitude: number;
  longitude: number;
  address: string;
  distanceMeters: number;
}

export interface MosqueSearchParams {
  latitude: number;
  longitude: number;
  radius?: number;
}

export async function getNearbyMosques({
  latitude,
  longitude,
  radius = 5000,
}: MosqueSearchParams): Promise<Mosque[]> {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error('Coordonnées GPS invalides.');
  }

  const url =
    `${API_BASE_URL}/api/mosques/nearby` +
    `?latitude=${latitude}` +
    `&longitude=${longitude}` +
    `&radius=${radius}`;

  console.log('MOSQUE API URL:', url);

  try {
    const response = await fetch(url);

    console.log('MOSQUE API STATUS:', response.status);

    if (response.status === 429) {
      throw new Error(
        'Vous avez effectué trop de recherches. Réessayez dans une minute.',
      );
    }

    if (!response.ok) {
      throw new Error(`Erreur serveur : ${response.status}`);
    }

    const data: unknown = await response.json();

    console.log('MOSQUE API DATA:', data);

    if (!Array.isArray(data)) {
      throw new Error('Format de réponse invalide du serveur.');
    }

    return data as Mosque[];
  } catch (error) {
    console.error('MOSQUE API ERROR:', error);

    if (error instanceof Error) {
      throw error;
    }

    throw new Error('Impossible de contacter le serveur.');
  }
}
