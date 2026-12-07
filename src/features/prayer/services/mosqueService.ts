import {API_BASE_URL} from '../config/api';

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
  const url =
    `${API_BASE_URL}/api/mosques/nearby` +
    `?latitude=${latitude}` +
    `&longitude=${longitude}` +
    `&radius=${radius}`;

  try {
    const response = await fetch(url);

    if (response.status === 429) {
      throw new Error(
        'Vous avez effectué trop de recherches. Réessayez dans une minute.',
      );
    }

    if (!response.ok) {
      throw new Error(
        `Erreur serveur : ${response.status}`,
      );
    }

    return await response.json();
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }

    throw new Error('Impossible de contacter le serveur.');
  }
}