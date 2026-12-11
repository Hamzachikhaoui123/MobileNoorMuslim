
import React, {useEffect, useState} from 'react';

import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {Colors, Spacing, Radius} from '../../../theme';

import {getNearbyMosques} from '../services/mosqueService';

import type {Mosque} from '../services/mosqueService';

interface NearbyMosquesSectionProps {
  latitude: number | null;
  longitude: number | null;
  onPressSeeAll: () => void;
}

const SEARCH_RADIUS = 5000;
const MAX_MOSQUES = 3;

const NearbyMosquesSection = ({
  latitude,
  longitude,
  onPressSeeAll,
}: NearbyMosquesSectionProps) => {
  const [mosques, setMosques] = useState<Mosque[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const loadMosques = async () => {
      // Vérifier la disponibilité des coordonnées.
      if (
        latitude === null ||
        longitude === null
      ) {
        setMosques([]);
        setError('');
        setLoading(false);
        return;
      }

      // Valider les coordonnées GPS.
      if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        latitude < -90 ||
        latitude > 90 ||
        longitude < -180 ||
        longitude > 180
      ) {
        setMosques([]);
        setError('Les coordonnées GPS sont invalides.');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError('');

        const result = await getNearbyMosques({
          latitude,
          longitude,
          radius: SEARCH_RADIUS,
        });

        if (isMounted) {
          // Garantir le tri du plus proche au plus éloigné.
          const sortedMosques = [...result].sort(
            (a, b) => a.distanceMeters - b.distanceMeters,
          );

          // Afficher les trois premières mosquées.
          setMosques(sortedMosques.slice(0, MAX_MOSQUES));
        }
      } catch (e) {
        if (isMounted) {
          setMosques([]);

          setError(
            e instanceof Error
              ? e.message
              : 'Impossible de charger les mosquées.',
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadMosques();

    return () => {
      // Empêcher une ancienne requête de modifier l'écran.
      isMounted = false;
    };
  }, [latitude, longitude, refreshKey]);

  // Formater la distance.
  const formatDistance = (distance: number): string => {
    if (!Number.isFinite(distance) || distance < 0) {
      return 'Distance indisponible';
    }

    if (distance < 1000) {
      return `${Math.round(distance)} m`;
    }

    return `${(distance / 1000).toFixed(1)} km`;
  };

  // Actualiser la recherche.
  const handleRetry = () => {
    setRefreshKey(previous => previous + 1);
  };

  return (
    <View style={styles.container}>

      {/* Header */}
   {/* Header cliquable */}
<Pressable
  style={styles.header}
  onPress={onPressSeeAll}
  accessibilityRole="button"
  accessibilityLabel="Afficher toutes les mosquées à proximité"
>
  <View style={styles.headerInfo}>
    <Text style={styles.title}>
      Mosquées à proximité
    </Text>

    <Text style={styles.subtitle}>
      المساجد القريبة منك
    </Text>
  </View>

  <View style={styles.headerActions}>
    <Text style={styles.seeAllText}>
      Voir tout
    </Text>

    <Text style={styles.mosqueIcon}>🕌</Text>
  </View>
</Pressable>

      {/* Position GPS indisponible */}
      {latitude === null || longitude === null ? (
        <View style={styles.messageCard}>
          <Text style={styles.message}>
            Activez votre localisation pour trouver les mosquées proches.
          </Text>
        </View>

      ) : loading ? (
        // Chargement
        <View style={styles.loadingContainer}>
          <ActivityIndicator
            size="small"
            color={Colors.primary}
          />

          <Text style={styles.loadingText}>
            Recherche des mosquées...
          </Text>
        </View>

      ) : error !== '' ? (
        // Erreur
        <View style={styles.messageCard}>
          <Text style={styles.errorText}>
            {error}
          </Text>

          <Pressable
            style={styles.retryButton}
            onPress={handleRetry}
          >
            <Text style={styles.retryText}>
              Réessayer
            </Text>
          </Pressable>
        </View>

      ) : mosques.length === 0 ? (
        // Aucun résultat
        <View style={styles.messageCard}>
          <Text style={styles.message}>
            Aucune mosquée trouvée dans un rayon de 5 km.
          </Text>

          <Pressable
            style={styles.retryButton}
            onPress={handleRetry}
          >
            <Text style={styles.retryText}>
              Actualiser
            </Text>
          </Pressable>
        </View>

      ) : (
        // Liste des mosquées
        <View style={styles.list}>
          {mosques.map((mosque, index) => (
            <View
              key={`${mosque.type}-${mosque.id}-${index}`}
              style={styles.card}
            >
              <View style={styles.cardIcon}>
                <Text style={styles.iconText}>
                  🕌
                </Text>
              </View>

              <View style={styles.cardInfo}>
                <Text
                  style={styles.mosqueName}
                  numberOfLines={1}
                >
                  {mosque.name || 'Mosquée sans nom'}
                </Text>

                <Text
                  style={styles.address}
                  numberOfLines={1}
                >
                  {mosque.address || 'Adresse non disponible'}
                </Text>

                <Text style={styles.distance}>
                  À {formatDistance(mosque.distanceMeters)}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Informations de recherche */}
      {mosques.length > 0 && !loading && !error && (
        <Text style={styles.footer}>
          Les {mosques.length} mosquée(s) les plus proches
          {' • Rayon de 5 km'}
        </Text>
      )}

    </View>
  );
};

export default NearbyMosquesSection;
const styles = StyleSheet.create({
  container: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.md,
  },
headerInfo: {
  flex: 1,
},

headerActions: {
  flexDirection: 'row',
  alignItems: 'center',
},

seeAllText: {
  color: Colors.primary,
  fontSize: 13,
  fontWeight: '700',
  marginRight: 10,
},
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },

  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.primaryDark,
  },

  subtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
  },

  mosqueIcon: {
    fontSize: 27,
  },

  list: {
    gap: 10,
  },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },

  cardIcon: {
    width: 45,
    height: 45,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },

  iconText: {
    fontSize: 23,
  },

  cardInfo: {
    flex: 1,
  },

  mosqueName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },

  address: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
  },

  distance: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primary,
    marginTop: 5,
  },

  messageCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
  },

  message: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
  },

  loadingContainer: {
    backgroundColor: Colors.surface,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    alignItems: 'center',
  },

  loadingText: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 8,
  },

  errorText: {
    color: Colors.error,
    fontSize: 13,
    textAlign: 'center',
  },

  retryButton: {
    alignSelf: 'center',
    marginTop: Spacing.md,
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
  },

  retryText: {
    color: Colors.white,
    fontWeight: '600',
  },

  footer: {
    marginTop: Spacing.sm,
    textAlign: 'center',
    fontSize: 11,
    color: Colors.textSecondary,
  },
});
