import { calculateResidency } from '../src/lib/residency';
import { TravelEntry } from '../src/types';

const fyStart = new Date('2024-04-01');

const testCases = [
  {
    name: 'NR Status - Citizen Short Stay (92 days)',
    entries: [
      { id: '1', type: 'ENTRY', date: '2024-04-01' },
      { id: '2', type: 'EXIT', date: '2024-07-01' }
    ] as TravelEntry[],
    isCitizen: true,
    incomeOver15L: false,
    expectedStatus: 'NR',
    expectedDays: 92
  },
  {
    name: 'RNOR Status - High Income Citizen (130 days)',
    entries: [
      { id: '1', type: 'ENTRY', date: '2024-04-01' },
      { id: '2', type: 'EXIT', date: '2024-08-08' }
    ] as TravelEntry[],
    isCitizen: true,
    incomeOver15L: true,
    expectedStatus: 'RNOR',
    expectedDays: 130
  },
  {
    name: 'ROR Status - Long Stay (200 days)',
    entries: [
      { id: '1', type: 'ENTRY', date: '2024-04-01' },
      { id: '2', type: 'EXIT', date: '2024-10-17' }
    ] as TravelEntry[],
    isCitizen: true,
    incomeOver15L: false,
    expectedStatus: 'ROR',
    expectedDays: 200
  }
];

testCases.forEach(tc => {
  const result = calculateResidency(tc.entries, fyStart, [100, 100, 100, 100], tc.isCitizen, tc.incomeOver15L, false);
  console.log(`Test: ${tc.name} - Status: ${result.status} (Expected: ${tc.expectedStatus}), Days: ${result.daysInIndia} (Expected: ${tc.expectedDays})`);
  if (result.status !== tc.expectedStatus || result.daysInIndia !== tc.expectedDays) {
    console.error('FAILED');
    process.exit(1);
  } else {
    console.log('PASSED');
  }
});
