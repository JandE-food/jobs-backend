import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CopyIcon,
  EraserIcon,
  MoonIcon,
  SunIcon,
  SunriseIcon } from
'lucide-react';
import { shifts, type ShiftId, useAvailability } from './useAvailability';
import { cn } from '../primitives';

const shiftIcon: Record<ShiftId, typeof SunIcon> = {
  morning: SunriseIcon,
  late: SunIcon,
  night: MoonIcon
};

export function AvailabilityMatrix({ token }: { token: string }) {
  const a = useAvailability(token);
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    if (!justSaved) return;
    const id = window.setTimeout(() => setJustSaved(false), 2000);
    return () => window.clearTimeout(id);
  }, [justSaved]);

  if (!a.ready) return <section className="rounded-2xl border border-line bg-white p-4 shadow-card">
    <h2 className="text-[15px] font-extrabold text-ink">Shift availability</h2>
    <p role="status" className="text-[12px] text-ink-mute">{a.error || "Loading availability..."}</p>
    {a.error && <button type="button" onClick={a.retry} className="text-sm font-bold text-brand-600">Retry</button>}
  </section>;

  return (
    <section aria-labelledby="availability-title" className="rounded-2xl border border-line bg-white p-4 shadow-card">
      <fieldset disabled={a.saving} className="min-w-0">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="availability-title" className="text-[15px] font-extrabold text-ink">
            Shift availability
          </h2>
          <p className="mt-0.5 text-[12px] text-ink-mute">Tap a shift to mark when employers can book you.</p>
        </div>
        <p className="shrink-0 text-right">
          <span className="block text-lg font-extrabold leading-none text-ink tabular-nums">{a.weekHours}h</span>
          <span className="text-[11px] text-ink-mute">{a.weekShiftCount} shifts</span>
        </p>
      </div>

      <div className="mt-3 flex items-center justify-between rounded-xl bg-canvas p-1">
        <button
          type="button"
          onClick={a.prevWeek}
          aria-label="Previous week"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-soft transition-colors duration-150 hover:bg-white">

          <ChevronLeftIcon className="h-4 w-4" />
        </button>
        <div className="text-center">
          <p className="text-[13px] font-extrabold text-ink">{a.weekLabel}</p>
          {!a.isCurrentWeek ?
          <button type="button" onClick={a.goToday} className="text-[11px] font-bold text-brand-600">
              Back to this week
            </button> :

          <p className="text-[11px] text-ink-mute">This week</p>
          }
        </div>
        <button
          type="button"
          onClick={a.nextWeek}
          aria-label="Next week"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-soft transition-colors duration-150 hover:bg-white">

          <ChevronRightIcon className="h-4 w-4" />
        </button>
      </div>

      <table className="mt-3 w-full border-separate" style={{ borderSpacing: '0 6px' }}>
        <caption className="sr-only">Weekly availability across morning, late and night shifts</caption>
        <thead>
          <tr>
            <th scope="col" className="w-[64px]">
              <span className="sr-only">Day</span>
            </th>
            {shifts.map((s) => {
              const Icon = shiftIcon[s.id];
              return (
                <th key={s.id} scope="col" className="px-1 pb-1 text-center align-bottom">
                  <Icon className="mx-auto h-4 w-4 text-ink-mute" aria-hidden="true" />
                  <span className="mt-1 block text-[12px] font-extrabold text-ink">{s.label}</span>
                  <span className="block whitespace-nowrap text-[10px] font-semibold text-ink-faint">
                    {s.start}–{s.end}
                  </span>
                </th>);

            })}
          </tr>
        </thead>
        <tbody>
          {a.days.map((day) => {
            const past = a.isPast(day);
            const today = a.isToday(day);
            const active = a.getShifts(day);
            return (
              <tr key={day.toISOString()}>
                <th scope="row" className="pr-1 text-left">
                  <button
                    type="button"
                    onClick={() => a.toggleDay(day)}
                    disabled={past}
                    aria-label={`Toggle all shifts on ${day.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}`}
                    className={cn(
                      'flex h-11 w-full flex-col items-start justify-center rounded-lg px-1.5 transition-colors duration-150',
                      past ? 'cursor-not-allowed opacity-40' : 'hover:bg-canvas'
                    )}>

                    <span className={cn('text-[12px] font-extrabold', today ? 'text-brand-600' : 'text-ink')}>
                      {day.toLocaleDateString('en-GB', { weekday: 'short' })}
                    </span>
                    <span className={cn('text-[11px] tabular-nums', today ? 'font-bold text-brand-600' : 'text-ink-mute')}>
                      {day.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                    </span>
                  </button>
                </th>
                {shifts.map((s) => {
                  const on = active.includes(s.id);
                  return (
                    <td key={s.id} className="px-1">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={on}
                        disabled={past}
                        onClick={() => a.toggle(day, s.id)}
                        aria-label={`${s.label} shift ${s.start} to ${s.end}, ${day.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}`}
                        className={cn(
                          'flex h-11 w-full items-center justify-center rounded-lg border text-[11px] font-extrabold transition-colors duration-150 active:scale-[0.97]',
                          on ?
                          'border-brand-600 bg-brand-600 text-white' :
                          'border-line bg-canvas text-ink-faint hover:border-brand-200',
                          past && 'cursor-not-allowed opacity-40 active:scale-100'
                        )}>

                        {on ? <CheckIcon className="h-4 w-4" strokeWidth={3} /> : <span aria-hidden="true">—</span>}
                      </button>
                    </td>);

                })}
              </tr>);

          })}
        </tbody>
      </table>

      <p className="mt-1 text-[11px] text-ink-faint">Night shifts end at 6 AM the following morning.</p>

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={a.copyToNextWeek}
          className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full border border-line text-[12px] font-bold text-ink transition-colors duration-150 hover:bg-canvas">

          <CopyIcon className="h-3.5 w-3.5" />
          Copy to next week
        </button>
        <button
          type="button"
          onClick={a.clearWeek}
          className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full border border-line text-[12px] font-bold text-ink transition-colors duration-150 hover:bg-canvas">

          <EraserIcon className="h-3.5 w-3.5" />
          Clear week
        </button>
      </div>

      <AnimatePresence initial={false}>
        {a.dirty ?
        <motion.div
          key="save"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 6 }}
          transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          className="mt-3 flex items-center gap-2 rounded-xl bg-ink p-2 pl-3">

            <p className="flex-1 text-[12px] font-bold text-white">Unsaved changes</p>
            <button
            type="button"
            onClick={a.discard}
            className="h-8 rounded-full px-3 text-[12px] font-bold text-white/80 transition-colors duration-150 hover:text-white">

              Discard
            </button>
            <button
            type="button"
            onClick={async () => {
              setJustSaved(await a.save());
            }}
            className="h-8 rounded-full bg-white px-4 text-[12px] font-extrabold text-ink transition-colors duration-150 hover:bg-brand-50">

              {a.saving ? 'Saving...' : 'Save'}
            </button>
          </motion.div> :
        justSaved ?
        <motion.p
          key="saved"
          role="status"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="mt-3 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 py-2.5 text-[12px] font-bold text-success">

            <CheckIcon className="h-3.5 w-3.5" strokeWidth={3} />
            Availability saved — employers will see it on your profile
          </motion.p> :
        null}
      </AnimatePresence>
      </fieldset>
      {a.error && <p role="alert" className="mt-2 text-xs text-rose-700">{a.error}</p>}
    </section>);

}
