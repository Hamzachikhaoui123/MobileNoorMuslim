
import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  PermissionsAndroid,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import CompassHeading from 'react-native-compass-heading';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useIsFocused} from '@react-navigation/native';

import {Colors} from '../../../theme';

type Coordinates = {
  latitude: number;
  longitude: number;
};

const KAABA = {
  latitude: 21.4225,
  longitude: 39.8262,
};

const GOLD = '#C9A227';
const GREEN = '#087F5B';
const DARK = '#153D32';
const RED = '#C0392B';

const DIAL_SIZE = 270;
const DIAL_RADIUS = DIAL_SIZE / 2;
const MARKER_SIZE = 46;
const ALIGN_TOLERANCE = 7;

const TICKS = Array.from({length: 72}, (_, index) => index * 5);

const CARDINALS = [
  {label: 'N', angle: 0},
  {label: 'E', angle: 90},
  {label: 'S', angle: 180},
  {label: 'O', angle: 270},
];

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

const normalizeDegrees = (degrees: number) =>
  ((degrees % 360) + 360) % 360;

const shortestAngle = (degrees: number) =>
  ((((degrees + 180) % 360) + 360) % 360) - 180;

const formatKm = (value: number) =>
  Math.round(value).toLocaleString('fr-FR');

const calculateQiblaBearing = (position: Coordinates): number => {
  const latitude1 = toRadians(position.latitude);
  const latitude2 = toRadians(KAABA.latitude);
  const longitudeDifference = toRadians(
    KAABA.longitude - position.longitude,
  );

  const y = Math.sin(longitudeDifference) * Math.cos(latitude2);

  const x =
    Math.cos(latitude1) * Math.sin(latitude2) -
    Math.sin(latitude1) *
      Math.cos(latitude2) *
      Math.cos(longitudeDifference);

  return normalizeDegrees(
    Math.atan2(y, x) * (180 / Math.PI),
  );
};

const calculateDistance = (position: Coordinates): number => {
  const earthRadius = 6371;

  const latitude1 = toRadians(position.latitude);
  const latitude2 = toRadians(KAABA.latitude);

  const latitudeDifference = latitude2 - latitude1;
  const longitudeDifference = toRadians(
    KAABA.longitude - position.longitude,
  );

  const a =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(latitude1) *
      Math.cos(latitude2) *
      Math.sin(longitudeDifference / 2) ** 2;

  return (
    earthRadius *
    2 *
    Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  );
};

const getCardinalDirection = (degrees: number) => {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];

  return directions[
    Math.round(normalizeDegrees(degrees) / 45) % 8
  ];
};

const KaabaIcon = ({size = 32}: {size?: number}) => {
  const height = size * 0.92;
  const band = Math.max(2, size * 0.13);

  return (
    <View
      style={[
        kaabaStyles.body,
        {
          width: size,
          height,
          borderRadius: Math.max(2, size * 0.08),
        },
      ]}>
      <View
        style={[
          kaabaStyles.topEdge,
          {height: Math.max(1, size * 0.04)},
        ]}
      />

      <View
        style={[
          kaabaStyles.band,
          {
            top: height * 0.2,
            height: band,
          },
        ]}
      />

      <View
        style={[
          kaabaStyles.bandLine,
          {
            top: height * 0.2 + band + Math.max(1, size * 0.04),
            height: Math.max(1, size * 0.025),
          },
        ]}
      />

      <View
        style={[
          kaabaStyles.door,
          {
            right: size * 0.16,
            width: size * 0.2,
            height: height * 0.36,
            borderTopLeftRadius: size * 0.04,
            borderTopRightRadius: size * 0.04,
          },
        ]}
      />
    </View>
  );
};

