import React, {useRef, useState} from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';

import type {QuranStackParamList} from '../navigation/QuranNavigator';

type Props = NativeStackScreenProps<QuranStackParamList, 'WarshMushaf'>;

type WarshAyah = {
  number: number;
  text: string;
};

type WarshSurah = {
  number: number;
  name: string;
  basmala: string | null;
  ayahs: WarshAyah[];
};

type WarshQuranData = {
  edition: string;
  riwaya: string;
  language: string;
  source: string;
  surahCount: number;
  ayahMarkerCount: number;
  surahs: WarshSurah[];
};

const warshData = require('../data/warsh/quran-warsh.json') as WarshQuranData;

/**
 * Police coranique embarquée :
 *   src/features/quran/assets/fonts/KFGQPCWarshV3.ttf
 * Le texte utilise des caractères Unicode récents (U+0870–U+08FF, ex. U+08CC,
 * U+08F0–U+08F2) absents des polices système Android → carrés sans cette police.
 * - Android : nom du fichier sans extension.
 * - iOS     : nom PostScript de la police (à vérifier, voir console Xcode).
 */
const QURAN_FONT = Platform.select({
  android: 'KFGQPCWarshV3',
  ios: 'KFGQPCWarshV3',
  default: undefined,
});

/**
 * Secours UNIQUEMENT si la police n'est pas embarquée :
 * remplace / retire les signes uthmani non supportés par la police système.
 * ⚠️ Altère l'orthographe uthmani — laisser à false en production.
 */
const USE_FALLBACK = false;

function normalizeForSystemFont(text: string): string {
  return text
    .replace(/ٱ/g, 'ا') // ٱ alif wasla -> ا
    .replace(/ۡ/g, 'ْ') // ۡ sukun uthmani -> ْ
    .replace(/ۥ/g, 'و') // ۥ petit waw -> و
    .replace(/ۦ/g, 'ي') // ۦ petit ya -> ي
    .replace(/[ۖ-ۜ۟-ۤۧ-ࣰۭ-ࣿ]/g, '');
}

const prepare = (text: string) =>
  USE_FALLBACK ? normalizeForSystemFont(text) : text;

function toArabicDigits(value: number): string {
  return String(value).replace(/\d/g, digit => '٠١٢٣٤٥٦٧٨٩'[Number(digit)]);
}

