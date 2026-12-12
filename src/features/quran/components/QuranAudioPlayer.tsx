
import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';

import Video, {type VideoRef} from 'react-native-video';

import {
  getFeaturedHafsReciters,
  getRecitationSurahAudioUrl,
  getSurahAudioUrl,
  type QuranReciterOption,
} from '../services/quranApi';

import {formatTime, toArabicDigits} from '../utils/arabic';

import QuranTheme from '../theme/quranTheme';

interface Props {
  surahNumber: number;
  surahName: string;
}

const STORAGE_KEY =
  '@noormuslim/quran/selected-recitation-v1';

const LEGACY_ALAFASY_CODE = 'legacy-alafasy';

const LEGACY_ALAFASY: QuranReciterOption = {
  reciterCode: LEGACY_ALAFASY_CODE,
  recitationCode: LEGACY_ALAFASY_CODE,
  name: 'مشاري العفاسي',
  nameLatin: 'Mishary Alafasy',
  riwayahCode: 'hafs_an_asim',
  style: 'murattal',
  availableSurahs: null,
};

export default function QuranAudioPlayer({
  surahNumber,
  surahName,
}: Props) {
  const videoRef = useRef<VideoRef>(null);

  const [reciters, setReciters] =
    useState<QuranReciterOption[]>([]);

  const [selectedRecitationCode, setSelectedRecitationCode] =
    useState('');

  const [isPickerOpen, setIsPickerOpen] =
    useState(false);

  const [loadingReciters, setLoadingReciters] =
    useState(true);

  const [loadingAudio, setLoadingAudio] =
    useState(false);

  const [audioUrl, setAudioUrl] = useState('');

  const [isPlaying, setIsPlaying] =
    useState(false);

  const [currentTime, setCurrentTime] =
    useState(0);

  const [duration, setDuration] =
    useState(0);

  const [audioError, setAudioError] =
    useState('');

  const selectedReciter = useMemo(
    () =>
      reciters.find(
        item =>
          item.recitationCode === selectedRecitationCode,
      ) ?? null,
    [reciters, selectedRecitationCode],
  );

  const source = useMemo(
    () => (audioUrl ? {uri: audioUrl} : undefined),
    [audioUrl],
  );

  const progress =
    duration > 0
      ? Math.min(currentTime / duration, 1)
      : 0;

  // ============================================
  // CHARGER LES RÉCITATEURS
  // ============================================

  useEffect(() => {
    let active = true;

    const loadReciters = async () => {
      setLoadingReciters(true);
      setIsPlaying(false);
      setIsPickerOpen(false);
      setAudioError('');

      try {
        let availableReciters: QuranReciterOption[] = [];

        try {
          availableReciters =
            await getFeaturedHafsReciters(surahNumber);
        } catch (error) {
          console.warn(
            'Catalogue MP3Quran indisponible:',
            error,
          );
        }

        if (!active) {
          return;
        }

        // Conserver Alafasy comme solution de secours.
        if (availableReciters.length === 0) {
          availableReciters = [LEGACY_ALAFASY];
        }

        let savedCode: string | null = null;

        try {
          savedCode = await AsyncStorage.getItem(STORAGE_KEY);
        } catch {
          // Continuer avec le choix par défaut.
        }

        if (!active) {
          return;
        }

        const savedReciter =
          availableReciters.find(
            item =>
              item.recitationCode === savedCode,
          );

        const alafasy =
          availableReciters.find(
            item =>
              /afasy/i.test(item.nameLatin) ||
              /afasy/i.test(item.reciterCode),
          );

        const defaultReciter =
          savedReciter ?? alafasy ?? availableReciters[0];

        setReciters(availableReciters);

        setSelectedRecitationCode(
          defaultReciter.recitationCode,
        );
      } catch (error) {
        console.error(
          'Erreur chargement réciteurs:',
          error,
        );

        if (active) {
          setReciters([LEGACY_ALAFASY]);
          setSelectedRecitationCode(
            LEGACY_ALAFASY_CODE,
          );
        }
      } finally {
        if (active) {
          setLoadingReciters(false);
        }
      }
    };

    void loadReciters();

    return () => {
      active = false;
    };
  }, [surahNumber]);

  // ============================================
  // CHARGER L'AUDIO
  // ============================================

  useEffect(() => {
    let active = true;

    if (!selectedRecitationCode) {
      setAudioUrl('');
      return;
    }

    const loadAudio = async () => {
      setLoadingAudio(true);
      setAudioUrl('');
      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(0);
      setAudioError('');

      try {
        const url =
          selectedRecitationCode === LEGACY_ALAFASY_CODE
            ? getSurahAudioUrl(surahNumber)
            : await getRecitationSurahAudioUrl(
                selectedRecitationCode,
                surahNumber,
              );

        if (active) {
          setAudioUrl(url);
        }
      } catch (error) {
        if (active) {
          setAudioError(
            error instanceof Error
              ? error.message
              : 'تعذر تحميل التلاوة.',
          );
        }
      } finally {
        if (active) {
          setLoadingAudio(false);
        }
      }
    };

    void loadAudio();

    return () => {
      active = false;
    };
  }, [selectedRecitationCode, surahNumber]);

  // ============================================
  // CHOISIR UN RÉCITEUR
  // ============================================

  const selectReciter = async (
    reciter: QuranReciterOption,
  ) => {
    setIsPickerOpen(false);
    setIsPlaying(false);
    setSelectedRecitationCode(
      reciter.recitationCode,
    );

    try {
      await AsyncStorage.setItem(
        STORAGE_KEY,
        reciter.recitationCode,
      );
    } catch {
      // Le choix reste actif pendant la session.
    }
  };

  // ============================================
  // AVANCER / RECULER
  // ============================================

  const seekBy = (seconds: number) => {
    if (duration <= 0 || loadingAudio) {
      return;
    }

    const nextTime = Math.max(
      0,
      Math.min(currentTime + seconds, duration),
    );

    videoRef.current?.seek(nextTime);
    setCurrentTime(nextTime);
  };

  // ============================================
  // TYPE DE RÉCITATION
  // ============================================

  const getStyleLabel = (style: string) => {
    switch (style) {
      case 'murattal':
        return 'مرتل';
      case 'mujawwad':
        return 'مجود';
      case 'muallim':
        return 'معلم';
      default:
        return 'تلاوة';
    }
  };

  return (
    <View style={styles.container}>

      {/* AUDIO ENGINE */}

      {source ? (
        <Video
          key={`${selectedRecitationCode}-${surahNumber}`}
          ref={videoRef}
          source={source}
          paused={!isPlaying}
          muted={false}
          playInBackground={false}
          ignoreSilentSwitch="ignore"
          progressUpdateInterval={1000}
          onLoad={({duration: loadedDuration}) => {
            setDuration(loadedDuration);
            setAudioError('');
          }}
          onProgress={({currentTime: nextTime}) => {
            setCurrentTime(nextTime);
          }}
          onEnd={() => {
            setIsPlaying(false);
            setCurrentTime(0);
            videoRef.current?.seek(0);
          }}
          onError={() => {
            setIsPlaying(false);
            setAudioError(
              'تعذر تشغيل التلاوة. تحقق من اتصالك بالإنترنت.',
            );
          }}
          style={styles.audioEngine}
        />
      ) : null}

      {/* TITRE */}

      <View style={styles.titleRow}>
        <View style={styles.audioIcon}>
          <Text style={styles.audioIconText}>♫</Text>
        </View>

        <View style={styles.titleInfo}>
          <Text style={styles.title}>
            استماع إلى السورة
          </Text>

          <Text style={styles.subtitle}>
            {surahName} •{' '}
            {selectedReciter?.name ?? 'اختر القارئ'}
          </Text>

          {selectedReciter?.nameLatin ? (
            <Text style={styles.latinName}>
              {selectedReciter.nameLatin}
            </Text>
          ) : null}
        </View>
      </View>

      {/* BOUTON CHOIX RÉCITEUR */}

      <Pressable
        style={styles.reciterButton}
        onPress={() =>
          setIsPickerOpen(value => !value)
        }
        disabled={loadingReciters}
        accessibilityRole="button">

        <View style={styles.reciterButtonTextContainer}>
          <Text style={styles.reciterButtonTitle}>
            القارئ
          </Text>

          <Text style={styles.reciterButtonName}>
            {loadingReciters
              ? 'جارٍ تحميل القراء...'
              : selectedReciter?.name ?? 'اختر القارئ'}
          </Text>
        </View>

        {loadingReciters ? (
          <ActivityIndicator
            color="#FFFFFF"
            size="small"
          />
        ) : (
          <Text style={styles.arrow}>
            {isPickerOpen ? '⌃' : '⌄'}
          </Text>
        )}
      </Pressable>

      {/* LISTE RÉCITEURS */}

      {isPickerOpen ? (
        <View style={styles.reciterList}>
          <ScrollView
            nestedScrollEnabled
            style={styles.reciterScroll}
            keyboardShouldPersistTaps="handled">

            {reciters.map(reciter => {
              const selected =
                reciter.recitationCode ===
                selectedRecitationCode;

              return (
                <Pressable
                  key={reciter.recitationCode}
                  onPress={() => selectReciter(reciter)}
                  style={[
                    styles.reciterItem,
                    selected && styles.selectedReciterItem,
                  ]}>

                  <View style={styles.reciterItemInfo}>
                    <Text
                      style={[
                        styles.reciterName,
                        selected && styles.selectedReciterText,
                      ]}>
                      {reciter.name}
                    </Text>

                    {reciter.nameLatin ? (
                      <Text style={styles.reciterLatin}>
                        {reciter.nameLatin}
                      </Text>
                    ) : null}

                    <Text style={styles.recitationStyle}>
                      {getStyleLabel(reciter.style)}
                    </Text>
                  </View>

                  <Text style={styles.checkIcon}>
                    {selected ? '✓' : '○'}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Text style={styles.riwayahNotice}>
            رواية حفص عن عاصم
          </Text>
        </View>
      ) : null}

      {/* PROGRESSION */}

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            {width: `${progress * 100}%`},
          ]}
        />
      </View>

      {/* COMMANDES */}

      <View style={styles.controlsRow}>
        <Text style={styles.time}>
          {toArabicDigits(formatTime(currentTime))}
        </Text>

        <Pressable
          onPress={() => seekBy(-15)}
          accessibilityRole="button"
          accessibilityLabel="الرجوع ١٥ ثانية"
          disabled={duration <= 0 || loadingAudio}
          style={[
            styles.skipButton,
            (duration <= 0 || loadingAudio) &&
              styles.disabledControl,
          ]}>
          <Text style={styles.skipText}>−١٥</Text>
        </Pressable>

        <Pressable
          onPress={() => {
            if (!audioUrl || loadingAudio) {
              return;
            }

            setAudioError('');
            setIsPlaying(value => !value);
          }}
          accessibilityRole="button"
          accessibilityLabel={
            isPlaying ? 'إيقاف مؤقت' : 'تشغيل'
          }
          disabled={!audioUrl || loadingAudio}
          style={[
            styles.playButton,
            (!audioUrl || loadingAudio) &&
              styles.disabledPlayButton,
          ]}>

          {loadingAudio ? (
            <ActivityIndicator
              color={QuranTheme.colors.primaryDark}
            />
          ) : (
            <Text style={styles.playIcon}>
              {isPlaying ? 'Ⅱ' : '▶'}
            </Text>
          )}
        </Pressable>

        <Pressable
          onPress={() => seekBy(15)}
          accessibilityRole="button"
          accessibilityLabel="التقديم ١٥ ثانية"
          disabled={duration <= 0 || loadingAudio}
          style={[
            styles.skipButton,
            (duration <= 0 || loadingAudio) &&
              styles.disabledControl,
          ]}>
          <Text style={styles.skipText}>+١٥</Text>
        </Pressable>

        <Text style={styles.time}>
          {toArabicDigits(formatTime(duration))}
        </Text>
      </View>

      {/* ERREUR AUDIO */}

      {audioError ? (
        <Text style={styles.errorText}>
          {audioError}
        </Text>
      ) : null}
    </View>
  );
}

// ============================================
// STYLES
// ============================================

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 14,
    marginTop: 12,
    marginBottom: 14,
    padding: 15,
    borderRadius: 19,
    backgroundColor: QuranTheme.colors.primaryDark,
  },

  audioEngine: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    left: 0,
    top: 0,
  },

  titleRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
  },

  audioIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  audioIconText: {
    color: '#FFFFFF',
    fontSize: 25,
  },

  titleInfo: {
    flex: 1,
    marginRight: 12,
    alignItems: 'flex-end',
  },

  title: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

  subtitle: {
    color: '#D7E8DE',
    fontSize: 12,
    marginTop: 4,
    textAlign: 'right',
  },

  latinName: {
    color: '#BBD6C7',
    fontSize: 10,
    marginTop: 3,
    textAlign: 'right',
  },

  reciterButton: {
    marginTop: 15,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.13)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  reciterButtonTextContainer: {
    flex: 1,
    alignItems: 'flex-end',
  },

  reciterButtonTitle: {
    color: '#BBD6C7',
    fontSize: 10,
  },

  reciterButtonName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 3,
  },

  arrow: {
    color: '#FFFFFF',
    fontSize: 22,
    marginLeft: 12,
  },

  reciterList: {
    marginTop: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    padding: 7,
  },

  reciterScroll: {
    maxHeight: 230,
  },

  reciterItem: {
    minHeight: 58,
    paddingHorizontal: 10,
    paddingVertical: 9,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E8E8E2',
  },

  selectedReciterItem: {
    backgroundColor: '#EAF2EC',
    borderRadius: 9,
  },

  reciterItemInfo: {
    flex: 1,
    alignItems: 'flex-end',
  },

  reciterName: {
    color: '#243B2E',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'right',
  },

  selectedReciterText: {
    color: '#174F35',
  },

  reciterLatin: {
    color: '#777777',
    fontSize: 10,
    marginTop: 2,
    textAlign: 'right',
  },

  recitationStyle: {
    color: '#927B4D',
    fontSize: 10,
    marginTop: 3,
  },

  checkIcon: {
    color: '#174F35',
    fontSize: 20,
    marginRight: 10,
  },

  riwayahNotice: {
    color: '#526A59',
    fontSize: 11,
    textAlign: 'center',
    paddingTop: 8,
  },

  progressTrack: {
    marginTop: 17,
    height: 4,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.24)',
    overflow: 'hidden',
  },

  progressFill: {
    height: 4,
    backgroundColor: '#E2C27C',
  },

  controlsRow: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  time: {
    color: '#D7E8DE',
    fontSize: 11,
    minWidth: 42,
    textAlign: 'center',
  },

  skipButton: {
    paddingHorizontal: 8,
    paddingVertical: 8,
  },

  skipText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },

  disabledControl: {
    opacity: 0.35,
  },

  playButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  disabledPlayButton: {
    opacity: 0.65,
  },

  playIcon: {
    color: QuranTheme.colors.primaryDark,
    fontSize: 19,
    fontWeight: '800',
  },

  errorText: {
    color: '#FFE1DC',
    fontSize: 12,
    marginTop: 9,
    textAlign: 'right',
    lineHeight: 19,
  },
});
