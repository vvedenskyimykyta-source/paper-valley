export * from './time.ts';
import { between, today } from './time.ts';
export const daysLeft = (s: string) => between(today(), s);
export { YEAR as thisYear } from './env.ts';
