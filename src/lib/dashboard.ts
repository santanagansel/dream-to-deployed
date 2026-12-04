export function dailyDeliverySummary(rows: readonly { delivery_date: string; total: number | string }[], today: string) {
  const deliveries = rows.filter((row) => row.delivery_date === today);
  return { count: deliveries.length, total: deliveries.reduce((sum, row) => sum + Number(row.total), 0) };
}