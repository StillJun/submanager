export type Cycle = "monthly" | "yearly" | "weekly";

export interface Plan {
  label: string;   // e.g. "Premium", "Pro", "Family"
  price: number;
  cycle: Cycle;
}

export interface CatalogItem {
  name: string;
  category: string;
  color: string;
  plans: Plan[];   // one service can have several tiers
}

export interface Subscription {
  id: number;
  name: string;
  category: string;
  price: number;
  cycle: Cycle;
  next: string;        // ISO date of next billing
  color: string;
  lastUsed: string | null;
}

export interface NewSubscription {
  name: string;
  category: string;
  price: number;
  cycle: Cycle;
  color: string;
}

export interface Stats {
  totalMonthly: number;
  totalYearly: number;
  count: number;
  byCategory: { name: string; value: number }[];
  upcoming: (Subscription & { daysLeft: number })[];
  forgotten: Subscription[];
  wastedMonthly: number;
}

export interface User { id: number; email: string; }

export const CATEGORIES = ["Streaming", "Music", "Software", "Cloud", "Gaming", "Fitness", "News", "Other"] as const;

export const CATEGORY_COLORS: Record<string, string> = {
  Streaming: "#ff5c39", Music: "#12b886", Software: "#5b6cff",
  Cloud: "#9b59b6", Gaming: "#e84393", Fitness: "#f5a623",
  News: "#0ea5e9", Other: "#7c8b99",
};
