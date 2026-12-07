
import Config from 'react-native-config';
import {Platform} from 'react-native';

const ANDROID_API_URL = Config.API_BASE_URL_ANDROID;
const IOS_API_URL = Config.API_BASE_URL_IOS;

export const API_BASE_URL =
  Platform.OS === 'android'
    ? ANDROID_API_URL
    : IOS_API_URL;

console.log('API CONFIG:', {
  platform: Platform.OS,
  androidUrl: ANDROID_API_URL,
  iosUrl: IOS_API_URL,
  selectedUrl: API_BASE_URL,
});

if (!API_BASE_URL) {
  console.error('API_BASE_URL est vide. Vérifie le fichier .env.');
}
