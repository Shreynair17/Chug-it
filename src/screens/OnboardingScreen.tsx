import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Animated, Platform, ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { setSchedule, markOnboarded } from '../utils/storage';
import { scheduleHourlyNotifications } from '../utils/notifications';
import type { NavProp } from '../types/navigation';
import { Colors, Spacing, FontSize, FontFamily, BorderRadius } from '../constants/theme';
import { APP_NAME } from '../constants/copy';

const DEFAULT_WAKE  = new Date(new Date().setHours(7,  0, 0, 0));
const DEFAULT_SLEEP = new Date(new Date().setHours(22, 0, 0, 0));

function isValidWindow(wake: Date, sleep: Date): boolean {
  const wakeM  = wake.getHours()  * 60 + wake.getMinutes();
  const sleepM = sleep.getHours() * 60 + sleep.getMinutes();
  return sleepM - wakeM >= 60;
}

type Props = { navigation: NavProp<'Onboarding'> };

export default function OnboardingScreen({ navigation }: Props) {
  const [wake,   setWake]   = useState(DEFAULT_WAKE);
  const [sleep,  setSleep]  = useState(DEFAULT_SLEEP);
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState('');
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1, duration: 500, useNativeDriver: true,
    }).start();
  }, []);

  function handleWakeChange(_: any, date?: Date) {
    if (!date) return;
    setWake(date);
    setError(isValidWindow(date, sleep) ? '' : 'Wake time must be at least 1 hour before sleep time.');
  }
  function handleSleepChange(_: any, date?: Date) {
    if (!date) return;
    setSleep(date);
    setError(isValidWindow(wake, date) ? '' : 'Sleep time must be at least 1 hour after wake time.');
  }

  async function handleConfirm() {
    if (!isValidWindow(wake, sleep) || saving) return;
    setSaving(true);
    try {
      await setSchedule(wake, sleep);
      await scheduleHourlyNotifications(wake, sleep);
      await markOnboarded();
      navigation.replace('Home');
    } catch (e) {
      setError('Something went wrong. Please try again.');
      setSaving(false);
    }
  }

  const canSave = isValidWindow(wake, sleep) && !saving;

  return (
    <SafeAreaView style={s.root} edges={['top', 'bottom']}>
      <Animated.View style={[s.inner, { opacity: fadeAnim }]}>

        <Text style={s.appName}>{APP_NAME}</Text>
        <Text style={s.subtitle}>
          We'll remind you to drink water, every hour.
        </Text>

        <View style={s.pickerGroup}>
          <Text style={s.pickerLabel}>I wake up at</Text>
          <DateTimePicker
            value={wake}
            mode="time"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleWakeChange}
            themeVariant="dark"
            style={s.picker}
          />
        </View>

        <View style={s.pickerGroup}>
          <Text style={s.pickerLabel}>I go to sleep at</Text>
          <DateTimePicker
            value={sleep}
            mode="time"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleSleepChange}
            themeVariant="dark"
            style={s.picker}
          />
        </View>

        {error ? <Text style={s.error}>{error}</Text> : null}

        <TouchableOpacity
          style={[s.btn, !canSave && s.btnDisabled]}
          onPress={handleConfirm}
          disabled={!canSave}
          activeOpacity={0.85}
        >
          {saving
            ? <ActivityIndicator color={Colors.background} />
            : <Text style={s.btnText}>Start My Reminders</Text>
          }
        </TouchableOpacity>

      </Animated.View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root:        { flex: 1, backgroundColor: Colors.background },
  inner:       { flex: 1, paddingHorizontal: Spacing.xl, justifyContent: 'center', gap: Spacing.lg },
  appName:     { fontSize: FontSize.lg, fontFamily: FontFamily.bold, color: Colors.accent,
                 letterSpacing: 3, textTransform: 'uppercase', textAlign: 'center' },
  subtitle:    { fontSize: FontSize.base, fontFamily: FontFamily.regular, color: Colors.textSecondary,
                 textAlign: 'center', lineHeight: 26 },
  pickerGroup: { gap: Spacing.sm },
  pickerLabel: { fontSize: FontSize.sm, fontFamily: FontFamily.medium, color: Colors.textMuted,
                 textTransform: 'uppercase', letterSpacing: 1.5 },
  picker:      { width: '100%' },
  error:       { fontSize: FontSize.sm, fontFamily: FontFamily.regular, color: Colors.error, textAlign: 'center' },
  btn:         { backgroundColor: Colors.accent, borderRadius: BorderRadius.md,
                 paddingVertical: Spacing.md + 2, alignItems: 'center', marginTop: Spacing.sm },
  btnDisabled: { opacity: 0.4 },
  btnText:     { color: Colors.background, fontSize: FontSize.base, fontFamily: FontFamily.bold },
});
