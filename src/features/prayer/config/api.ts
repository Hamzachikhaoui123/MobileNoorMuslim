import {Platform} from 'react-native';

export const API_BASE_URL = Platform.select({
  android: 'http://172.16.113.107:8080',
  ios: 'http://localhost:8080',
  default: 'http://localhost:8080',
});

// Pour un téléphone Android physique, remplace 172.16.113.107
// par l'adresse IP locale de ton ordinateur.
// Exemple : http://192.168.1.10:8080