
import React from 'react';
import {
  Text,
  TextProps,
  StyleSheet,
  TextStyle,
} from 'react-native';

import {Colors, Typography} from '../theme';

interface AppTextProps extends TextProps {
  children: React.ReactNode;
  variant?: 'body' | 'subtitle' | 'title' | 'small';
  color?: string;
  weight?: 'regular' | 'medium' | 'semiBold' | 'bold';
  style?: TextStyle | TextStyle[];
  align?: 'left' | 'center' | 'right';
}

const AppText: React.FC<AppTextProps> = ({
  children,
  variant = 'body',
  color = Colors.text,
  weight = 'regular',
  align = 'left',
  style,
  ...props
}) => {
  return (
    <Text
      {...props}
      style={[
        styles.base,
        styles[variant],
        {color, fontWeight: Typography.weights[weight], textAlign: align},
        style,
      ]}>
      {children}
    </Text>
  );
};

const styles = StyleSheet.create({
  base: {
    includeFontPadding: false,
  },
  body: {
    fontSize: Typography.sizes.md,
  },
  subtitle: {
    fontSize: Typography.sizes.lg,
  },
  title: {
    fontSize: Typography.sizes.xxl,
  },
  small: {
    fontSize: Typography.sizes.sm,
  },
});

export default AppText;
