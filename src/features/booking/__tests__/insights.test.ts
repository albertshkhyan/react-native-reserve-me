import { describe, expect, it } from '@jest/globals';
import { capacityByHalfHour, openMinutes, peakOf, tableOccupancy } from '../insights';

const shifts = [
  { open: '12:00', close: '15:00' },
  { open: '18:00', close: '22:00' },
];
const r = (start: string, tableIds: string[], partySize = 2, status: any = 'confirmed', durationMin = 90) => ({
  start,
  tableIds,
  partySize,
  status,
  durationMin,
});

describe('booking insights', () => {
  it('measures each table’s booked share of opening hours, clipped to the hours', () => {
    expect(openMinutes(shifts)).toBe(420);
    const occ = tableOccupancy([r('19:00', ['t1']), r('21:00', ['t1']), r('12:00', ['t2', 't3'])], shifts);
    // 19:00–20:30 = 90, 21:00–22:30 clipped at 22:00 = 60.
    expect(occ.get('t1')).toEqual({ bookedMin: 150, share: 150 / 420, bookings: 2 });
    expect(occ.get('t2')?.bookedMin).toBe(90);
    expect(occ.get('t3')?.bookedMin).toBe(90);
    expect(occ.has('t4')).toBe(false);
  });

  it('ignores cancelled and no-show bookings', () => {
    const occ = tableOccupancy([r('19:00', ['t1'], 2, 'cancelled'), r('12:00', ['t1'], 2, 'noShow')], shifts);
    expect(occ.size).toBe(0);
    expect(capacityByHalfHour([r('19:00', ['t1'], 4, 'cancelled')], shifts).every(s => s.guests === 0)).toBe(true);
  });

  it('counts guests per half hour and finds the peak; an empty day has no peak', () => {
    const steps = capacityByHalfHour([r('19:00', ['t1'], 2), r('19:30', ['t2'], 4)], shifts);
    expect(steps).toHaveLength(14);
    const at = (t: string) => steps.find(s => s.time === t)?.guests;
    expect(at('18:30')).toBe(0);
    expect(at('19:00')).toBe(2);
    expect(at('19:30')).toBe(6);
    expect(at('20:30')).toBe(4);
    expect(at('21:00')).toBe(0);
    expect(peakOf(steps)).toEqual({ time: '19:30', guests: 6 });
    expect(peakOf(capacityByHalfHour([], shifts))).toBeNull();
  });
});
