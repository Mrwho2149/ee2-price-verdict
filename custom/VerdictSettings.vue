<template>
  <div class="mb-4">
    <div class="mb-1 flex-1">
      Price colors (average of the 20 cheapest listings, per currency)
    </div>
    <div
      v-for="c in currencies"
      :key="c.id"
      class="mb-1 flex items-center"
    >
      <span class="mr-2 inline-block w-4 rounded bg-green-700">&nbsp;</span>
      <span class="mr-2">Green (KEEP) from</span>
      <input
        :value="getLimit(c.id)"
        @change="setLimit(c.id, ($event.target as HTMLInputElement).value)"
        class="font-poe block w-16 rounded bg-gray-900 px-1 text-center"
      />
      <span class="ml-2">{{ c.name }}</span>
    </div>
    <div class="italic text-gray-500">
      Each currency is checked separately. Below its limit: red (NOT WORTH IT).
    </div>
  </div>
</template>

<script lang="ts">
// Custom addition (ee2-price-verdict): editor for the per-currency limits.
import { defineComponent, computed } from "vue";
import { configProp, findWidget } from "../../settings/utils.js";
import type { PriceCheckWidget } from "@/web/overlay/interfaces";
import {
  VERDICT_CURRENCIES,
  verdictLimit,
  VerdictConfig,
} from "./price-verdict";

export default defineComponent({
  props: configProp(),
  setup(props) {
    const widget = computed(
      () =>
        findWidget<PriceCheckWidget>("price-check", props.config) as
          | (PriceCheckWidget & VerdictConfig)
          | undefined,
    );
    return {
      currencies: VERDICT_CURRENCIES,
      getLimit(id: string) {
        return verdictLimit(widget.value, id);
      },
      setLimit(id: string, raw: string) {
        const w = widget.value;
        const n = Number(String(raw).replace(",", "."));
        if (!w || !(n > 0)) return;
        w.verdictLimits = { ...(w.verdictLimits ?? {}), [id]: n };
      },
    };
  },
});
</script>
