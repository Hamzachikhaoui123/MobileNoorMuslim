declare module 'react-native-config' {
  export interface NativeConfig {
    API_BASE_URL_ANDROID?: string;
    API_BASE_URL_IOS?: string;
  }

  const Config: NativeConfig;

  export default Config;
}