const QiblaScreen = () => {
  const isFocused = useIsFocused();

  const [location, setLocation] = useState<Coordinates | null>(null);
  const [qiblaBearing, setQiblaBearing] = useState<number | null>(null);
  const [heading, setHeading] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [compassError, setCompassError] = useState<string | null>(null);

  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!isFocused) {
      return;
    }

    let active = true;

    const startCompass = async () => {
      try {
        const available = await CompassHeading.hasCompass();

        if (!active) {
          return;
        }

        if (!available) {
          setCompassError(
            'Boussole indisponible / البوصلة غير متوفرة على هذا الجهاز',
          );
          return;
        }

        await CompassHeading.start(2, ({heading: currentHeading}) => {
          if (active) {
            setHeading(normalizeDegrees(currentHeading));
          }
        });
      } catch (error) {
        if (active) {
          setCompassError(
            'Impossible de démarrer la boussole / تعذر تشغيل البوصلة',
          );
        }
      }
    };

    const initialize = async () => {
      setLoading(true);
      setLocationError(null);
      setCompassError(null);
      setHeading(null);

      try {
        if (Platform.OS === 'android') {
          const permission = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
            {
              title: 'Localisation / تحديد الموقع',
              message:
                'NoorMuslim utilise votre position pour calculer la Qibla / يستخدم نور مسلم موقعك لتحديد القبلة',
              buttonPositive: 'Autoriser / السماح',
              buttonNegative: 'Annuler / إلغاء',
            },
          );

          if (permission !== PermissionsAndroid.RESULTS.GRANTED) {
            if (active) {
              setLocationError(
                'Autorisation de localisation refusée.\nتم رفض إذن تحديد الموقع.',
              );
              setLoading(false);
            }
            return;
          }
        }

        if (!active) {
          return;
        }

        void startCompass();

        Geolocation.getCurrentPosition(
          position => {
            if (!active) {
              return;
            }

            const coordinates: Coordinates = {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            };

            setLocation(coordinates);
            setQiblaBearing(calculateQiblaBearing(coordinates));
            setLoading(false);
          },
          error => {
            if (!active) {
              return;
            }

            let message =
              'Position indisponible. Vérifiez votre GPS.\nالموقع غير متوفر، تحقق من نظام تحديد المواقع.';

            if (error.code === 1) {
              message =
                'Permission refusée. Autorisez la localisation dans les paramètres.\nتم رفض الإذن، يرجى السماح بتحديد الموقع من الإعدادات.';
            } else if (error.code === 3) {
              message =
                'Délai dépassé. Réessayez.\nانتهت مهلة تحديد الموقع، حاول مرة أخرى.';
            }

            setLocationError(message);
            setLoading(false);
          },
          {
            enableHighAccuracy: true,
            timeout: 20000,
            maximumAge: 10000,
          },
        );
      } catch (error) {
        if (active) {
          setLocationError(
            'Une erreur est survenue.\nحدث خطأ أثناء تحديد الموقع.',
          );
          setLoading(false);
        }
      }
    };

    void initialize();

    return () => {
      active = false;
      CompassHeading.stop().catch(() => undefined);
    };
  }, [isFocused, refreshKey]);

  const currentHeading = heading ?? 0;

  const relativeAngle =
    qiblaBearing !== null
      ? normalizeDegrees(qiblaBearing - currentHeading)
      : 0;

  const distance =
    location !== null ? calculateDistance(location) : null;

  const isAligned =
    heading !== null &&
    qiblaBearing !== null &&
    Math.abs(shortestAngle(relativeAngle)) <= ALIGN_TOLERANCE;

  const handleRefresh = () => {
    setLocation(null);
    setQiblaBearing(null);
    setRefreshKey(previous => previous + 1);
  };

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={['top', 'left', 'right']}>
      <StatusBar
        backgroundColor={Colors.background}
        barStyle="dark-content"
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>

        {/* HEADER */}
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <KaabaIcon size={36} />
          </View>

          <Text style={styles.title}>Direction de la Qibla</Text>

          <Text style={styles.arabicTitle}>
            اتجاه القبلة
          </Text>

          <Text style={styles.subtitle}>
            Orientez-vous vers la Sainte Kaaba
          </Text>

          <Text style={styles.arabicSubtitle}>
            استقبل القبلة نحو الكعبة المشرفة
          </Text>
        </View>

        {/* LOADING */}
        {loading && (
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color={GREEN} />

            <Text style={styles.loadingText}>
              Recherche de votre position...
            </Text>

            <Text style={styles.arabicText}>
              جارٍ تحديد موقعك...
            </Text>
          </View>
        )}

        {/* LOCATION ERROR */}
        {!loading && locationError && (
          <View style={styles.errorCard}>
            <Text style={styles.errorIcon}>!</Text>

            <Text style={styles.errorTitle}>
              Localisation indisponible
            </Text>

            <Text style={styles.arabicSectionTitle}>
              الموقع غير متوفر
            </Text>

            <Text style={styles.errorText}>
              {locationError}
            </Text>

            <Pressable
              style={({pressed}) => [
                styles.primaryButton,
                pressed && styles.pressed,
              ]}
              onPress={handleRefresh}>
              <Text style={styles.primaryButtonText}>
                Réessayer / إعادة المحاولة
              </Text>
            </Pressable>
          </View>
        )}

        {!loading && !locationError && qiblaBearing !== null && (
          <>
            {/* QIBLA BEARING */}
            <View style={styles.bearingCard}>
              <View style={styles.bearingTop}>
                <View style={styles.bearingTextBlock}>
                  <Text style={styles.cardLabel}>
                    ANGLE DE LA QIBLA
                  </Text>

                  <Text style={styles.arabicCardLabel}>
                    زاوية القبلة
                  </Text>
                </View>

                <View style={styles.smallKaaba}>
                  <KaabaIcon size={30} />
                </View>
              </View>

              <View style={styles.bearingBottom}>
                <Text style={styles.bearingValue}>
                  {qiblaBearing.toFixed(0)}°
                </Text>

                <View style={styles.directionBadge}>
                  <Text style={styles.directionText}>
                    {getCardinalDirection(qiblaBearing)}
                  </Text>
                </View>
              </View>

              <Text style={styles.bearingDescription}>
                Direction géographique depuis votre position
              </Text>

              <Text style={styles.arabicText}>
                اتجاه القبلة انطلاقاً من موقعك الحالي
              </Text>
            </View>

            {/* COMPASS */}
            <View style={styles.compassCard}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>
                  Boussole
                </Text>

                <Text style={styles.arabicSectionTitle}>
                  البوصلة
                </Text>
              </View>

              <Text style={styles.compassSubtitle}>
                Tournez votre téléphone pour trouver la Qibla
              </Text>

              <Text style={styles.arabicText}>
                أدر هاتفك لتحديد اتجاه القبلة
              </Text>

              <View
                style={[
                  styles.topIndicator,
                  isAligned && styles.topIndicatorActive,
                ]}
              />

              <View
                style={[
                  styles.dial,
                  isAligned && styles.dialAligned,
                ]}>

                {/* ROTATING DIAL */}
                <View
                  style={[
                    styles.layer,
                    {
                      transform: [
                        {rotate: `${-currentHeading}deg`},
                      ],
                    },
                  ]}>

                  {TICKS.map(angle => {
                    const major = angle % 30 === 0;

                    return (
                      <View
                        key={angle}
                        style={[
                          styles.layer,
                          {
                            transform: [{rotate: `${angle}deg`}],
                          },
                        ]}>
                        <View
                          style={
                            major
                              ? styles.tickMajor
                              : styles.tickMinor
                          }
                        />
                      </View>
                    );
                  })}

                  {CARDINALS.map(({label, angle}) => (
                    <View
                      key={label}
                      style={[
                        styles.layer,
                        {
                          transform: [{rotate: `${angle}deg`}],
                        },
                      ]}>
                      <Text
                        style={[
                          styles.cardinal,
                          label === 'N' && styles.cardinalNorth,
                          {
                            transform: [
                              {rotate: `${currentHeading - angle}deg`},
                            ],
                          },
                        ]}>
                        {label}
                      </Text>
                    </View>
                  ))}
                </View>

                {/* QIBLA NEEDLE */}
                <View
                  style={[
                    styles.layer,
                    {
                      transform: [
                        {rotate: `${relativeAngle}deg`},
                      ],
                    },
                  ]}>
                  <View
                    style={[
                      styles.needleStem,
                      isAligned && styles.needleAligned,
                    ]}
                  />

                  <View
                    style={[
                      styles.kaabaMarker,
                      isAligned && styles.kaabaMarkerAligned,
                      {
                        transform: [
                          {rotate: `${-relativeAngle}deg`},
                        ],
                      },
                    ]}>
                    <KaabaIcon size={25} />
                  </View>
                </View>

                <View style={styles.centerDot} />
              </View>

              {/* HEADING */}
              {heading !== null ? (
                <View style={styles.headingBox}>
                  <Text style={styles.headingValue}>
                    Cap du téléphone : {heading.toFixed(0)}°
                  </Text>

                  <Text style={styles.arabicText}>
                    اتجاه الهاتف : {heading.toFixed(0)}°
                  </Text>
                </View>
              ) : (
                !compassError && (
                  <Text style={styles.sensorWaiting}>
                    En attente du capteur / في انتظار المستشعر
                  </Text>
                )
              )}

              {compassError && (
                <Text style={styles.compassError}>
                  {compassError}
                </Text>
              )}

              {/* ALIGNMENT STATUS */}
              {heading !== null && (
                <View
                  style={[
                    styles.alignmentBox,
                    isAligned && styles.alignmentSuccess,
                  ]}>
                  <Text
                    style={[
                      styles.alignmentText,
                      isAligned && styles.alignmentTextSuccess,
                    ]}>
                    {isAligned
                      ? '✓ Vous êtes orienté vers la Qibla'
                      : 'Suivez la direction de la Kaaba'}
                  </Text>

                  <Text
                    style={[
                      styles.alignmentArabic,
                      isAligned && styles.alignmentTextSuccess,
                    ]}>
                    {isAligned
                      ? '✓ أنت الآن باتجاه القبلة'
                      : 'اتبع اتجاه الكعبة للوصول إلى القبلة'}
                  </Text>
                </View>
              )}
            </View>

            {/* DISTANCE AND COORDINATES */}
            <View style={styles.infoCard}>
              <View style={styles.distanceBlock}>
                <Text style={styles.distanceLabel}>
                  DISTANCE JUSQU'À LA KAABA
                </Text>

                <Text style={styles.arabicCardLabel}>
                  المسافة إلى الكعبة
                </Text>

                <Text style={styles.distanceValue}>
                  {distance !== null
                    ? `${formatKm(distance)} km`
                    : '--'}
                </Text>
              </View>

              <View style={styles.separator} />

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>
                  Latitude / خط العرض
                </Text>

                <Text style={styles.infoValue}>
                  {location?.latitude.toFixed(4) ?? '--'}
                </Text>
              </View>

              <View style={styles.separator} />

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>
                  Longitude / خط الطول
                </Text>

                <Text style={styles.infoValue}>
                  {location?.longitude.toFixed(4) ?? '--'}
                </Text>
              </View>
            </View>
          </>
        )}

        {/* CALIBRATION TIP */}
        <View style={styles.hintCard}>
          <View style={styles.hintHeader}>
            <Text style={styles.hintIcon}>✦</Text>

            <View>
              <Text style={styles.hintTitle}>
                Conseil de calibration
              </Text>

              <Text style={styles.hintArabicTitle}>
                نصيحة لمعايرة البوصلة
              </Text>
            </View>
          </View>

          <Text style={styles.hintText}>
            Tenez votre téléphone à plat, loin des objets métalliques.
            Si la direction est instable, décrivez doucement un huit
            avec votre téléphone.
          </Text>

          <Text style={styles.hintArabicText}>
            أمسك هاتفك بشكل أفقي بعيداً عن الأجسام المعدنية.
            إذا كان الاتجاه غير مستقر، حرّك الهاتف برفق على شكل
            الرقم 8 لمعايرة البوصلة.
          </Text>
        </View>

        {/* REFRESH */}
        {!loading && !locationError && (
          <Pressable
            style={({pressed}) => [
              styles.primaryButton,
              styles.refreshButton,
              pressed && styles.pressed,
            ]}
            onPress={handleRefresh}>
            <Text style={styles.primaryButtonText}>
              ↻  Actualiser ma position
            </Text>

            <Text style={styles.refreshArabic}>
              تحديث موقعي
            </Text>
          </Pressable>
        )}

        <Text style={styles.footer}>
          NoorMuslim • Votre compagnon spirituel
        </Text>

      </ScrollView>
    </SafeAreaView>
  );
};

