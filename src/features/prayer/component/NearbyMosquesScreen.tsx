
import React, {useCallback, useEffect, useState} from 'react';

import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {SafeAreaView} from 'react-native-safe-area-context';

import LocationService from '../../../services/LocationService';

import {getNearbyMosques} from '../services/mosqueService';

import type {Mosque} from '../services/mosqueService';

import {Colors, Spacing, Radius} from '../../../theme';

const SEARCH_RADIUS = 5000;

const NearbyMosquesScreen = () => {
  const [mosques, setMosques] = useState<Mosque[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [locationName, setLocationName] =
    useState('Localisation non définie');

  // Charger les mosquées proches
  const loadMosques = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError('');

      // Récupérer la position GPS
      const location =
        await LocationService.getCurrentLocation();

      setLocationName(
        `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`,
      );

      // Appeler le backend Spring Boot
      const result = await getNearbyMosques({
        latitude: location.latitude,
        longitude: location.longitude,
        radius: SEARCH_RADIUS,
      });

      // Trier du plus proche au plus éloigné
      const sortedMosques = [...result].sort(
        (a, b) => a.distanceMeters - b.distanceMeters,
      );

      setMosques(sortedMosques);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Impossible de charger les mosquées.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Chargement initial
  useEffect(() => {
    loadMosques();

  }, [loadMosques]);

  // Formater la distance
  const formatDistance = (distance: number): string => {
    if (!Number.isFinite(distance) || distance < 0) {
      return 'Distance indisponible';
    }

    if (distance < 1000) {
      return `${Math.round(distance)} m`;
    }

    return `${(distance / 1000).toFixed(1)} km`;
  };

  // Affichage d'une mosquée
  const renderMosque = ({item}: {item: Mosque}) => (
    <View style={styles.card}>
      <View style={styles.iconContainer}>
        <Text style={styles.mosqueIcon}>🕌</Text>
      </View>

      <View style={styles.cardInfo}>
        <Text style={styles.mosqueName}>
          {item.name || 'Mosquée sans nom'}
        </Text>

        <Text style={styles.address}>
          {item.address || 'Adresse non disponible'}
        </Text>

        <Text style={styles.distance}>
          À {formatDistance(item.distanceMeters)}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top']}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>
          Mosquées à proximité
        </Text>

        <Text style={styles.subtitle}>
          المساجد القريبة منك
        </Text>

        <Text style={styles.location}>
          📍 {locationName}
        </Text>

        <Text style={styles.resultCount}>
          {mosques.length} mosquée(s) trouvée(s)
        </Text>
      </View>

      {/* Chargement */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator
            size="large"
            color={Colors.primary}
          />

          <Text style={styles.loadingText}>
            Recherche des mosquées...
          </Text>
        </View>

      ) : error !== '' ? (
        /* Erreur */
        <View style={styles.center}>
          <Text style={styles.error}>
            {error}
          </Text>

          <Pressable
            style={styles.button}
            onPress={() => loadMosques()}
          >
            <Text style={styles.buttonText}>
              Réessayer
            </Text>
          </Pressable>
        </View>

      ) : (
        /* Liste complète */
        <FlatList
          data={mosques}
          keyExtractor={item => `${item.type}-${item.id}`}
          renderItem={renderMosque}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshing={refreshing}
          onRefresh={() => loadMosques(true)}
          ListEmptyComponent={
            <Text style={styles.empty}>
              Aucune mosquée trouvée dans un rayon de 5 km.
            </Text>
          }
        />
      )}
    </SafeAreaView>
  );
};

export default NearbyMosquesScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: Spacing.md,
  },

  header: {
    marginBottom: Spacing.lg,
  },

  title: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.primaryDark,
  },

  subtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 5,
  },

  location: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 10,
  },

  resultCount: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 12,
  },

  list: {
    paddingBottom: 30,
  },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },

  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },

  mosqueIcon: {
    fontSize: 25,
  },

  cardInfo: {
    flex: 1,
  },

  mosqueName: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },

  address: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 5,
  },

  distance: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '600',
    marginTop: 8,
  },

  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },

  loadingText: {
    marginTop: 12,
    color: Colors.textSecondary,
  },

  error: {
    color: Colors.error,
    textAlign: 'center',
    marginBottom: 15,
  },

  button: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: Radius.md,
  },

  buttonText: {
    color: Colors.white,
    fontWeight: '600',
  },

  empty: {
    textAlign: 'center',
    color: Colors.textSecondary,
    marginTop: 30,
  },
});
