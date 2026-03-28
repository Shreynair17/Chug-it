export type WindowState = 'active' | 'before_window' | 'after_window';

export interface CountdownResult {
  state:       WindowState;
  minutesLeft: number;
  nextWakeAt:  Date | null;
  label:       string;
}

export function getCountdown(wake: Date, sleep: Date): CountdownResult {
  const now    = new Date();
  const wakeM  = wake.getHours()  * 60 + wake.getMinutes();
  const sleepM = sleep.getHours() * 60 + sleep.getMinutes();
  const nowM   = now.getHours()   * 60 + now.getMinutes();

  if (nowM < wakeM) {
    const resumeToday = new Date();
    resumeToday.setHours(wake.getHours(), wake.getMinutes(), 0, 0);
    return { state: 'before_window', minutesLeft: 0, nextWakeAt: resumeToday, label: formatTime(wake) };
  }

  if (nowM >= sleepM) {
    const resumeTomorrow = new Date();
    resumeTomorrow.setDate(resumeTomorrow.getDate() + 1);
    resumeTomorrow.setHours(wake.getHours(), wake.getMinutes(), 0, 0);
    return { state: 'after_window', minutesLeft: 0, nextWakeAt: resumeTomorrow, label: formatTime(wake) };
  }

  const nextHour = new Date(now);
  nextHour.setMinutes(0, 0, 0);
  nextHour.setHours(nextHour.getHours() + 1);

  const nextHourM = nextHour.getHours() * 60;
  if (nextHourM >= sleepM) {
    return { state: 'active', minutesLeft: 0, nextWakeAt: null, label: 'Done for today' };
  }

  const diff = Math.round((nextHour.getTime() - now.getTime()) / 60000);
  return { state: 'active', minutesLeft: diff, nextWakeAt: null, label: diff === 1 ? '1 min' : `${diff} min` };
}

export function formatTime(d: Date): string {
  const h      = d.getHours();
  const m      = d.getMinutes().toString().padStart(2, '0');
  const period = h >= 12 ? 'PM' : 'AM';
  const hour   = h % 12 || 12;
  return m === '00' ? `${hour} ${period}` : `${hour}:${m} ${period}`;
}
