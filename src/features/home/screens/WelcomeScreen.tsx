
import React from 'react';
import {StyleSheet, View} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';

import ScreenContainer from '../../../components/ScreenContainer';
import AppText from '../../../components/AppText';
import PrimaryButton from '../../../components/PrimaryButton';
import {Colors, Spacing, Radius} from '../../../theme';
import {RootStackParamList} from '../../../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Welcome'>;

const WelcomeScreen: React.FC<Props> = ({navigation}) => {
  return (
    <ScreenContainer>
      <View style={styles.container}>
        <View style={styles.header}>
          <AppText
            variant="title"
            color={Colors.primaryDark}
            weight="bold">
            NoorMuslim
          </AppText>

          <AppText
            variant="subtitle"
            color={Colors.secondary}
            align="center">
            نور المسلم
          </AppText>

          <AppText color={Colors.textSecondary} align="center">
            Votre compagnon spirituel au quotidien
          </AppText>
        </View>

        <View style={styles.card}>
          <AppText variant="subtitle" weight="semiBold" align="center">
            السلام عليكم
          </AppText>

          <AppText color={Colors.textSecondary} align="center">
            Que la paix soit sur vous
          </AppText>
        </View>

        <PrimaryButton
          title="Commencer"
          onPress={() => navigation.replace('MainTabs')}
        />
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 65,
    gap: Spacing.md,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
});

export default WelcomeScreen;
