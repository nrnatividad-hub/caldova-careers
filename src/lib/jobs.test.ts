import { describe, it, expect } from 'vitest';
import {
    ALL_FILTER_VALUE,
    filterJobs,
    formatPostedDate,
    getDepartments,
    getLocations,
    sortByNewest,
} from './jobs';
import type { Job } from '../types/job';

/** Create a job fixture with optional overrides for focused helper tests. */
function makeJob(
    slug: string,
    postedDate: string,
    overrides: Partial<Job> = {},
): Job {
    return {
        slug,
        title: `Role ${slug}`,
        department: 'Technology',
        location: 'Remote',
        type: 'Full-time',
        remote: true,
        postedDate,
        summary: 'A role.',
        ...overrides,
    };
}

describe('sortByNewest', () => {
    it('orders jobs by posted date, newest first', () => {
        const jobs = [
            makeJob('a', '2027-01-01'),
            makeJob('b', '2027-03-15'),
            makeJob('c', '2027-02-10'),
        ];
        expect(sortByNewest(jobs).map((j) => j.slug)).toEqual(['b', 'c', 'a']);
    });

    it('does not mutate the input array', () => {
        const jobs = [makeJob('a', '2027-01-01'), makeJob('b', '2027-03-15')];
        const original = jobs.map((j) => j.slug);
        sortByNewest(jobs);
        expect(jobs.map((j) => j.slug)).toEqual(original);
    });
});

describe('formatPostedDate', () => {
    it('formats an ISO date as a readable string', () => {
        expect(formatPostedDate('2027-01-05')).toBe('January 5, 2027');
    });

    it('returns the raw value when the date is unparseable', () => {
        expect(formatPostedDate('not-a-date')).toBe('not-a-date');
    });
});

describe('getDepartments', () => {
    it('returns sorted unique departments', () => {
        const jobs = [
            makeJob('a', '2027-01-01', { department: 'Technology' }),
            makeJob('b', '2027-01-02', { department: 'Finance' }),
            makeJob('c', '2027-01-03', { department: 'Technology' }),
        ];

        expect(getDepartments(jobs)).toEqual(['Finance', 'Technology']);
    });

    it('returns an empty array for no jobs', () => {
        expect(getDepartments([])).toEqual([]);
    });
});

describe('getLocations', () => {
    it('returns sorted unique locations', () => {
        const jobs = [
            makeJob('a', '2027-01-01', { location: 'Remote' }),
            makeJob('b', '2027-01-02', { location: 'London' }),
            makeJob('c', '2027-01-03', { location: 'Remote' }),
        ];

        expect(getLocations(jobs)).toEqual(['London', 'Remote']);
    });

    it('returns an empty array for no jobs', () => {
        expect(getLocations([])).toEqual([]);
    });
});

describe('filterJobs', () => {
    const jobs = [
        makeJob('technology-remote', '2027-01-01', {
            department: 'Technology',
            location: 'Remote',
        }),
        makeJob('technology-london', '2027-01-02', {
            department: 'Technology',
            location: 'London',
        }),
        makeJob('finance-london', '2027-01-03', {
            department: 'Finance',
            location: 'London',
        }),
    ];

    it('filters by department', () => {
        expect(filterJobs(jobs, 'Technology').map((job) => job.slug)).toEqual([
            'technology-remote',
            'technology-london',
        ]);
    });

    it('filters by location', () => {
        expect(filterJobs(jobs, ALL_FILTER_VALUE, 'London').map((job) => job.slug)).toEqual([
            'technology-london',
            'finance-london',
        ]);
    });

    it('combines department and location with AND semantics', () => {
        expect(
            filterJobs(jobs, 'Technology', 'London').map((job) => job.slug),
        ).toEqual(['technology-london']);
    });

    it('restores all jobs when both filters are reset', () => {
        expect(filterJobs(jobs, ALL_FILTER_VALUE, ALL_FILTER_VALUE)).toEqual(jobs);
    });

    it('returns no jobs for unknown filter values', () => {
        expect(filterJobs(jobs, 'Unknown')).toEqual([]);
        expect(filterJobs(jobs, ALL_FILTER_VALUE, 'Unknown')).toEqual([]);
    });

    it('does not mutate the input array', () => {
        const original = jobs.map((job) => job.slug);
        filterJobs(jobs, 'Technology', 'London');
        expect(jobs.map((job) => job.slug)).toEqual(original);
    });
});
