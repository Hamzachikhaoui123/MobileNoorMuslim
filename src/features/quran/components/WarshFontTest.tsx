
import React from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';

const WarshFontTest = () => {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>اختبار مصحف ورش</Text>

      <View style={styles.page}>
        <Text style={styles.surah}>
          سُورَةُ الْفَاتِحَةِ
        </Text>

        <Text style={styles.quran}>
          بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
        </Text>

        <Text style={styles.quran}>
          الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ
        </Text>

        <Text style={styles.quran}>
          الرَّحْمَٰنِ الرَّحِيمِ مَالِكِ يَوْمِ الدِّينِ
        </Text>
      </View>

      <Text style={styles.description}>
        Police officielle KFGQPC Warsh V3
      </Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#F5F0E5',
    padding: 20,
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    color: '#174C37',
    textAlign: 'center',
    marginBottom: 25,
    fontWeight: 'bold',
  },
  page: {
    backgroundColor: '#FFFDF5',
    padding: 20,
    borderWidth: 1,
    borderColor: '#D5C49A',
    borderRadius: 8,
  },
  surah: {
    fontFamily: 'KFGQPCWarshV3',
    fontSize: 27,
    textAlign: 'center',
    color: '#174C37',
    marginBottom: 25,
  },
  quran: {
    fontFamily: 'KFGQPCWarshV3',
    fontSize: 27,
    lineHeight: 65,
    textAlign: 'justify',
    writingDirection: 'rtl',
    color: '#17130E',
    marginBottom: 12,
  },
  description: {
    textAlign: 'center',
    marginTop: 20,
    color: '#777',
  },
});

export default WarshFontTest;
