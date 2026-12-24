
import React, {
  useCallback,
  useEffect,
  useState,
} from 'react';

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

import {
  getNearbyMosques,
  getMosqueRoute,
} from '../services/mosqueService';

import type {
  Mosque,
  MosqueRoute,
} from '../services/mosqueService';

import MosqueMap from './MosqueMap';

import {Colors, Spacing, Radius} from '../../../theme';

const SEARCH_RADIUS = 5000;

const NearbyMosquesScreen = () => {
  const [mosques, setMosques] = useState<Mosque[]>([]);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);

  const [selectedMosque, setSelectedMosque] =
    useState<Mosque | null>(null);

  const [route, setRoute] = useState<MosqueRoute | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState('');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [locationName, setLocationName] =
    useState('Localisation non définie');

  const loadMosques = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError('');
      setRoute(null);

      const location = await LocationService.getCurrentLocation();

      setLatitude(location.latitude);
      setLongitude(location.longitude);

      setLocationName(
        `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`,
      );

      const result = await getNearbyMosques({
        latitude: location.latitude,
        longitude: location.longitude,
        radius: SEARCH_RADIUS,
      });

      const sortedMosques = [...result].sort(
        (a, b) => a.distanceMeters - b.distanceMeters,
      );

      setMosques(sortedMosques);
      setSelectedMosque(sortedMosques[0] ?? null);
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

  useEffect(() => {
    loadMosques();
  }, [loadMosques]);

  // Calculer le véritable itinéraire piéton
  // chaque fois que la mosquée sélectionnée change.
  useEffect(() => {
    if (
      latitude === null ||
      longitude === null ||
      !selectedMosque
    ) {
      setRoute(null);
      setRouteLoading(false);
      setRouteError('');
      return;
    }

    let cancelled = false;

    const calculateRoute = async () => {
      try {
        setRoute(null);
        setRouteError('');
        setRouteLoading(true);

        const result = await getMosqueRoute({
          originLatitude: latitude,
          originLongitude: longitude,
          destinationLatitude: selectedMosque.latitude,
          destinationLongitude: selectedMosque.longitude,
        });

        if (!cancelled) {
          setRoute(result);
        }
      } catch (e) {
        if (!cancelled) {
          setRoute(null);
          setRouteError(
            e instanceof Error
              ? e.message
              : 'Impossible de calculer le trajet.',
          );
        }
      } finally {
        if (!cancelled) {
          setRouteLoading(false);
        }
      }
    };

    calculateRoute();

    return () => {
      cancelled = true;
    };
  }, [
    latitude,
    longitude,
    selectedMosque,
  ]);

  const formatDistance = (distance: number): string => {
    if (!Number.isFinite(distance) || distance < 0) {
      return 'Distance indisponible';
    }

    if (distance < 1000) {
      return `${Math.round(distance)} m`;
    }

    return `${(distance / 1000).toFixed(1)} km`;
  };

  const formatDuration = (seconds: number): string => {
    if (!Number.isFinite(seconds) || seconds < 0) {
      return 'Durée indisponible';
    }

    const minutes = Math.round(seconds / 60);

    if (minutes < 1) {
      return 'Moins d’une minute';
    }

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    if (hours > 0) {
      return remainingMinutes > 0
        ? `${hours} h ${remainingMinutes} min`
        : `${hours} h`;
    }

    return `${minutes} min`;
  };

  const renderMosque = ({item}: {item: Mosque}) => {
    const selected =
      selectedMosque?.id === item.id &&
      selectedMosque?.type === item.type;

    return (
      <Pressable
        style={[
          styles.card,
          selected && styles.selectedCard,
        ]}
        onPress={() => setSelectedMosque(item)}
      >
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
            {' '}à vol d'oiseau
          </Text>

          {selected && (
            <Text style={styles.selectedText}>
              Mosquée sélectionnée
            </Text>
          )}
        </View>
      </Pressable>
    );
  };

  const selectedMosqueKey = selectedMosque
    ? `${selectedMosque.type}-${selectedMosque.id}`
    : undefined;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>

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
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>

          <Pressable
            style={styles.button}
            onPress={() => loadMosques()}
          >
            <Text style={styles.buttonText}>Réessayer</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={mosques}
          keyExtractor={item => `${item.type}-${item.id}`}
          renderItem={renderMosque}
          showsVerticalScrollIndicator={false}
          refreshing={refreshing}
          onRefresh={() => loadMosques(true)}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            latitude !== null && longitude !== null ? (
              <View style={styles.mapSection}>
                <Text style={styles.sectionTitle}>
                  Carte des mosquées
                </Text>

                <MosqueMap
                  latitude={latitude}
                  longitude={longitude}
                  mosques={mosques}
                  selectedMosqueKey={selectedMosqueKey}
                  route={route}
                  onSelectMosque={setSelectedMosque}
                />

                {selectedMosque && (
                  <View style={styles.selectedInfo}>
                    <Text style={styles.selectedName}>
                      🕌 {selectedMosque.name || 'Mosquée sans nom'}
                    </Text>

                    <Text style={styles.address}>
                      {selectedMosque.address ||
                        'Adresse non disponible'}
                    </Text>

                    {routeLoading ? (
                      <View style={styles.routeLoading}>
                        <ActivityIndicator
                          size="small"
                          color={Colors.primary}
                        />
                        <Text style={styles.distance}>
                          Calcul de l'itinéraire piéton...
                        </Text>
                      </View>
                    ) : routeError !== '' ? (
                      <Text style={styles.routeError}>
                        {routeError}
                      </Text>
                    ) : route ? (
                      <>
                        <Text style={styles.routeTitle}>
                          <Text style={styles.routeIcon}>🚶 </Text>
                          Itinéraire piéton
                        </Text>

                        <View style={styles.routeStats}>
                          <View style={styles.routeStat}>
                            <Text style={styles.routeValue}>
                              {formatDistance(route.distanceMeters)}
                            </Text>
                            <Text style={styles.routeLabel}>
                              Distance réelle
                            </Text>
                          </View>

                          <View style={styles.routeStat}>
                            <Text style={styles.routeValue}>
                              {formatDuration(route.durationSeconds)}
                            </Text>
                            <Text style={styles.routeLabel}>
                              Durée estimée
                            </Text>
                          </View>
                        </View>
                      </>
                    ) : null}

                    <Text style={styles.airDistance}>
                      Distance à vol d'oiseau :{' '}
                      {formatDistance(selectedMosque.distanceMeters)}
                    </Text>
                  </View>
                )}

                <Text style={styles.sectionTitle}>
                  Liste des mosquées
                </Text>
              </View>
            ) : null
          }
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

  mapSection: {
    marginBottom: Spacing.md,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.primaryDark,
    marginBottom: Spacing.md,
    marginTop: Spacing.sm,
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

  selectedCard: {
    borderColor: Colors.primary,
    borderWidth: 2,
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

  selectedText: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: '700',
    marginTop: 6,
  },

  selectedInfo: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginTop: Spacing.md,
    marginBottom: Spacing.md,
  },

  selectedName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },

  routeLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    gap: 8,
  },

  routeTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primaryDark,
    marginTop: 14,
  },

  routeIcon: {
    color: Colors.primary,
  },

  routeStats: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 12,
  },

  routeStat: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: 12,
    borderRadius: Radius.md,
  },

  routeValue: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.primary,
  },

  routeLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 4,
  },

  airDistance: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 12,
  },

  routeError: {
    color: Colors.error,
    fontSize: 12,
    marginTop: 10,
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
