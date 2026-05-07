export type ResidencyStatus = 'NR' | 'RNOR' | 'ROR' | 'DEEMED_RESIDENT';

export interface TravelEntry {
  id: string;
  type: 'ENTRY' | 'EXIT';
  date: string;
  port?: string;
  country?: string;
}

export interface ResidencyReport {
  year: string;
  daysInIndia: number;
  status: ResidencyStatus;
  explanation: string;
}
