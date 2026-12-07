
import React from 'react';
import {StyleSheet, View} from 'react-native';

import ScreenContainer from './ScreenContainer';
import AppText from './AppText';
import {Colors, Spacing} from '../theme';

interface Props {
  title: string;
  subtitle: string;
  icon: string;
}

const FeaturePlaceholder: React.FC<Props> = ({
  title,
  subtitle,
  icon,
}) => {
  return (
    <ScreenContainer>
      <View style={styles.container}>
        <AppText align="center" style={styles.icon}>
          {icon}
        </AppText>

        <AppText
          variant="title"
          weight="bold"
          color={Colors.primaryDark}
          align="center">
          {title}
        </AppText>

        <AppText
          color={Colors.textSecondary}
          align="center">
          {subtitle}
        </AppText>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.md,
  },
  icon: {
    fontSize: 55,
    marginBottom: Spacing.md,
  },
});

export default FeaturePlaceholder;
