/** Ticking chores and follow-ups, from any screen, with Undo in the toast. */

import { useMutation, useQueryClient } from "@tanstack/vue-query";
import { toast } from "vue-sonner";
import { setFollowUpDone } from "./activities";
import { tickChore, useUndoTick } from "./chores";
import { myDayKey } from "./myDay";
import { serverNow } from "./now";
import type { DayItem, DoneItem, MyDay } from "./types";

export type Tickable = { chore_id: number; due_date?: string } | { activity_id: number };

/** What a tick made, and so what undo has to take back. */
export type Ticked = { completion_ids: number[] } | { activity_id: number };

const isSame = (item: DayItem, tick: Tickable) =>
  "chore_id" in tick
    ? item.kind === "chore" && item.chore_id === tick.chore_id
    : item.kind === "follow_up" && item.activity_id === tick.activity_id;

/** My day with this item moved to Done today. */
export function moveToDone(day: MyDay, tick: Tickable, now: string): MyDay {
  const item = [...day.overdue, ...day.today_items].find((candidate) => isSame(candidate, tick));
  if (!item) return day;
  const done: DoneItem = { ...item, done_at: now, ...(item.kind === "chore" && { completion_ids: [] }) } as DoneItem;
  const wasOverdue = day.overdue.includes(item);
  const wasDueToday = !wasOverdue || (item.kind === "chore" && item.due_today);
  return {
    ...day,
    overdue: day.overdue.filter((other) => other !== item),
    today_items: day.today_items.filter((other) => other !== item),
    done_today: [done, ...day.done_today],
    counts: {
      ...day.counts,
      overdue: day.counts.overdue - Number(wasOverdue),
      due_today: day.counts.due_today - Number(wasDueToday),
      to_do: day.counts.to_do - 1,
      done_today: day.counts.done_today + 1,
    },
  };
}

export function useUndo() {
  const undoTick = useUndoTick();
  const reopen = useMutation({ mutationFn: (id: number) => setFollowUpDone(id, false) });
  return (ticked: Ticked) =>
    "activity_id" in ticked ? reopen.mutate(ticked.activity_id) : undoTick.mutate(ticked.completion_ids);
}

export function useTick() {
  const client = useQueryClient();
  const undo = useUndo();
  return useMutation({
    mutationFn: async (tick: Tickable): Promise<Ticked> => {
      if ("activity_id" in tick) {
        await setFollowUpDone(tick.activity_id, true);
        return { activity_id: tick.activity_id };
      }
      const { completions } = await tickChore(tick.chore_id, tick.due_date);
      return { completion_ids: completions.map((completion) => completion.id) };
    },
    onMutate: async (tick) => {
      const queryKey = myDayKey();
      await client.cancelQueries({ queryKey });
      const before = client.getQueryData<MyDay>(queryKey);
      // One chosen day of a chore can leave others outstanding, so that waits for the server.
      if (before && !("due_date" in tick)) client.setQueryData(queryKey, moveToDone(before, tick, serverNow.value));
      return { queryKey, before };
    },
    onSuccess: (ticked) => {
      if ("completion_ids" in ticked && ticked.completion_ids.length === 0) {
        toast("Already done");
        return;
      }
      toast.success("Done", { duration: 6000, action: { label: "Undo", onClick: () => undo(ticked) } });
    },
    onError: (_error, _tick, result) => {
      if (result?.before) client.setQueryData(result.queryKey, result.before);
    },
  });
}

