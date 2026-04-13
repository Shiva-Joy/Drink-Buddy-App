/**
 * Design System Input Component
 * Consistent input styling across all screens
 */

import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { Text } from 'tamagui';
import { Eye, EyeOff } from '@tamagui/lucide-icons';
import { DS_COLORS, DS_TYPOGRAPHY, DS_SIZES, DS_SPACING } from '../theme/designSystem';

export default function DSInput({
  label,
  placeholder,
  value,
  onChangeText,
  icon: Icon,
  secureTextEntry = false,
  error,
  disabled = false,
  multiline = false,
  numberOfLines = 1,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  style,
}) {
  const [isSecure, setIsSecure] = useState(secureTextEntry);
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={[styles.container, style]}>
      {label && (
        <Text
          color={DS_COLORS.textSecondary}
          fontSize={DS_TYPOGRAPHY.bodySmall}
          fontWeight={DS_TYPOGRAPHY.weightMedium}
          marginBottom={DS_SPACING.sm}
        >
          {label}
        </Text>
      )}
      
      <View style={[
        styles.inputWrapper,
        isFocused && styles.inputWrapperFocused,
        error && styles.inputWrapperError,
        disabled && styles.inputWrapperDisabled,
      ]}>
        {Icon && (
          <Icon
            size={DS_SIZES.iconSmall}
            color={error ? DS_COLORS.error : isFocused ? DS_COLORS.primary : DS_COLORS.textMuted}
            style={styles.leftIcon}
          />
        )}
        
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={DS_COLORS.textDisabled}
          secureTextEntry={isSecure}
          editable={!disabled}
          multiline={multiline}
          numberOfLines={numberOfLines}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          style={[
            styles.input,
            Icon && styles.inputWithLeftIcon,
            secureTextEntry && styles.inputWithRightIcon,
            multiline && styles.inputMultiline,
          ]}
        />
        
        {secureTextEntry && (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setIsSecure(!isSecure)}
            style={styles.rightIcon}
          >
            {isSecure ? (
              <EyeOff size={DS_SIZES.iconSmall} color={DS_COLORS.textMuted} />
            ) : (
              <Eye size={DS_SIZES.iconSmall} color={DS_COLORS.textMuted} />
            )}
          </TouchableOpacity>
        )}
      </View>
      
      {error && (
        <Text
          color={DS_COLORS.error}
          fontSize={DS_TYPOGRAPHY.caption}
          fontWeight={DS_TYPOGRAPHY.weightMedium}
          marginTop={DS_SPACING.xs}
        >
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: DS_SIZES.buttonMedium,
    borderRadius: DS_SIZES.radiusMedium,
    backgroundColor: DS_COLORS.bgSecondary,
    borderWidth: DS_SIZES.borderThin,
    borderColor: DS_COLORS.borderPrimary,
    paddingHorizontal: DS_SPACING.md,
  },
  inputWrapperFocused: {
    borderColor: DS_COLORS.primary,
    borderWidth: DS_SIZES.borderMedium,
  },
  inputWrapperError: {
    borderColor: DS_COLORS.error,
  },
  inputWrapperDisabled: {
    opacity: 0.5,
  },
  input: {
    flex: 1,
    color: DS_COLORS.textPrimary,
    fontSize: DS_TYPOGRAPHY.body,
    fontWeight: DS_TYPOGRAPHY.weightRegular,
  },
  inputWithLeftIcon: {
    marginLeft: DS_SPACING.sm,
  },
  inputWithRightIcon: {
    marginRight: DS_SPACING.sm,
  },
  inputMultiline: {
    height: 'auto',
    paddingVertical: DS_SPACING.md,
    textAlignVertical: 'top',
  },
  leftIcon: {
    marginRight: 0,
  },
  rightIcon: {
    padding: DS_SPACING.xs,
  },
});