export default function MushafReaderScreen({navigation}: Props) {
  const [surahNumber, setSurahNumber] = useState(1);
  const [showIndex, setShowIndex] = useState(false);

  const readerRef = useRef<ScrollView>(null);

  const surah = warshData.surahs.find(item => item.number === surahNumber);

  if (!surah) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <Text style={styles.errorText}>تعذر تحميل السورة.</Text>
      </SafeAreaView>
    );
  }

  const selectSurah = (number: number) => {
    setSurahNumber(number);
    setShowIndex(false);
    readerRef.current?.scrollTo({y: 0, animated: false});
  };

  const previousSurah = () => {
    if (surahNumber > 1) {
      selectSurah(surahNumber - 1);
    }
  };

  const nextSurah = () => {
    if (surahNumber < warshData.surahCount) {
      selectSurah(surahNumber + 1);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar backgroundColor="#174F35" barStyle="light-content" />

      {/* HEADER */}
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={styles.headerButton}>
          <Text style={styles.headerButtonText}>‹</Text>
        </Pressable>

        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>مصحف ورش</Text>
          <Text style={styles.headerSubtitle}>رواية ورش عن نافع</Text>
        </View>

        <Pressable
          onPress={() => setShowIndex(value => !value)}
          style={styles.headerButton}>
          <Text style={styles.headerButtonText}>☷</Text>
        </Pressable>
      </View>

      {/* SURAH INFORMATION */}
      <View style={styles.infoBar}>
        <Text style={styles.infoText}>
          السورة {toArabicDigits(surah.number)}
        </Text>
        <Text style={styles.infoText}>
          عدد الآيات: {toArabicDigits(surah.ayahs.length)}
        </Text>
      </View>

      {/* SURAH INDEX */}
      {showIndex && (
        <View style={styles.indexContainer}>
          <Text style={styles.indexTitle}>فهرس السور</Text>

          <ScrollView style={styles.indexList}>
            {warshData.surahs.map(item => {
              const selected = item.number === surahNumber;
              return (
                <Pressable
                  key={item.number}
                  onPress={() => selectSurah(item.number)}
                  style={[
                    styles.indexItem,
                    selected && styles.selectedIndexItem,
                  ]}>
                  <Text
                    style={[
                      styles.indexNumber,
                      selected && styles.selectedIndexText,
                    ]}>
                    {toArabicDigits(item.number)}
                  </Text>
                  <Text
                    style={[
                      styles.indexName,
                      selected && styles.selectedIndexNameText,
                    ]}>
                    {prepare(item.name)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* QURAN TEXT */}
      <ScrollView
        ref={readerRef}
        style={styles.reader}
        contentContainerStyle={styles.readerContent}>
        <View style={styles.mushafContainer}>
          <View style={styles.mushafBorder}>
            <Text style={styles.surahTitle}>{prepare(surah.name)}</Text>

            {surah.basmala ? (
              <Text style={styles.basmala}>{prepare(surah.basmala)}</Text>
            ) : null}

            <View style={styles.ayahContainer}>
              {surah.ayahs.map(ayah => (
                <Text key={ayah.number} style={styles.ayahText}>
                  {prepare(ayah.text)}{' '}
                  <Text style={styles.ayahNumber}>
                    ۝{toArabicDigits(ayah.number)}
                  </Text>{' '}
                </Text>
              ))}
            </View>

            <Text style={styles.surahFooter}>
              {toArabicDigits(surah.number)} /{' '}
              {toArabicDigits(warshData.surahCount)}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* SURAH NAVIGATION */}
      <View style={styles.bottomBar}>
        <Pressable
          onPress={previousSurah}
          disabled={surahNumber === 1}
          style={[
            styles.navigationButton,
            surahNumber === 1 && styles.disabledButton,
          ]}>
          <Text style={styles.navigationButtonText}>السابقة</Text>
        </Pressable>

        <View style={styles.counter}>
          <Text style={styles.counterText}>
            {toArabicDigits(surahNumber)} /{' '}
            {toArabicDigits(warshData.surahCount)}
          </Text>
        </View>

        <Pressable
          onPress={nextSurah}
          disabled={surahNumber === warshData.surahCount}
          style={[
            styles.navigationButton,
            surahNumber === warshData.surahCount && styles.disabledButton,
          ]}>
          <Text style={styles.navigationButtonText}>التالية</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

// Styles communs au texte coranique : police embarquée, PAS de fontWeight
// (sinon Android retombe sur la police système => carrés).
const quranText = {
  fontFamily: USE_FALLBACK ? undefined : QURAN_FONT,
  writingDirection: 'rtl' as const,
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F2E9',
  },
  header: {
    height: 76,
    backgroundColor: '#174F35',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
  },
  headerButton: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerButtonText: {
    color: '#FFFFFF',
    fontSize: 29,
  },
  headerTitleContainer: {
    alignItems: 'center',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: '#D6E7DA',
    fontSize: 12,
    marginTop: 3,
  },
  infoBar: {
    height: 43,
    backgroundColor: '#E9E3D4',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
  },
  infoText: {
    color: '#425D48',
    fontSize: 13,
    fontWeight: '700',
  },
  indexContainer: {
    maxHeight: 300,
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#DDD6C6',
  },
  indexTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#174F35',
    textAlign: 'right',
    marginBottom: 8,
  },
  indexList: {
    maxHeight: 245,
  },
  indexItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0EDE5',
  },
  selectedIndexItem: {
    backgroundColor: '#E8F0E8',
    borderRadius: 8,
  },
  indexNumber: {
    color: '#777777',
    fontSize: 14,
  },
  indexName: {
    ...quranText,
    color: '#263C2E',
    fontSize: 19,
    textAlign: 'right',
  },
  selectedIndexText: {
    color: '#174F35',
    fontWeight: '800',
  },
  selectedIndexNameText: {
    color: '#174F35', // pas de fontWeight sur la police coranique
  },
  reader: {
    flex: 1,
  },
  readerContent: {
    padding: 12,
    flexGrow: 1,
  },
  mushafContainer: {
    backgroundColor: '#FFFEF7',
    padding: 10,
    borderRadius: 5,
    elevation: 2,
  },
  mushafBorder: {
    borderWidth: 1,
    borderColor: '#C4AD78',
    padding: 15,
    minHeight: 450,
  },
  surahTitle: {
    ...quranText,
    color: '#174F35',
    fontSize: 24,
    textAlign: 'center',
    marginVertical: 18,
  },
  basmala: {
    ...quranText,
    color: '#174F35',
    fontSize: 25,
    lineHeight: 48,
    textAlign: 'center',
    marginBottom: 20,
  },
  ayahContainer: {
    paddingHorizontal: 3,
  },
  ayahText: {
    ...quranText,
    color: '#24251F',
    fontSize: 25,
    lineHeight: 54, // les polices uthmani ont des signes hauts/bas : plus d'interligne
    textAlign: 'justify',
  },
  ayahNumber: {
    color: '#A48A50',
    fontSize: 21,
  },
  surahFooter: {
    color: '#A48A50',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 30,
  },
  bottomBar: {
    height: 67,
    backgroundColor: '#174F35',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
  },
  navigationButton: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  navigationButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.35,
  },
  counter: {
    backgroundColor: 'rgba(255,255,255,0.13)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  counterText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  errorText: {
    color: '#B00020',
    fontSize: 18,
    textAlign: 'center',
    marginTop: 40,
  },
});