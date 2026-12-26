import type { DragEndEvent, DragMoveEvent, DragOverEvent } from "@dnd-kit/vue";
import { computed, nextTick, ref, type Ref } from "vue";
import { useMoveProject } from "@/api/projects";
import { STAGES, type Project } from "@/api/types";
import { cardsByStage, dragOver, positionAt, stepCard, type ArrowKey, type Columns, type Order } from "@/lib/pipeline";

/** The board, and moving its cards by mouse, touch and keyboard. */
export function useBoard(projects: Ref<Project[]>) {
  const save = useMoveProject();

  // Where the cards are while one is being moved. Null means as saved.
  const moving = ref<{ id: number; order: Order; byKeyboard: boolean } | null>(null);
  const announcement = ref("");

  const saved = computed(() => cardsByStage(projects.value));
  const columns = computed<Columns>(() => {
    if (!moving.value) return saved.value;
    const byId = new Map(projects.value.map((project) => [project.id, project]));
    const { order } = moving.value;
    return Object.fromEntries(
      STAGES.map((stage) => [stage, order[stage].flatMap((id) => byId.get(id) ?? [])]),
    ) as Columns;
  });

  const orderOf = (cards: Columns) =>
    Object.fromEntries(STAGES.map((stage) => [stage, cards[stage].map((card) => card.id)])) as Order;

  const placeOf = (cards: Columns, id: number) => {
    const stage = STAGES.find((name) => cards[name].some((card) => card.id === id))!;
    return { stage, index: cards[stage].findIndex((card) => card.id === id) };
  };

  const start = (id: number, byKeyboard: boolean) =>
    (moving.value = { id, order: orderOf(saved.value), byKeyboard });

  async function drop() {
    if (!moving.value) return;
    const { id } = moving.value;
    const from = placeOf(saved.value, id);
    const to = placeOf(columns.value, id);
    if (from.stage !== to.stage || from.index !== to.index) {
      await save({ id, stage: to.stage, position: positionAt(projects.value, id, to.stage, to.index) });
    }
    moving.value = null;
  }

  const cancel = () => (moving.value = null);

  /** The upper half of a card puts the dragged one above it, and the lower half below. */
  function follow({ operation: { target, position } }: DragOverEvent | DragMoveEvent) {
    if (!moving.value || !target?.shape) return;
    const isBelow = position.current.y > target.shape.center.y;
    moving.value.order = dragOver(moving.value.order, moving.value.id, target.id as number | string, isBelow);
  }

  const drag = {
    start: (id: unknown) => start(Number(id), false),
    move: follow,
    over: (event: DragOverEvent) => {
      event.preventDefault(); // dnd-kit would move the element itself, behind Vue's back.
      follow(event);
    },
    end: (event: DragEndEvent) => (event.canceled ? cancel() : void drop()),
  };

  /** Space or Enter picks a card up and puts it down. Arrows move it, and Escape puts it back. */
  async function key(event: KeyboardEvent, card: Project) {
    const handle = event.currentTarget as HTMLElement;
    const held = moving.value?.byKeyboard && moving.value.id === card.id;
    const isPick = event.key === " " || event.key === "Enter";
    if (!held && !isPick) return;
    if (held && !isPick && event.key !== "Escape" && !event.key.startsWith("Arrow")) return;
    event.preventDefault();

    if (!held) {
      start(card.id, true);
      announcement.value = `Picked up ${card.name}. Use the arrow keys to move it, Space to drop it, or Escape to put it back.`;
    } else if (event.key === "Escape") {
      cancel();
      announcement.value = `${card.name} is back where it was.`;
    } else if (isPick) {
      const { stage, index } = placeOf(columns.value, card.id);
      await drop();
      announcement.value = `Dropped ${card.name} in ${stage}, place ${index + 1}.`;
    } else {
      const to = stepCard(columns.value, card.id, event.key as ArrowKey);
      if (!to || !moving.value) return;
      const order = moving.value.order;
      for (const stage of STAGES) order[stage] = order[stage].filter((id) => id !== card.id);
      order[to.stage].splice(to.index, 0, card.id);
      announcement.value = `${card.name}: ${to.stage}, place ${to.index + 1} of ${order[to.stage].length}.`;
    }
    // A card that changes column is drawn again, so its handle needs the focus back.
    await nextTick();
    const now = document.querySelector<HTMLElement>(`[data-handle="${card.id}"]`) ?? handle;
    now.focus({ preventScroll: true });
    now.closest("[data-card]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  /** Leaving a held card, such as by clicking elsewhere, puts it back. */
  function blur(card: Project) {
    setTimeout(() => {
      const held = moving.value?.byKeyboard && moving.value.id === card.id;
      if (held && document.activeElement?.getAttribute("data-handle") !== String(card.id)) cancel();
    });
  }

  return { columns, moving, announcement, drag, key, blur };
}
