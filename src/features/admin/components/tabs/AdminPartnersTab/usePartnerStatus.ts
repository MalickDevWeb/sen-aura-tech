import { useCallback, type Dispatch, type SetStateAction } from "react";
import { partnersApi } from "@/services/api/endpoints/partners";
import { partnerStatusSchema, type PartnerDTO } from "@/services/api/contract/domains/quotes";
import { validate } from "@/shared/validation";
import type { useNotice } from "@/shared/ui";
import { partnerNotifyButton } from "./partnerDecisions";

export function usePartnerStatus(
  setPartners: Dispatch<SetStateAction<PartnerDTO[]>>,
  reload: () => Promise<void>,
  notify: ReturnType<typeof useNotice>["notify"],
) {
  return useCallback(
    async (partner: PartnerDTO, status: PartnerDTO["status"], successMessage: string) => {
      const checked = validate(partnerStatusSchema, { status });
      if (!checked.ok) return notify("error", checked.errors.status || "Statut invalide.");
      const result = await partnersApi.setStatus(partner.id, checked.data.status);
      if (!result.ok || !result.data?.partner) {
        if (result.status === 409) void reload();
        return notify("error", `${partner.companyName} : ${result.error}`);
      }
      const updated = result.data.partner;
      setPartners((list) => list.map((item) => (item.id === partner.id ? updated : item)));
      notify("success", successMessage, partnerNotifyButton(updated));
    },
    [notify, reload, setPartners],
  );
}
