import { TravelEntry, ResidencyReport, ResidencyStatus } from '@/types';

export function calculateResidency(
  entries: TravelEntry[],
  financialYearStart: Date,
  previousYearsStays: number[], // aggregate days in last 4 years
  isIndianCitizenOrPIO: boolean = true,
  indianIncomeOver15L: boolean = false,
  isNotLiableToTaxElsewhere: boolean = false
): ResidencyReport {
  const financialYearEnd = new Date(financialYearStart);
  financialYearEnd.setFullYear(financialYearEnd.getFullYear() + 1);
  financialYearEnd.setDate(financialYearEnd.getDate() - 1);

  // Filter entries for the current FY
  const fyEntries = entries.filter(e => {
    const d = new Date(e.date);
    return d >= financialYearStart && d <= financialYearEnd;
  }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  let totalDaysInIndia = 0;
  let inIndia = false;
  let lastEntryDate: Date | null = null;

  fyEntries.forEach(entry => {
    const entryDate = new Date(entry.date);
    if (entry.type === 'ENTRY') {
      inIndia = true;
      lastEntryDate = entryDate;
    } else if (entry.type === 'EXIT') {
      if (inIndia && lastEntryDate) {
        const diffTime = Math.abs(entryDate.getTime() - lastEntryDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        totalDaysInIndia += diffDays;
      } else {
        const diffTime = Math.abs(entryDate.getTime() - financialYearStart.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        totalDaysInIndia += diffDays;
      }
      inIndia = false;
      lastEntryDate = null;
    }
  });

  if (inIndia && lastEntryDate) {
    const d: Date = lastEntryDate;
    const diffTime = Math.abs(financialYearEnd.getTime() - d.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    totalDaysInIndia += diffDays;
  }

  let status: ResidencyStatus = 'NR';
  let explanation = '';

  const totalPrevious4Years = previousYearsStays.reduce((a, b) => a + b, 0);

  if (totalDaysInIndia >= 182) {
    status = 'ROR';
    explanation = 'Stayed in India for 182 days or more.';
  } else {
    let threshold = 60;
    if (isIndianCitizenOrPIO) {
      threshold = indianIncomeOver15L ? 120 : 182;
    }

    if (totalDaysInIndia >= threshold && totalPrevious4Years >= 365) {
      status = 'RNOR';
      explanation = `Stayed more than ${threshold} days and more than 365 days in last 4 years.`;
    } else if (isIndianCitizenOrPIO && indianIncomeOver15L && isNotLiableToTaxElsewhere) {
      status = 'DEEMED_RESIDENT';
      explanation = 'Deemed resident as Indian income > 15L and not taxed elsewhere.';
    } else {
      status = 'NR';
      explanation = 'Did not meet any residency criteria.';
    }
  }

  return {
    year: `${financialYearStart.getFullYear()}-${financialYearEnd.getFullYear().toString().slice(-2)}`,
    daysInIndia: totalDaysInIndia,
    status,
    explanation
  };
}
