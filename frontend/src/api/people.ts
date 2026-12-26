import { chooseMember, memberId } from "@/member/currentMember";
import { defineResource } from "./resource";
import type { Person, PersonDetail } from "./types";

export const people = defineResource<Person, PersonDetail>("people", {
  // Back to choosing who you are, before anything is loaded again as someone who's gone.
  onRemoved: (id) => {
    if (id === memberId.value) chooseMember(null);
  },
});
