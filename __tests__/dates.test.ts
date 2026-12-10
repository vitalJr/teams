import {
  formatDate,
  formatDayLabel,
  formatTime,
  isSameDay,
} from '../src/lib/dates';

// Datas no fuso local, para o teste não depender do fuso da máquina.
const at = (year: number, month: number, day: number, hour = 12, minute = 0) =>
  new Date(year, month - 1, day, hour, minute).getTime();

const NOW = at(2026, 12, 10, 15, 30);

describe('formatTime', () => {
  it('should format hours and minutes with two digits', () => {
    expect(formatTime(at(2026, 12, 10, 9, 5))).toBe('09:05');
    expect(formatTime(at(2026, 12, 10, 23, 59))).toBe('23:59');
  });
});

describe('formatDate', () => {
  it('should format as dd/MM/yyyy', () => {
    expect(formatDate(at(2026, 11, 5))).toBe('05/11/2026');
  });
});

describe('isSameDay', () => {
  it('should compare the local calendar day', () => {
    expect(isSameDay(at(2026, 12, 10, 0, 0), at(2026, 12, 10, 23, 59))).toBe(
      true,
    );
    expect(isSameDay(at(2026, 12, 9, 23, 59), at(2026, 12, 10, 0, 0))).toBe(
      false,
    );
  });
});

describe('formatDayLabel', () => {
  it('should say "Hoje" for today', () => {
    expect(formatDayLabel(at(2026, 12, 10, 8, 0), NOW)).toBe('Hoje');
  });

  it('should say "Ontem" for yesterday', () => {
    expect(formatDayLabel(at(2026, 12, 9, 23, 0), NOW)).toBe('Ontem');
  });

  it('should handle yesterday across a month boundary', () => {
    expect(formatDayLabel(at(2026, 11, 30), at(2026, 12, 1))).toBe('Ontem');
  });

  it('should show the full date for older days', () => {
    expect(formatDayLabel(at(2026, 12, 8), NOW)).toBe('08/12/2026');
  });
});
