import { cssInterop } from 'nativewind';
import { Animated } from 'react-native';

// Depuis React Native 0.88, NativeWind n'applique plus className à Animated.View
// sans enregistrement explicite.
cssInterop(Animated.View, { className: 'style' });
