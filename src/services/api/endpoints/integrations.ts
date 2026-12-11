import { INTEGRATIONS_PATH } from "../contract/domains/techniques-v1";
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";

const providerStatus = shape({
  encryptionReady: f.bool(),
  configuredProviders: f.strList(),
});

export const integrationsApi = {
  status() {
    return mapped(request("GET", INTEGRATIONS_PATH), providerStatus);
  },
  save(provider: string, configuration: Record<string, unknown>) {
    return mapped(
      request("PUT", `${INTEGRATIONS_PATH}/${encodeURIComponent(provider)}`, { body: { configuration } }),
      shape({ fournisseur: f.str(), configured: f.bool() }),
    );
  },
  remove(provider: string) {
    return mapped(
      request("DELETE", `${INTEGRATIONS_PATH}/${encodeURIComponent(provider)}`),
      shape({ fournisseur: f.str(), deleted: f.bool() }),
    );
  },
};
