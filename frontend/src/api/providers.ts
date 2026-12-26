import { defineResource } from "./resource";
import type { ProviderDetail, ProviderRow } from "./types";

export const providers = defineResource<ProviderRow, ProviderDetail>("providers");
