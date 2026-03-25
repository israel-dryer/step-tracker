export interface StepEntry {
  id?: string;
  userId: string;
  date: string; // YYYY-MM-DD
  steps: number;
  createdAt: Date;
  updatedAt: Date;
}
