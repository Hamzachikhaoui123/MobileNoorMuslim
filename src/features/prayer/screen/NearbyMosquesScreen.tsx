import React, {useEffect, useState} from 'react';

import {
  ActivityIndicator,
  FlatList,
  PermissionsAndroid,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import Geolocation from '@react-native-community/geolocation';

import {
  getNearbyMosques,
  Mosque,
} from '../services/mosqueService';

const NearbyMosquesScreen = () => {
  const [mosques, setMosques] = useState<Mosque[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const requestLocationPermission = async () => {
    if (Platform.OS === 'android') {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      );

      return granted === PermissionsAndroid.RESULTS.GRANTED;
    }

    return true;
  };

  const loadMosques = async () => {
    setLoading(true);
    setError('');

    try {
      const permissionGranted = await requestLocationPermission();

      if (!permissionGranted) {
        throw new Error(
          'Autorisez la localisation pour trouver les mosquées proches.',
        );
      }

      Geolocation.getCurrentPosition(
        async position => {
          try {
            const result = await getNearbyMosques({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              radius: 5000,
            });

            setMosques(result);
          } catch (e) {
            setError(
              e instanceof Error
                ? e.message
                : 'Erreur lors de la recherche.',
            );
          } finally {
            setLoading(false);
          }
        },
        locationError => {
          setError(
            'Impossible de récupérer votre position. Vérifiez votre GPS.',
          );
          setLoading(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 10000,
        },
      );
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Une erreur est survenue.',
      );
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMosques();
  }, []);

  const renderMosque = ({item}: {item: Mosque}) => (
    <View style={styles.card}>
      <Text style={styles.mosqueName}>{item.name}</Text>

      <Text style={styles.address}>
        {item.address || 'Adresse non disponible'}
      </Text>

      <Text style={styles.distance}>
        À {item.distanceMeters} mètres
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Mosquées à proximité</Text>

      {loading ? (
        <ActivityIndicator size="large" color="#1FA67A" />
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>

          <Pressable style={styles.button} onPress={loadMosques}>
            <Text style={styles.buttonText}>Réessayer</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <Text style={styles.subtitle}>
            {mosques.length} mosquée(s) trouvée(s)
          </Text>

          <FlatList
            data={mosques}
            keyExtractor={item => String(item.id)}
            renderItem={renderMosque}
            ListEmptyComponent={
              <Text style={styles.empty}>
                Aucune mosquée trouvée dans cette zone.
              </Text>
            }
            refreshing={loading}
            onRefresh={loadMosques}
          />
        </>
      )}
    </SafeAreaView>
  );
};

export default NearbyMosquesScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F9F8',
    padding: 20,
  },
  title: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#1FA67A',
    marginBottom: 20,
  },
  subtitle: {
    color: '#555',
    marginBottom: 15,
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 14,
    marginBottom: 12,
    elevation: 2,
  },
  mosqueName: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#222',
  },
  address: {
    color: '#777',
    marginTop: 7,
  },
  distance: {
    color: '#1FA67A',
    marginTop: 10,
    fontWeight: '600',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  error: {
    color: '#D32F2F',
    textAlign: 'center',
    marginBottom: 15,
  },
  button: {
    backgroundColor: '#1FA67A',
    padding: 13,
    borderRadius: 10,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  empty: {
    textAlign: 'center',
    color: '#777',
    marginTop: 30,
  },
});