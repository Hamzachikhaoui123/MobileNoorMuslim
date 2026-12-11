import React, {useCallback, useState} from 'react';
import {ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useFocusEffect} from '@react-navigation/native';
import type {QuranBookmark} from '../types/quran';
import {getBookmarks, toggleBookmark} from '../services/quranStorage';
import {toArabicDigits} from '../utils/arabic';
import QuranTheme from '../theme/quranTheme';
import type {QuranStackParamList} from '../navigation/QuranNavigator';

type Props = NativeStackScreenProps<QuranStackParamList, 'QuranBookmarks'>;

export default function QuranBookmarksScreen({navigation}: Props) {
  const [bookmarks, setBookmarks] = useState<QuranBookmark[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getBookmarks()
        .then(items => {
          if (active) setBookmarks(items);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, []),
  );

  const removeBookmark = async (item: QuranBookmark) => {
    try {
      const updated = await toggleBookmark(item);
      setBookmarks(updated);
    } catch {
      // Keep the current list visible if storage is temporarily unavailable.
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backIcon}>›</Text>
        </Pressable>
        <Text style={styles.title}>الآيات المحفوظة</Text>
        <View style={styles.placeholder} />
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={QuranTheme.colors.primary} />
        </View>
      ) : (
        <FlatList
          data={bookmarks}
          keyExtractor={item => String(item.ayahGlobalNumber)}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>☆</Text>
              <Text style={styles.emptyTitle}>لا توجد آيات محفوظة بعد</Text>
              <Text style={styles.emptySubtitle}>يمكنك حفظ أي آية من صفحة القراءة لتظهر هنا.</Text>
            </View>
          }
          renderItem={({item}) => (
            <View style={styles.card}>
              <Pressable
                onPress={() => navigation.navigate('QuranReader', {surahNumber: item.surahNumber})}
                style={styles.verseContent}>
                <Text style={styles.surahName}>{item.surahName} · الآية {toArabicDigits(item.ayahNumber)}</Text>
                <Text selectable style={styles.verseText}>{item.ayahText}</Text>
              </Pressable>
              <Pressable onPress={() => void removeBookmark(item)} style={styles.removeButton}>
                <Text style={styles.removeText}>إزالة ☆</Text>
              </Pressable>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {flex: 1, backgroundColor: QuranTheme.colors.background},
  header: {minHeight: 58, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  backButton: {width: 40, height: 40, borderRadius: 13, backgroundColor: QuranTheme.colors.surface, borderWidth: 1, borderColor: QuranTheme.colors.border, alignItems: 'center', justifyContent: 'center'},
  backIcon: {color: QuranTheme.colors.primary, fontSize: 30, lineHeight: 32},
  title: {color: QuranTheme.colors.text, fontSize: 17, fontWeight: '800'},
  placeholder: {width: 40},
  listContent: {paddingHorizontal: 14, paddingTop: 12, paddingBottom: 24, flexGrow: 1},
  centered: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  empty: {flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 25},
  emptyIcon: {color: QuranTheme.colors.gold, fontSize: 48},
  emptyTitle: {color: QuranTheme.colors.text, fontSize: 16, fontWeight: '700', marginTop: 12},
  emptySubtitle: {color: QuranTheme.colors.muted, fontSize: 13, textAlign: 'center', lineHeight: 21, marginTop: 7},
  card: {backgroundColor: QuranTheme.colors.surface, borderRadius: 17, borderWidth: 1, borderColor: QuranTheme.colors.border, padding: 15, marginBottom: 10},
  verseContent: {gap: 9},
  surahName: {color: QuranTheme.colors.primary, fontSize: 12, fontWeight: '700', textAlign: 'right'},
  verseText: {color: QuranTheme.colors.text, fontSize: 23, lineHeight: 43, textAlign: 'right', writingDirection: 'rtl', fontFamily: 'serif'},
  removeButton: {alignSelf: 'flex-start', paddingVertical: 7, paddingHorizontal: 9, marginTop: 9},
  removeText: {color: QuranTheme.colors.error, fontSize: 12, fontWeight: '600'},
});
