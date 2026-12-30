export const columns = [
  "company_number", "name", "old_name", "state", "incorporated", "status", "paid_up_capital_inr",
] as const;

export type RawCompany = Record<typeof columns[number], string>;

export const statuses = ["Active", "Strike Off", "Amalgamated", "Under Liquidation"] as const;

export interface Company {
  company_number: string;
  name: string;
  old_name: string | null;
  state: string;
  incorporated: string; // Calendar date in YYYY-MM-DD, without a time zone
  status: typeof statuses[number];
  paid_up_capital_inr: number;
}
