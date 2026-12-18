<template>
  <div v-if="rows.length" class="mb-2">
    <div
      v-for="row in rows"
      :key="row.currency"
      class="mb-1 flex items-center rounded px-3 py-2 font-sans text-lg leading-none"
      :class="row.boxClass"
    >
      <span class="w-28 font-bold">{{ row.res ? row.name : "" }}</span>
      <template v-if="row.res">
        <span>~{{ row.price }}</span>
        <span class="mx-2 opacity-60">·</span>
        <span class="font-bold">{{ row.label }}</span>
        <div class="flex-1" />
        <span class="text-sm opacity-75"
          >{{ row.res.uncertain ? "λίγες αγγελίες · " : "" }}μέσος όρος
          {{ row.res.samples }}</span
        >
      </template>
      <template v-else>
        <span class="opacity-75">καμία αγγελία σε αυτά τα νομίσματα</span>
      </template>
    </div>
  </div>
</template>

<script lang="ts">
// Custom addition: one row per currency (Exalted, Divine), each with the
// average of its own 20 cheapest listings and its own green/red limit.
import { defineComponent, computed, PropType } from "vue";
import { AppConfig } from "@/web/Config";
import { PriceCheckWidget } from "@/web/overlay/interfaces";
import {
  computeCurrencyVerdict,
  formatAmount,
  verdictLimit,
  VERDICT_CURRENCIES,
  VerdictListing,
  VerdictConfig,
} from "./price-verdict";

export default defineComponent({
  props: {
    results: {
      type: Array as PropType<Array<VerdictListing | undefined>>,
      required: true,
    },
  },
  setup(props) {
    const rows = computed(() => {
      const loaded = props.results.some((r) => r != null);
      if (!loaded) return [];
      const w = AppConfig<PriceCheckWidget>("price-check") as
        | (PriceCheckWidget & VerdictConfig)
        | undefined;
      return VERDICT_CURRENCIES.map((c) => ({
        currency: c.id,
        name: c.name,
        limit: verdictLimit(w, c.id),
      }))
        .map((row) => {
        const res = computeCurrencyVerdict(
          props.results,
          row.currency,
          row.limit,
        );
        return {
          ...row,
          res,
          price: res ? formatAmount(res.average) : "",
          label: res?.verdict === "keep" ? "ΚΡΑΤΑ" : "ΔΕΝ ΑΞΙΖΕΙ",
          boxClass: !res
            ? "bg-gray-700 text-gray-300"
            : res.verdict === "keep"
              ? "bg-green-700 text-white"
              : "bg-red-800 text-white",
        };
      })
        .filter((row, _i, all) =>
          all.some((r) => r.res) ? row.res : row.currency === "exalted",
        );
    });

    return { rows };
  },
});
</script>
