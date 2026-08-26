export function combineDateTime(date: string, time: string): Date {
  return new Date(`${date}T${time}:00`);
}

export function computeHours(checkIn: Date, checkOut: Date | null): number {
  if (!checkOut) return 0;
  const diffMs = checkOut.getTime() - checkIn.getTime();
  return Math.round((diffMs / 3_600_000) * 100) / 100;
}