const kaabaStyles = StyleSheet.create({
  body: {
    backgroundColor: '#1E1E1E',
    overflow: 'hidden',
  },
  topEdge: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: '#3A3A3A',
  },
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: GOLD,
  },
  bandLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: GOLD,
    opacity: 0.55,
  },
  door: {
    position: 'absolute',
    bottom: 0,
    backgroundColor: GOLD,
  },
});

const shadow = Platform.select({
  ios: {
    shadowColor: DARK,
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: {width: 0, height: 5},
  },
  android: {
    elevation: 3,
  },
  default: {},
});

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F4F8F5',
  },

  content: {
    flexGrow: 1,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 28,
  },

  header: {
    alignItems: 'center',
    marginBottom: 22,
  },

  headerIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: '#E6F3EC',
    borderWidth: 1.5,
    borderColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
  },

  title: {
    fontSize: 24,
    fontWeight: '800',
    color: DARK,
    textAlign: 'center',
  },

  arabicTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: GREEN,
    marginTop: 5,
    textAlign: 'center',
  },

  subtitle: {
    fontSize: 13,
    color: '#718078',
    marginTop: 7,
    textAlign: 'center',
  },

  arabicSubtitle: {
    fontSize: 14,
    color: '#718078',
    marginTop: 5,
    textAlign: 'center',
  },

  loadingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 30,
    alignItems: 'center',
    marginBottom: 18,
    ...shadow,
  },

  loadingText: {
    marginTop: 14,
    color: DARK,
    fontWeight: '600',
    fontSize: 14,
  },

  arabicText: {
    color: '#718078',
    fontSize: 13,
    marginTop: 5,
    textAlign: 'center',
    writingDirection: 'rtl',
  },

  errorCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    alignItems: 'center',
    marginBottom: 18,
    ...shadow,
  },

  errorIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FDECEA',
    color: RED,
    fontSize: 27,
    fontWeight: '800',
    textAlign: 'center',
    textAlignVertical: 'center',
  },

  errorTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: RED,
    marginTop: 12,
    textAlign: 'center',
  },

  arabicSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: DARK,
    marginTop: 5,
    textAlign: 'center',
    writingDirection: 'rtl',
  },

  errorText: {
    color: '#718078',
    fontSize: 13,
    lineHeight: 23,
    textAlign: 'center',
    marginTop: 12,
  },

  bearingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 20,
    marginBottom: 17,
    borderWidth: 1,
    borderColor: '#E4ECE7',
    ...shadow,
  },

  bearingTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  bearingTextBlock: {
    flex: 1,
  },

  cardLabel: {
    color: '#819087',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },

  arabicCardLabel: {
    color: '#819087',
    fontSize: 13,
    marginTop: 5,
    textAlign: 'left',
    writingDirection: 'rtl',
  },

  smallKaaba: {
    width: 56,
    height: 56,
    borderRadius: 17,
    backgroundColor: '#F8F2DF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  bearingBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },

  bearingValue: {
    fontSize: 44,
    fontWeight: '900',
    color: GREEN,
  },

  directionBadge: {
    backgroundColor: '#E6F3EC',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 8,
    marginLeft: 13,
  },

  directionText: {
    color: GREEN,
    fontSize: 17,
    fontWeight: '800',
  },

  bearingDescription: {
    fontSize: 12,
    color: '#819087',
    marginTop: 5,
  },

  compassCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingVertical: 23,
    paddingHorizontal: 14,
    alignItems: 'center',
    marginBottom: 17,
    borderWidth: 1,
    borderColor: '#E4ECE7',
    ...shadow,
  },

  sectionHeader: {
    alignItems: 'center',
  },

  sectionTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: DARK,
  },

  compassSubtitle: {
    fontSize: 12,
    color: '#819087',
    marginTop: 8,
    textAlign: 'center',
  },

  topIndicator: {
    width: 0,
    height: 0,
    borderLeftWidth: 11,
    borderRightWidth: 11,
    borderTopWidth: 16,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: GREEN,
    marginTop: 18,
    marginBottom: 6,
  },

  topIndicatorActive: {
    borderTopColor: GOLD,
  },

  dial: {
    width: DIAL_SIZE,
    height: DIAL_SIZE,
    borderRadius: DIAL_RADIUS,
    borderWidth: 3,
    borderColor: GREEN,
    backgroundColor: '#F7FAF8',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  dialAligned: {
    borderColor: GOLD,
    backgroundColor: '#FBF8EE',
  },

  layer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
  },

  tickMajor: {
    marginTop: 5,
    width: 2,
    height: 12,
    borderRadius: 1,
    backgroundColor: GREEN,
  },

  tickMinor: {
    marginTop: 5,
    width: 1,
    height: 6,
    backgroundColor: '#9BAAA2',
  },

  cardinal: {
    marginTop: 22,
    fontSize: 15,
    fontWeight: '900',
    color: '#718078',
  },

  cardinalNorth: {
    color: RED,
  },

  needleStem: {
    position: 'absolute',
    top: 64,
    width: 4,
    height: DIAL_RADIUS - 64,
    borderRadius: 3,
    backgroundColor: GREEN,
  },

  needleAligned: {
    backgroundColor: GOLD,
  },

  kaabaMarker: {
    marginTop: 16,
    width: MARKER_SIZE,
    height: MARKER_SIZE,
    borderRadius: MARKER_SIZE / 2,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: GREEN,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },

  kaabaMarkerAligned: {
    borderColor: GOLD,
    backgroundColor: '#FFF9E6',
  },

  centerDot: {
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    borderWidth: 4,
    borderColor: GREEN,
  },

  headingBox: {
    alignItems: 'center',
    marginTop: 17,
  },

  headingValue: {
    color: DARK,
    fontSize: 13,
    fontWeight: '700',
  },

  sensorWaiting: {
    color: '#819087',
    fontSize: 13,
    marginTop: 18,
    textAlign: 'center',
  },

  compassError: {
    color: RED,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 14,
  },

  alignmentBox: {
    alignSelf: 'stretch',
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 12,
    paddingVertical: 13,
    borderRadius: 14,
    marginTop: 17,
  },

  alignmentSuccess: {
    backgroundColor: '#E5F4EA',
  },

  alignmentText: {
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
    color: '#946200',
  },

  alignmentArabic: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    color: '#946200',
    marginTop: 5,
    writingDirection: 'rtl',
  },

  alignmentTextSuccess: {
    color: GREEN,
  },

  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 17,
    marginBottom: 17,
    borderWidth: 1,
    borderColor: '#E4ECE7',
    ...shadow,
  },

  distanceBlock: {
    alignItems: 'center',
    paddingBottom: 15,
  },

  distanceLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#819087',
    letterSpacing: 0.7,
  },

  distanceValue: {
    fontSize: 30,
    fontWeight: '900',
    color: GREEN,
    marginTop: 8,
  },

  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
  },

  infoLabel: {
    flex: 1,
    fontSize: 12,
    color: '#718078',
  },

  infoValue: {
    fontSize: 13,
    fontWeight: '800',
    color: DARK,
  },

  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#E3EBE5',
  },

  hintCard: {
    backgroundColor: '#E8F3EC',
    borderRadius: 18,
    padding: 17,
    marginBottom: 17,
    borderLeftWidth: 4,
    borderLeftColor: GOLD,
  },

  hintHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },

  hintIcon: {
    fontSize: 25,
    color: GOLD,
    marginRight: 10,
  },

  hintTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: DARK,
  },

  hintArabicTitle: {
    fontSize: 13,
    color: GREEN,
    marginTop: 3,
    writingDirection: 'rtl',
  },

  hintText: {
    fontSize: 12,
    lineHeight: 20,
    color: '#52645D',
  },

  hintArabicText: {
    fontSize: 13,
    lineHeight: 23,
    color: '#52645D',
    marginTop: 9,
    textAlign: 'left',
    writingDirection: 'rtl',
  },

  primaryButton: {
    backgroundColor: GREEN,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    paddingHorizontal: 18,
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
    textAlign: 'center',
  },

  refreshButton: {
    marginBottom: 18,
  },

  refreshArabic: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 5,
    writingDirection: 'rtl',
  },

  pressed: {
    opacity: 0.8,
    transform: [{scale: 0.98}],
  },

  retryButton: {
    marginTop: 18,
    alignSelf: 'stretch',
  },

  footer: {
    textAlign: 'center',
    color: '#9AA79F',
    fontSize: 11,
    marginTop: 5,
  },
});

export default QiblaScreen;
