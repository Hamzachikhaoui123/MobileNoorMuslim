import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import type {QuranAyah} from '../types/quran';
import {toArabicDigits} from '../utils/arabic';
import QuranTheme from '../theme/quranTheme';

interface Props {
  ayah: QuranAyah;
  isBookmarked: boolean;
  onToggleBookmark: (ayah: QuranAyah) => void;
}

export default function AyahCard({ayah, isBookmarked, onToggleBookmark}: Props) {
  return (
    <View style={styles.container}>
      <Text selectable style={styles.ayahText}>
        {ayah.text}
      </Text>

      <View style={styles.footer}>
        <Pressable
          onPress={() => onToggleBookmark(ayah)}
          accessibilityRole="button"
          accessibilityLabel={isBookmarked ? 'إزالة من المحفوظات' : 'حفظ الآية'}
          hitSlop={8}
          style={styles.bookmarkButton}>
          <Text style={[styles.bookmarkIcon, isBookmarked && styles.bookmarked]}>
            {isBookmarked ? '★' : '☆'}
          </Text>
          <Text style={styles.bookmarkLabel}>
            {isBookmarked ? 'محفوظة' : 'حفظ الآية'}
          </Text>
        </Pressable>

        <View style={styles.ayahNumber}>
          <Text style={styles.ayahNumberText}>{toArabicDigits(ayah.numberInSurah)}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 17,
    paddingVertical: 18,
    marginHorizontal: 14,
    marginBottom: 10,
    backgroundColor: QuranTheme.colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: QuranTheme.colors.border,
  },
  ayahText: {
    color: '#18241D',
    fontSize: 27,
    lineHeight: 51,
    textAlign: 'right',
    writingDirection: 'rtl',
    fontFamily: 'serif',
  },
  footer: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: QuranTheme.colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bookmarkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 6,
  },
  bookmarkIcon: {
    color: QuranTheme.colors.muted,
    fontSize: 22,
    marginRight: 6,
  },
  bookmarked: {
    color: QuranTheme.colors.gold,
  },
  bookmarkLabel: {
    fontSize: 12,
    color: QuranTheme.colors.muted,
  },
  ayahNumber: {
    minWidth: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: QuranTheme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ayahNumberText: {
    color: QuranTheme.colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
});
