import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import type {SurahSummary} from '../types/quran';
import {getRevelationLabel, toArabicDigits} from '../utils/arabic';
import QuranTheme from '../theme/quranTheme';

interface Props {
  surah: SurahSummary;
  onPress: (surah: SurahSummary) => void;
}

export default function SurahRow({surah, onPress}: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`فتح سورة ${surah.name}`}
      onPress={() => onPress(surah)}
      style={({pressed}) => [styles.container, pressed && styles.pressed]}>
      <View style={styles.numberBox}>
        <Text style={styles.number}>{toArabicDigits(surah.number)}</Text>
      </View>

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {surah.name}
        </Text>
        <Text style={styles.meta}>
          {getRevelationLabel(surah.revelationType)}  •  {toArabicDigits(surah.numberOfAyahs)} آيات
        </Text>
      </View>

      <Text style={styles.chevron}>‹</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 76,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: QuranTheme.colors.surface,
    borderWidth: 1,
    borderColor: QuranTheme.colors.border,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    marginBottom: 9,
  },
  pressed: {
    opacity: 0.75,
    backgroundColor: QuranTheme.colors.primarySoft,
  },
  numberBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: QuranTheme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  number: {
    color: QuranTheme.colors.primary,
    fontSize: 16,
    fontWeight: '700',
  },
  info: {
    flex: 1,
    marginHorizontal: 13,
    alignItems: 'flex-end',
  },
  name: {
    color: QuranTheme.colors.text,
    fontSize: 19,
    fontWeight: '700',
    textAlign: 'right',
  },
  meta: {
    color: QuranTheme.colors.muted,
    fontSize: 12,
    marginTop: 5,
    textAlign: 'right',
  },
  chevron: {
    color: QuranTheme.colors.muted,
    fontSize: 27,
    lineHeight: 29,
  },
});
