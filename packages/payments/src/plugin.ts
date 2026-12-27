import { BanknoteIcon, CreditCardIcon, HandCoinsIcon } from "lucide-react";
import type { PluginMeta } from "@foundry/commons/plugin";
import { STRIPE_LOGO } from "./stripe/logo";

export const PAYMENTS_PLUGIN_ID = "payments" as const;

export const PAYMENTS_PLUGIN: PluginMeta = {
  id: PAYMENTS_PLUGIN_ID,
  label: "Payments",
  description:
    "Accept payments. Cash on delivery is on by default. Card payments come later via Stripe as a provider, not a second plugin.",
  icon: BanknoteIcon,
  settingsHref: "/dashboard/settings/payments",
  category: "Payments",
  tone: "green",
};

// For an app that lists each way to pay as its own plugin. The app adds its own `settingsHref`.
export const CASH_PLUGIN: PluginMeta = {
  id: "cash",
  label: "Cash on delivery",
  description: "Customers order on the website and pay in cash when the food arrives.",
  icon: HandCoinsIcon,
  category: "Payments",
  tone: "green",
};

export const ETRANSFER_PLUGIN: PluginMeta = {
  id: "etransfer",
  label: "Interac e-Transfer",
  description: "Customers send an e-Transfer. Staff check it before the order is marked paid.",
  icon: BanknoteIcon,
  category: "Payments",
  tone: "amber",
};

export const STRIPE_PLUGIN: PluginMeta = {
  id: "stripe",
  label: "Stripe",
  description: "Cards, Apple Pay and Google Pay. An order is marked paid when Stripe confirms.",
  icon: CreditCardIcon,
  category: "Payments",
  tone: "indigo",
  logo: STRIPE_LOGO,
};
