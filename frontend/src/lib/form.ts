/** One form set-up for the whole app: TanStack Form with a Zod schema. */

import { revalidateLogic, useField, useForm } from "@tanstack/vue-form";
import { computed, inject, type InjectionKey } from "vue";
import { z } from "zod";
import { parseMoney } from "./money";

export type FormValues = Record<string, any>;

export function createRecordForm(values: FormValues, schema: z.ZodType, save: (values: FormValues) => Promise<void>) {
  return useForm({
    defaultValues: values,
    // Quiet until the first Save, then each message goes as soon as its field is fixed.
    validationLogic: revalidateLogic(),
    validators: { onDynamic: schema as z.ZodType<FormValues, FormValues> },
    onSubmit: ({ value }) => save(schema.parse(value) as FormValues),
  });
}

export type RecordForm = ReturnType<typeof createRecordForm>;
export const FORM: InjectionKey<RecordForm> = Symbol("form");

/** The value, setter and message of one field, for the field components. */
export function useFormField<T>(name: string) {
  const form = inject(FORM);
  if (!form) throw new Error(`The field ${name} is outside a form`);
  const field = useField({ form, name });
  return {
    value: computed(() => field.state.value as T),
    set: (value: T) => field.api.handleChange(value),
    error: computed(() => (field.state.meta.errors as ({ message?: string } | undefined)[]).find(Boolean)?.message),
  };
}

// Field rules. Text fields hold "" while empty, and the API gets null.

const trimmed = z.string().trim();

export const requiredText = (message: string, longest = 120) =>
  trimmed.min(1, message).max(longest, `Use ${longest} characters or fewer`);

export const optionalText = (longest = 120) =>
  trimmed.max(longest, `Use ${longest} characters or fewer`).transform((text) => text || null);

export const optionalWebsite = trimmed.transform((text, context) => {
  if (!text) return null;
  const address = /^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`;
  if (/^https?:\/\/[^\s/.]+(\.[^\s/.]+)+(\/\S*)?$/i.test(address) && URL.canParse(address)) return address;
  context.addIssue({ code: "custom", message: "Enter an address such as example.com" });
  return z.NEVER;
});

export const optionalEmail = trimmed
  .refine((text) => !text || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(text), "Enter an email such as name@example.com")
  .transform((text) => text || null);

export const money = z.string().transform((text, context) => {
  const cents = parseMoney(text);
  if (cents !== null) return cents;
  context.addIssue({ code: "custom", message: "Enter an amount in euros, such as 1250 or 1250.50" });
  return z.NEVER;
});

const YEAR = /^20\d\d-|^2100-/;
export const optionalDate = z
  .string()
  .refine((date) => !date || YEAR.test(date), "Enter a year between 2000 and 2100")
  .transform((date) => date || null);
export const requiredDate = z
  .string()
  .min(1, "Choose a date")
  .refine((date) => !date || YEAR.test(date), "Enter a year between 2000 and 2100");

export const requiredChoice = (message: string) => z.number({ error: message });
export const optionalChoice = z.number().nullable();
