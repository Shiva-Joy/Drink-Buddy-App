import React, { useState } from 'react';
import { Animated } from 'react-native';
import { YStack, Text, XStack } from 'tamagui';
import { Check, X, AlertTriangle, Info } from '@tamagui/lucide-icons';

const ToastContext = React.createContext();

const iconMap = {
  success: Check,
  error: X,
  warning: AlertTriangle,
  info: Info,
};

const colorMap = {
  success: '#FF9F43',
  error: '#E53935',
  warning: '#FF9F43',
  info: '#3B82F6',
};

const bgMap = {
  success: 'rgba(34, 197, 94, 0.08)',
  error: 'rgba(229, 57, 53, 0.08)',
  warning: 'rgba(245, 158, 11, 0.08)',
  info: 'rgba(59, 130, 246, 0.08)',
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const showToast = (message, type = 'success', duration = 3000) => {
    const id = Date.now();
    const animatedValue = new Animated.Value(0);

    setToasts((prev) => [...prev, { id, message, type, animatedValue }]);

    Animated.timing(animatedValue, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();

    setTimeout(() => {
      Animated.timing(animatedValue, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      });
    }, duration);
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <YStack
        position="absolute"
        top={50}
        left={0}
        right={0}
        alignItems="center"
        zIndex={9999}
        pointerEvents="none"
      >
        {toasts.map((toast) => {
          const IconComp = iconMap[toast.type] || Info;
          const iconColor = colorMap[toast.type] || '#3B82F6';
          const bg = bgMap[toast.type] || bgMap.info;

          return (
            <Animated.View
              key={toast.id}
              style={{
                opacity: toast.animatedValue,
                transform: [
                  {
                    translateY: toast.animatedValue.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-50, 0],
                    }),
                  },
                ],
                marginBottom: 10,
                width: '90%',
                maxWidth: 380,
              }}
            >
              <XStack
                backgroundColor="rgba(15, 15, 25, 0.85)"
                borderRadius={20}
                paddingHorizontal={18}
                paddingVertical={16}
                alignItems="center"
                gap={14}
                borderWidth={1}
                borderColor="rgba(255, 255, 255, 0.08)"
                borderLeftWidth={3}
                borderLeftColor={iconColor}
                shadowColor="#000"
                shadowOffset={{ width: 0, height: 8 }}
                shadowOpacity={0.25}
                shadowRadius={24}
                elevation={12}
                style={{
                  backdropFilter: 'blur(20px)',
                  WebkitBackdropFilter: 'blur(20px)',
                }}
              >
                <YStack
                  width={36}
                  height={36}
                  borderRadius={12}
                  backgroundColor={bg}
                  alignItems="center"
                  justifyContent="center"
                  borderWidth={1}
                  borderColor={`${iconColor}25`}
                >
                  <IconComp size={18} color={iconColor} />
                </YStack>
                <Text
                  color="rgba(255, 255, 255, 0.92)"
                  fontSize={14}
                  fontWeight="600"
                  flex={1}
                  letterSpacing={0.1}
                  lineHeight={20}
                >
                  {toast.message}
                </Text>
              </XStack>
            </Animated.View>
          );
        })}
      </YStack>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = React.useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
};
