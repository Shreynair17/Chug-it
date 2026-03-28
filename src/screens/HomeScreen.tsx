import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Animated, Dimensions
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import {
  getWakeTime, getSleepTime,
  getLastDrinkTime, setLastDrinkTime
} from '../utils/storage';
import { formatTime } from '../utils/timeUtils';
import type { NavProp } from '../types/navigation';
import { Colors, FontSize, FontFamily, Spacing } from '../constants/theme';

const INTERVAL_MS = 60 * 60 * 1000; // 1 hour in ms
const { width } = Dimensions.get('window');
const BUTTON_SIZE = width * 0.68;

function getSecondsLeft(lastDrink: Date | null): number {
  if (!lastDrink) return INTERVAL_MS / 1000;
  const elapsed = (Date.now() - lastDrink.getTime()) / 1000;
  const remaining = INTERVAL_MS / 1000 - elapsed;
  return Math.max(0, Math.floor(remaining));
}

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function getLastDrinkLabel(lastDrink: Date | null): string {
  if (!lastDrink) return 'Tap when you drink';
  const mins = Math.floor((Date.now() - lastDrink.getTime()) / 60000);
  if (mins < 1) return 'Just now — great job!';
  if (mins === 1) return 'Last drink: 1 min ago';
  return `Last drink: ${mins} min ago`;
}

type Props = { navigation: NavProp<'Home'> };

export default function HomeScreen({ navigation }: Props) {
  const [wake,       setWakeT]      = useState<Date | null>(null);
  const [sleep,      setSleepT]     = useState<Date | null>(null);
  const [lastDrink,  setLastDrink]  = useState<Date | null>(null);
  const [secsLeft,   setSecsLeft]   = useState(INTERVAL_MS / 1000);
  const [lastLabel,  setLastLabel]  = useState('Tap when you drink');
  const scaleAnim  = useRef(new Animated.Value(1)).current;
  const pulseAnim  = useRef(new Animated.Value(1)).current;
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load times on focus
  useFocusEffect(useCallback(() => {
    let active = true;
    (async () => {
      const [w, s, ld] = await Promise.all([
        getWakeTime(), getSleepTime(), getLastDrinkTime()
      ]);
      if (!active) return;
      setWakeT(w);
      setSleepT(s);
      setLastDrink(ld);
      setSecsLeft(getSecondsLeft(ld));
      setLastLabel(getLastDrinkLabel(ld));
    })();
    return () => { active = false; };
  }, []));

  // Tick every second
  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setSecsLeft(prev => {
        const next = prev - 1;
        return next <= 0 ? 0 : next;
      });
      setLastLabel(getLastDrinkLabel(lastDrink));
    }, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [lastDrink]);

  // Pulse animation when timer hits zero
  useEffect(() => {
    if (secsLeft > 0) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.06, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1.00, duration: 800, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [secsLeft]);

  async function handleDrink() {
    // Tap animation
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.92, duration: 100, useNativeDriver: true }),
      Animated.spring(scaleAnim,  { toValue: 1,    friction: 3,  useNativeDriver: true }),
    ]).start();

    const now = new Date();
    await setLastDrinkTime(now);
    setLastDrink(now);
    setSecsLeft(INTERVAL_MS / 1000);
    setLastLabel('Just now — great job!');
    pulseAnim.setValue(1);
  }

  const isOverdue = secsLeft === 0;
  const btnColor  = isOverdue ? Colors.accent : Colors.surface;
  const textColor = isOverdue ? Colors.background : Colors.accent;

  return (
    <SafeAreaView style={s.root} edges={['top', 'bottom']}>

      {/* Settings gear */}
      <TouchableOpacity
        style={s.gear}
        onPress={() => navigation.navigate('Settings')}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
      >
        <Text style={s.gearText}>⚙️</Text>
      </TouchableOpacity>

      {/* Main content */}
      <View style={s.center}>

        {/* Big circular button */}
        <Animated.View style={{
          transform: [
            { scale: Animated.multiply(scaleAnim, pulseAnim) }
          ]
        }}>
          <TouchableOpacity
            style={[s.circle, { backgroundColor: btnColor }]}
            onPress={handleDrink}
            activeOpacity={0.85}
          >
            <Text style={[s.countdown, { color: textColor }]}>
              {formatCountdown(secsLeft)}
            </Text>
            <Text style={[s.drinkLabel, { color: textColor }]}>
              {isOverdue ? 'Drink now! 💧' : 'tap when you drink'}
            </Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Last drink label */}
        <Text style={s.lastDrink}>{lastLabel}</Text>

      </View>

      {/* Wake–sleep window at bottom */}
      {wake && sleep && (
        <Text style={s.window}>
          {formatTime(wake)} — {formatTime(sleep)}
        </Text>
      )}

    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  gear: {
    position: 'absolute',
    top: 16,
    right: 20,
    padding: 8,
    zIndex: 10,
  },
  gearText: {
    fontSize: 22,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xl,
  },
  circle: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.accent,
    gap: Spacing.sm,
  },
  countdown: {
    fontSize: FontSize.xxxl,
    fontFamily: FontFamily.bold,
    letterSpacing: 2,
  },
  drinkLabel: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.medium,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  lastDrink: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.regular,
    color: Colors.textMuted,
    letterSpacing: 0.5,
  },
  window: {
    textAlign: 'center',
    paddingBottom: Spacing.lg,
    fontSize: FontSize.sm,
    fontFamily: FontFamily.regular,
    color: Colors.textMuted,
    letterSpacing: 0.5,
  },
});
