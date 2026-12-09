import { describe, expect, test } from 'vite-plus/test';
import { nightsBetween, nightsLabel } from '@/lib/dates';

describe('nightsBetween', () => {
    test('counts the nights between two days', () => {
        expect(nightsBetween('2027-01-14', '2027-01-17')).toBe(3);
    });

    test('is not changed by the switch to summer time', () => {
        expect(nightsBetween('2027-03-27', '2027-03-29')).toBe(2);
    });

    test('refuses a day that is not YYYY-MM-DD', () => {
        expect(() => nightsBetween('14/01/2027', '2027-01-17')).toThrow(
            'Not a YYYY-MM-DD date: 14/01/2027',
        );
    });
});

describe('nightsLabel', () => {
    test('says night for one and nights for more', () => {
        expect(nightsLabel(1)).toBe('1 night');
        expect(nightsLabel(3)).toBe('3 nights');
    });
});
