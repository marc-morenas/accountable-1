import { computed, ref } from "vue";
import { useMembers } from "@/api/members";

const KEY = "accountable.member";

const saved = Number(localStorage.getItem(KEY));

/** The member using this browser, remembered between visits. */
export const memberId = ref<number | null>(Number.isInteger(saved) && saved > 0 ? saved : null);

export function chooseMember(id: number | null): void {
  memberId.value = id;
  if (id === null) localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, String(id));
}

/** Null when nobody is chosen, or the chosen member was deleted. */
export function useCurrentMember() {
  const members = useMembers();
  return computed(() => members.data.value?.find((member) => member.id === memberId.value) ?? null);
}
