<script setup lang="ts">
import { Check, ChevronDown } from "@lucide/vue";
import {
  ComboboxAnchor, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxItemIndicator,
  ComboboxPortal, ComboboxRoot, ComboboxTrigger, ComboboxViewport,
} from "reka-ui";
import { computed, useId } from "vue";
import { useFormField } from "@/lib/form";
import FieldShell from "./FieldShell.vue";

/** Chooses a person or provider by typing part of the name. */
const props = defineProps<{ name: string; label: string; options: readonly { id: number; name: string }[]; optional?: boolean }>();
const id = useId();
const { value, set, error } = useFormField<number | null>(props.name);

const NONE = 0;
const choices = computed(() => [...(props.optional ? [{ id: NONE, name: "None" }] : []), ...props.options]);
const nameOf = (chosen: unknown) => props.options.find((option) => option.id === chosen)?.name ?? "";
</script>

<template>
  <FieldShell v-slot="{ describedBy, invalid }" :id="id" :label="label" :optional="optional" :error="error">
    <ComboboxRoot
      :model-value="value ?? NONE"
      open-on-click
      @update:model-value="set($event === NONE ? null : ($event as number))"
    >
      <ComboboxAnchor class="relative block">
        <ComboboxInput
          :id="id"
          class="field pr-10"
          :display-value="nameOf"
          :placeholder="optional ? 'None' : 'Choose'"
          :aria-describedby="describedBy"
          :aria-invalid="invalid"
          autocomplete="off"
        />
        <ComboboxTrigger class="absolute inset-y-0 right-0 grid w-10 place-items-center" tabindex="-1" :aria-label="`Show ${label}`">
          <ChevronDown :size="16" aria-hidden="true" />
        </ComboboxTrigger>
      </ComboboxAnchor>
      <ComboboxPortal>
        <ComboboxContent
          position="popper"
          :side-offset="4"
          class="z-50 max-h-64 w-(--reka-combobox-trigger-width) overflow-y-auto rounded-xl bg-panel p-1.5 shadow-lifted"
        >
          <ComboboxViewport>
            <ComboboxEmpty class="px-3 py-2 text-ink-muted">No match</ComboboxEmpty>
            <ComboboxItem
              v-for="choice in choices"
              :key="choice.id"
              :value="choice.id"
              :text-value="choice.name"
              class="flex items-center justify-between gap-2 rounded-lg px-3 py-2 data-highlighted:bg-bg"
            >
              {{ choice.name }}
              <ComboboxItemIndicator><Check :size="16" aria-hidden="true" /></ComboboxItemIndicator>
            </ComboboxItem>
          </ComboboxViewport>
        </ComboboxContent>
      </ComboboxPortal>
    </ComboboxRoot>
  </FieldShell>
</template>
