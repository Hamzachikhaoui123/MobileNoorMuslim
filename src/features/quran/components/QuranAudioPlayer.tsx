import React, {useMemo, useRef, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import Video, {type VideoRef} from 'react-native-video';
import {getSurahAudioUrl} from '../services/quranApi';
import {formatTime, toArabicDigits} from '../utils/arabic';
import QuranTheme from '../theme/quranTheme';

interface Props {
  surahNumber: number;
  surahName: string;
}

export default function QuranAudioPlayer({surahNumber, surahName}: Props) {
  const videoRef = useRef<VideoRef>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState(false);

  const source = useMemo(
    () => ({uri: getSurahAudioUrl(surahNumber)}),
    [surahNumber],
  );

  const progress = duration > 0 ? Math.min(currentTime / duration, 1) : 0;

  const seekBy = (seconds: number) => {
    if (duration <= 0) {
      return;
    }

    const nextTime = Math.max(0, Math.min(currentTime + seconds, duration));
    videoRef.current?.seek(nextTime);
    setCurrentTime(nextTime);
  };

  return (
    <View style={styles.container}>
      <Video
        ref={videoRef}
        source={source}
        paused={!isPlaying}
        muted={false}
        playInBackground={false}
        ignoreSilentSwitch="ignore"
        progressUpdateInterval={1000}
        onLoad={({duration: loadedDuration}) => {
          setDuration(loadedDuration);
          setAudioError(false);
        }}
        onProgress={({currentTime: nextTime}) => setCurrentTime(nextTime)}
        onEnd={() => {
          setIsPlaying(false);
          setCurrentTime(0);
          videoRef.current?.seek(0);
        }}
        onError={() => {
          setIsPlaying(false);
          setAudioError(true);
        }}
        style={styles.audioEngine}
      />

      <View style={styles.titleRow}>
        <View style={styles.audioIcon}>
          <Text style={styles.audioIconText}>♫</Text>
        </View>
        <View style={styles.titleInfo}>
          <Text style={styles.title}>استماع إلى السورة</Text>
          <Text style={styles.subtitle}>
            {surahName} • مشاري العفاسي
          </Text>
        </View>
      </View>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, {width: `${progress * 100}%`}]} />
      </View>

      <View style={styles.controlsRow}>
        <Text style={styles.time}>{toArabicDigits(formatTime(currentTime))}</Text>

        <Pressable
          onPress={() => seekBy(-15)}
          accessibilityRole="button"
          accessibilityLabel="الرجوع ١٥ ثانية"
          disabled={duration <= 0}
          style={[styles.skipButton, duration <= 0 && styles.disabledControl]}>
          <Text style={styles.skipText}>−١٥</Text>
        </Pressable>

        <Pressable
          onPress={() => {
            setAudioError(false);
            setIsPlaying(value => !value);
          }}
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
          style={styles.playButton}>
          <Text style={styles.playIcon}>{isPlaying ? 'Ⅱ' : '▶'}</Text>
        </Pressable>

        <Pressable
          onPress={() => seekBy(15)}
          accessibilityRole="button"
          accessibilityLabel="التقديم ١٥ ثانية"
          disabled={duration <= 0}
          style={[styles.skipButton, duration <= 0 && styles.disabledControl]}>
          <Text style={styles.skipText}>+١٥</Text>
        </Pressable>

        <Text style={styles.time}>{toArabicDigits(formatTime(duration))}</Text>
      </View>

      {audioError ? (
        <Text style={styles.errorText}>
          تعذر تشغيل التلاوة. تحقق من اتصالك بالإنترنت ثم حاول مجدداً.
        </Text>
      ) : null}
    </View>
  );
}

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
