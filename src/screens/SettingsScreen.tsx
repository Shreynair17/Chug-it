import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Animated, Platform, ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { getWakeTime, getSleepTime, setSchedule } from '../utils/storage';
import { scheduleHourlyNotifications } from '../utils/notifications';
import type { NavProp } from '../types/navigation';
import { Colors, Spacing, FontSize, FontFamily, BorderRadius } from '../constants/theme';

function isValidWindow(wake: Date, sleep: Date): boolean {
  const wM = wake.getHours()  * 60 + wake.getMinutes();
  const sM = sleep.getHours() * 60 + sleep.getMinutes();
  return sM - wM >= 60;
}

type SaveState = 'idle' | 'saving' | 'saved' | 'error';
type Props = { navigation: NavProp<'Settings'> };

export default function SettingsScreen({ navigation }: Props) {
  const [wake,  setWake]  = useState<Date>(new Date());
  const [sleep, setSleep] = useState<Date>(new Date());
  const [error, setError] = useState('');
  const [state, setState] = useState<SaveState>('idle');
  const checkScale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    (async () => {
      const [w, s] = await Promise.all([getWakeTime(), getSleepTime()]);
      if (w) setWake(w);
      if (s) setSleep(s);
    })();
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

  async function handleSave() {
    if (!isValidWindow(wake, sleep) || state === 'saving') return;
    setState('saving');
    try {
      await setSchedule(wake, sleep);
      await scheduleHourlyNotifications(wake, sleep);
      setState('saved');
      Animated.spring(checkScale, {
        toValue: 1, friction: 4, tension: 120, useNativeDriver: true
      }).start();
      setTimeout(() => navigation.goBack(), 900);
    } catch {
      setState('error');
      setError('Could not save. Please try again.');
    }
  }

  const canSave = isValidWindow(wake, sleep) && state === 'idle';
  const btnLabel = state === 'saved' ? '✓  Saved!' : 'Save';
  const btnBg    = state === 'saved' ? Colors.success : Colors.accent;

  return (
    <SafeAreaView style={s.root} edges={['top', 'bottom']}>

      <TouchableOpacity style={s.back} onPress={() => navigation.goBack()}>
        <Text style={s.backText}>←</Text>
      </TouchableOpacity>

      <View style={s.inner}>
        <Text style={s.title}>Schedule</Text>
        <Text style={s.subtitle}>
          Reminders run every hour between your wake and sleep times.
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
          style={[s.btn, { backgroundColor: btnBg }, !canSave && s.btnDisabled]}
          onPress={handleSave}
          disabled={!canSave}
          activeOpacity={0.85}
        >
          {state === 'saving'
            ? <ActivityIndicator color={Colors.background} />
            : <Animated.Text style={[s.btnText, state === 'saved' && { transform: [{ scale: checkScale }] }]}>
                {btnLabel}
              </Animated.Text>
          }
        </TouchableOpacity>
      </View>

    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root:        { flex: 1, backgroundColor: Colors.background },
  back:        { position: 'absolute', top: 16, left: 16, padding: 12, zIndex: 10 },
  backText:    { color: Colors.textSecondary, fontSize: FontSize.xl, fontFamily: FontFamily.regular },
  inner:       { flex: 1, paddingHorizontal: Spacing.xl, justifyContent: 'center', gap: Spacing.lg },
  title:       { fontSize: FontSize.xxl, fontFamily: FontFamily.bold, color: Colors.textPrimary },
  subtitle:    { fontSize: FontSize.sm, fontFamily: FontFamily.regular, color: Colors.textSecondary, lineHeight: 22 },
  pickerGroup: { gap: Spacing.sm },
  pickerLabel: { fontSize: FontSize.sm, fontFamily: FontFamily.medium, color: Colors.textMuted,
                 textTransform: 'uppercase', letterSpacing: 1.5 },
  picker:      { width: '100%' },
  error:       { fontSize: FontSize.sm, color: Colors.error, fontFamily: FontFamily.regular, textAlign: 'center' },
  btn:         { borderRadius: BorderRadius.md, paddingVertical: Spacing.md + 2,
                 alignItems: 'center', marginTop: Spacing.sm },
  btnDisabled: { opacity: 0.4 },
  btnText:     { color: Colors.background, fontSize: FontSize.base, fontFamily: FontFamily.bold },
});
