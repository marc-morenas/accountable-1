<script setup lang="ts">
import { computed, watch } from "vue";
import type { Person, ProviderRow } from "@/api/types";
import SearchField from "@/components/fields/SearchField.vue";
import { useFormField } from "@/lib/form";

/** Provider and main contact. With a provider chosen, only its own contacts are offered. */
const props = defineProps<{ providers: ProviderRow[]; people: Person[] }>();
const provider = useFormField<number | null>("provider_id");
const contact = useFormField<number | null>("contact_id");

const contacts = computed(() =>
  props.people.filter(
    (person) => person.type === "contact" && (provider.value.value === null || person.provider_id === provider.value.value),
  ),
);
watch(provider.value, () => {
  if (!contacts.value.some((person) => person.id === contact.value.value)) contact.set(null);
});
</script>

<template>
  <SearchField name="provider_id" label="Provider" :options="providers" optional />
  <SearchField name="contact_id" label="Main contact" :options="contacts" optional />
</template>
