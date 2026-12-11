import {
  filterBySearch,
  normalizeForSearch,
  searchTerm,
} from '../src/lib/search';

type Person = { id: string; name: string; email: string };

const fieldsOf = (person: Person) => [person.name, person.email];

const jose: Person = { id: '1', name: 'José Silva', email: 'jose@empresa.com' };
const ana: Person = { id: '2', name: 'Ana', email: 'ana@gmail.com' };
const bruno: Person = { id: '3', name: 'Bruno', email: 'bruno@empresa.com' };
const people = [ana, bruno, jose];

describe('normalizeForSearch', () => {
  it('should treat "JOSÉ" and "jose" as the same text', () => {
    expect(normalizeForSearch('JOSÉ')).toBe(normalizeForSearch('jose'));
  });

  it('should remove accents and cedilla', () => {
    expect(normalizeForSearch('Reunião Conceição')).toBe('reuniao conceicao');
  });
});

describe('searchTerm', () => {
  it('should be empty when the input is only whitespace', () => {
    expect(searchTerm('   ')).toBe('');
  });

  it('should drop the spaces around the term', () => {
    expect(searchTerm('  ana ')).toBe('ana');
  });
});

describe('filterBySearch', () => {
  it('should find "José Silva" when searching for "JOSE"', () => {
    expect(filterBySearch(people, 'JOSE', fieldsOf)).toEqual([jose]);
  });

  it('should find an accented name when the term has no accent', () => {
    expect(filterBySearch(people, 'jose', fieldsOf)).toEqual([jose]);
  });

  it('should match a term in the middle of the text', () => {
    expect(filterBySearch(people, 'silv', fieldsOf)).toEqual([jose]);
  });

  it('should match by email', () => {
    expect(filterBySearch(people, '@empresa.com', fieldsOf)).toEqual([
      bruno,
      jose,
    ]);
  });

  it('should keep the original order of the list', () => {
    expect(filterBySearch(people, 'a', fieldsOf)).toEqual([ana, bruno, jose]);
  });

  it('should return the full list when the term is empty', () => {
    expect(filterBySearch(people, '', fieldsOf)).toBe(people);
  });

  it('should return the full list when the term is only whitespace', () => {
    expect(filterBySearch(people, '   ', fieldsOf)).toBe(people);
  });

  it('should ignore spaces around the term', () => {
    expect(filterBySearch(people, '  ana  ', fieldsOf)).toEqual([ana]);
  });

  it('should return an empty list when nothing matches', () => {
    expect(filterBySearch(people, 'zé ninguém', fieldsOf)).toEqual([]);
  });

  it('should filter 1,000 contacts within 300 ms per keystroke', () => {
    const many = Array.from({ length: 1000 }, (_, index) => ({
      id: String(index),
      name: `Contato Número ${index} Conceição`,
      email: `contato${index}@empresa.com.br`,
    }));
    const keystrokes = [
      'c',
      'co',
      'con',
      'conc',
      'conce',
      'concei',
      'número 99',
    ];

    for (const term of keystrokes) {
      const start = performance.now();
      filterBySearch(many, term, fieldsOf);
      expect(performance.now() - start).toBeLessThanOrEqual(300);
    }
  });
});

describe('filterBySearch with another way to match', () => {
  it('should include an item matched only by the extra check, with the normalized term', () => {
    const alsoMatches = jest.fn(
      (person: Person, needle: string) =>
        person.id === '3' && needle === 'reuniao',
    );

    expect(filterBySearch(people, ' Reunião ', fieldsOf, alsoMatches)).toEqual([
      bruno,
    ]);
  });

  it('should list an item once when its fields and the extra check both match', () => {
    expect(filterBySearch(people, 'ana', fieldsOf, () => true)).toEqual(people);
  });
});
