import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Field, Panel } from '../../../components/ui';
import { formatClock } from '../_shared/a-tempo';
import { useTabTitle } from '../_shared/a-useTabTitle';
import { Alarm } from './alarm';
import {
  addTime,
  create,
  durationFromParts,
  isRunning,
  PRESETS_MIN,
  partsFromDuration,
  pause,
  progress,
  remaining,
  start,
  type TimerState,
} from './lib';

const notificationsSupported = () =>
  typeof window !== 'undefined' && 'Notification' in window;

export default function Timer() {
  const id = useId();
  const [h, setH] = useState('0');
  const [m, setM] = useState('5');
  const [s, setS] = useState('0');
  const [label, setLabel] = useState('');
  const [volume, setVolume] = useState(60);
  const [notify, setNotify] = useState(false);
  const [notifyMsg, setNotifyMsg] = useState('');
  const [timer, setTimer] = useState<TimerState | null>(null);
  const [now, setNow] = useState(() => performance.now());
  const [finished, setFinished] = useState(false);
  const [blink, setBlink] = useState(false);
  const alarm = useRef<Alarm | null>(null);

  const getAlarm = () => {
    if (!alarm.current) alarm.current = new Alarm();
    return alarm.current;
  };

  useEffect(() => () => alarm.current?.dispose(), []);

  const typed = durationFromParts(h, m, s);
  const running = timer !== null && isRunning(timer);
  const left = timer ? remaining(timer, now) : typed;

  const finish = useCallback(() => {
    setFinished(true);
    alarm.current?.start(volume / 100);
    if (
      notify &&
      notificationsSupported() &&
      Notification.permission === 'granted'
    ) {
      try {
        new Notification('Tempo esgotado!', {
          body: label ? `Timer: ${label}` : 'Seu timer terminou.',
          tag: 'ferramentas-timer',
        });
      } catch {
        // Alguns navegadores móveis só aceitam notificações via service worker.
      }
    }
  }, [label, notify, volume]);

  useEffect(() => {
    if (!running || !timer) return;
    const tick = () => {
      const t = performance.now();
      setNow(t);
      if (remaining(timer, t) <= 0) {
        setTimer({ ...timer, endsAt: null, remaining: 0 });
        finish();
      }
    };
    tick();
    const interval = setInterval(tick, 200);
    return () => clearInterval(interval);
  }, [running, timer, finish]);

  useEffect(() => {
    if (!finished) return;
    setBlink(true);
    const interval = setInterval(() => setBlink((b) => !b), 1000);
    return () => clearInterval(interval);
  }, [finished]);

  const clock = formatClock(left, false);
  const name = label.trim() || 'Timer';
  useTabTitle(
    finished
      ? blink
        ? 'Tempo esgotado!'
        : `00:00 · ${name}`
      : timer
        ? `${clock} · ${name}`
        : null,
  );

  const begin = (duration: number) => {
    if (!Number.isFinite(duration) || duration <= 0) return;
    getAlarm().unlock();
    const t = performance.now();
    setNow(t);
    setFinished(false);
    setTimer(start(create(duration), t));
  };

  const onStartPause = () => {
    const t = performance.now();
    setNow(t);
    if (!timer) return begin(typed);
    if (timer.remaining <= 0 && !running) return begin(timer.duration);
    getAlarm().unlock();
    setTimer(running ? pause(timer, t) : start(timer, t));
  };

  const stopAlarm = () => {
    alarm.current?.stop();
    setFinished(false);
  };

  const onReset = () => {
    stopAlarm();
    setTimer(null);
  };

  const onAdd = (minutes: number) => {
    const t = performance.now();
    setNow(t);
    if (!timer) return;
    stopAlarm();
    setTimer(addTime(timer, minutes * 60_000, t));
  };

  const pickPreset = (minutes: number) => {
    const parts = partsFromDuration(minutes * 60_000);
    setH(String(parts.h));
    setM(String(parts.m));
    setS(String(parts.s));
    stopAlarm();
    begin(minutes * 60_000);
  };

  const toggleNotify = async (checked: boolean) => {
    setNotifyMsg('');
    if (!checked) return setNotify(false);
    if (!notificationsSupported()) {
      setNotifyMsg('Este navegador não oferece notificações.');
      return;
    }
    let permission = Notification.permission;
    if (permission === 'default')
      permission = await Notification.requestPermission();
    if (permission === 'granted') {
      setNotify(true);
      setNotifyMsg('Notificação ativada.');
    } else {
      setNotify(false);
      setNotifyMsg(
        'Permissão negada. Libere as notificações do site nas configurações do navegador.',
      );
    }
  };

  const pct = timer ? Math.min(1, Math.max(0, progress(timer, now))) : 0;
  const editing = timer === null;

  return (
    <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
      <Panel>
        <div className="flex flex-col items-center gap-5 py-4">
          <p
            role="timer"
            aria-label="Tempo restante"
            className={`font-mono text-6xl font-bold tabular-nums sm:text-8xl ${
              finished ? 'text-danger' : 'text-text'
            }`}
          >
            {Number.isFinite(left) ? clock : '—'}
          </p>
          <div
            className="h-2 w-full max-w-md overflow-hidden rounded-full bg-bg"
            role="progressbar"
            aria-label="Progresso do timer"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(pct * 100)}
          >
            <div
              className="h-full bg-gradient-to-r from-cyan to-purple"
              style={{ width: `${pct * 100}%` }}
            />
          </div>
          <p aria-live="assertive" className="min-h-6 text-center font-bold">
            {finished && (
              <span className="text-danger">
                Tempo esgotado!{label.trim() ? ` (${label.trim()})` : ''}
              </span>
            )}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {finished ? (
              <button
                type="button"
                className="btn btn-primary min-w-40"
                onClick={stopAlarm}
              >
                Parar alarme
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary min-w-32"
                onClick={onStartPause}
                disabled={editing && !(typed > 0)}
              >
                {running
                  ? 'Pausar'
                  : timer && timer.remaining > 0
                    ? 'Continuar'
                    : 'Iniciar'}
              </button>
            )}
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => onAdd(1)}
              disabled={!timer}
            >
              +1 min
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onReset}
              disabled={!timer}
            >
              Zerar
            </button>
          </div>
        </div>
      </Panel>

      <div className="flex flex-col gap-4">
        <Panel title="Duração">
          <div className="grid grid-cols-3 gap-3">
            {(
              [
                ['h', 'Horas', h, setH],
                ['m', 'Minutos', m, setM],
                ['s', 'Segundos', s, setS],
              ] as const
            ).map(([key, text, value, set]) => (
              <Field key={key} label={text} htmlFor={`${id}-${key}`}>
                <input
                  id={`${id}-${key}`}
                  className="input text-center font-mono"
                  inputMode="numeric"
                  value={value}
                  disabled={!editing}
                  onChange={(e) => set(e.target.value)}
                />
              </Field>
            ))}
          </div>
          {!Number.isFinite(typed) && (
            <p className="mt-2 text-sm text-danger">
              Use apenas números nos campos.
            </p>
          )}
          {!editing && (
            <p className="mt-2 text-xs text-muted">
              Zere o timer para editar a duração.
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {PRESETS_MIN.map((min) => (
              <button
                key={min}
                type="button"
                className="btn btn-ghost !min-h-9 !px-3 text-sm"
                onClick={() => pickPreset(min)}
              >
                {min} min
              </button>
            ))}
          </div>
          <Field
            label="Nome (opcional)"
            htmlFor={`${id}-label`}
            className="mt-4"
            hint="Aparece no título da aba e na notificação."
          >
            <input
              id={`${id}-label`}
              className="input"
              value={label}
              maxLength={40}
              placeholder="Ex.: Macarrão"
              onChange={(e) => setLabel(e.target.value)}
            />
          </Field>
        </Panel>

        <Panel title="Alarme">
          <Field label={`Volume: ${volume}%`} htmlFor={`${id}-vol`}>
            <div className="flex items-center gap-3">
              <input
                id={`${id}-vol`}
                type="range"
                min={0}
                max={100}
                step={5}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="flex-1"
              />
              <button
                type="button"
                className="btn btn-ghost !min-h-9 !px-3 text-sm"
                onClick={() => getAlarm().test(volume / 100)}
              >
                Testar som
              </button>
            </div>
          </Field>
          <label className="mt-4 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={notify}
              onChange={(e) => void toggleNotify(e.target.checked)}
            />
            Avisar também com notificação do sistema
          </label>
          <p className="mt-1 text-xs text-muted" aria-live="polite">
            {notifyMsg ||
              'O alarme toca por até 1 minuto. Mantenha esta aba aberta: o título dela pisca quando o tempo acaba.'}
          </p>
        </Panel>
      </div>
    </div>
  );
}
