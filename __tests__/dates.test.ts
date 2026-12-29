import {
  calendarDaysAgo,
  formatDate,
  formatDayLabel,
  formatListDate,
  formatSocialDate,
  formatSpokenDate,
  formatSpokenListDate,
  formatTimeAgo,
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

// NOW é quinta-feira, 10/12/2026, 15:30.
describe('formatListDate', () => {
  it('should show the time for a message from today', () => {
    expect(formatListDate(at(2026, 12, 10, 14, 5), NOW)).toBe('14:05');
  });

  it('should show "Ontem" for a message from yesterday', () => {
    expect(formatListDate(at(2026, 12, 9, 20, 0), NOW)).toBe('Ontem');
  });

  it('should show the lowercase weekday for a message from 2 days ago', () => {
    expect(formatListDate(at(2026, 12, 8), NOW)).toBe('terça');
  });

  it('should show the weekday for a message from 6 days ago', () => {
    expect(formatListDate(at(2026, 12, 4), NOW)).toBe('sexta');
  });

  it('should show the full date for a message from 7 days ago', () => {
    expect(formatListDate(at(2026, 12, 3), NOW)).toBe('03/12/2026');
  });

  it('should use calendar days, not 24-hour periods', () => {
    const justAfterMidnight = at(2026, 12, 11, 0, 1);

    expect(formatListDate(at(2026, 12, 10, 23, 59), justAfterMidnight)).toBe(
      'Ontem',
    );
  });

  it('should treat a future timestamp as today', () => {
    expect(formatListDate(at(2026, 12, 12, 9, 0), NOW)).toBe('09:00');
  });

  it('should write weekdays without "-feira", including the weekend', () => {
    expect(formatListDate(at(2026, 12, 6), NOW)).toBe('domingo');
    expect(formatListDate(at(2026, 12, 5), NOW)).toBe('sábado');
  });
});

describe('formatSpokenListDate', () => {
  it('should say "às" and the time for today', () => {
    expect(formatSpokenListDate(at(2026, 12, 10, 14, 5), NOW)).toBe('às 14:05');
  });

  it('should say "ontem" for yesterday', () => {
    expect(formatSpokenListDate(at(2026, 12, 9), NOW)).toBe('ontem');
  });

  it('should say "na" and the weekday for 2 to 6 days ago', () => {
    expect(formatSpokenListDate(at(2026, 12, 8), NOW)).toBe('na terça');
  });

  it('should say "no" for Sunday and Saturday', () => {
    expect(formatSpokenListDate(at(2026, 12, 6), NOW)).toBe('no domingo');
    expect(formatSpokenListDate(at(2026, 12, 5), NOW)).toBe('no sábado');
  });

  it('should say "em" and the full date for older messages', () => {
    expect(formatSpokenListDate(at(2026, 11, 5), NOW)).toBe('em 05/11/2026');
  });
});

describe('calendarDaysAgo', () => {
  it('should count calendar days across a month boundary', () => {
    expect(calendarDaysAgo(at(2026, 11, 30), at(2026, 12, 1))).toBe(1);
  });

  it('should return 0 for a future timestamp', () => {
    expect(calendarDaysAgo(at(2026, 12, 20), NOW)).toBe(0);
  });
});

describe('formatTimeAgo', () => {
  const MINUTE = 60_000;
  const HOUR = 60 * MINUTE;
  const DAY = 24 * HOUR;

  it('should say "agora" for less than a minute', () => {
    expect(formatTimeAgo(NOW - 59_000, NOW)).toBe('agora');
  });

  it('should treat a future timestamp as "agora"', () => {
    expect(formatTimeAgo(NOW + HOUR, NOW)).toBe('agora');
  });

  it('should count minutes, in the singular and the plural', () => {
    expect(formatTimeAgo(NOW - MINUTE, NOW)).toBe('há 1 minuto');
    expect(formatTimeAgo(NOW - 59 * MINUTE, NOW)).toBe('há 59 minutos');
  });

  it('should count hours, in the singular and the plural', () => {
    expect(formatTimeAgo(NOW - HOUR, NOW)).toBe('há 1 hora');
    expect(formatTimeAgo(NOW - 23 * HOUR, NOW)).toBe('há 23 horas');
  });

  it('should count days, in the singular and the plural', () => {
    expect(formatTimeAgo(NOW - DAY, NOW)).toBe('há 1 dia');
    expect(formatTimeAgo(NOW - 5 * DAY, NOW)).toBe('há 5 dias');
  });

  it('should keep counting days for a request older than 30 days', () => {
    expect(formatTimeAgo(NOW - 31 * DAY, NOW)).toBe('há 31 dias');
  });
});

describe('formatSpokenDate', () => {
  it('should spell the month for the screen reader', () => {
    expect(formatSpokenDate(at(2026, 11, 5))).toBe('5 de novembro de 2026');
  });

  it('should not pad the day', () => {
    expect(formatSpokenDate(at(2027, 1, 1))).toBe('1 de janeiro de 2027');
  });
});

describe('formatSocialDate (social items, STEP-SOC-02)', () => {
  it('should show "Hoje" with the time for today', () => {
    expect(formatSocialDate(at(2026, 12, 10, 10, 12), NOW)).toBe('Hoje, 10:12');
  });

  it('should show "Ontem" with the time for yesterday', () => {
    expect(formatSocialDate(at(2026, 12, 9, 21, 40), NOW)).toBe('Ontem, 21:40');
  });

  it('should show day and short month for older dates in the same year', () => {
    expect(formatSocialDate(at(2026, 12, 2), NOW)).toBe('2 de dez.');
    expect(formatSocialDate(at(2026, 3, 15), NOW)).toBe('15 de mar.');
  });

  it('should add the year for dates of another year', () => {
    expect(formatSocialDate(at(2025, 12, 12), NOW)).toBe('12 de dez. de 2025');
  });
});
