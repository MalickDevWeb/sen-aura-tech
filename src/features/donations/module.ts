import { defineModule } from "@/shared/shell";

export const donationsModule = defineModule({
  id: "donations",
  label: "Dons",
  apiContext: "paiements",
  pages: [
    {
      tab: "donations",
      path: "/dons",
      load: () => import(".").then((module) => module.DonationsPage),
    },
  ],
});
