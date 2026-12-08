// Shared by the kanban boards (projects by status, clients by stage).
import { pointerWithin, rectIntersection } from "@dnd-kit/core";

// Pointer first, so a card dropped onto a column's empty space still counts.
// Keyboard drags have no pointer, so they fall back to overlap.
export function boardCollision(args) {
  const hits = pointerWithin(args);
  return hits.length ? hits : rectIntersection(args);
}

// Left and right arrows jump a whole column, so a keyboard user moves a
// card in one press instead of nudging it 25px at a time.
export function columnJump(event, { currentCoordinates, context }) {
  if (event.code !== "ArrowRight" && event.code !== "ArrowLeft") return undefined;
  event.preventDefault();
  const { collisionRect, droppableRects } = context;
  if (!collisionRect) return undefined;

  const columns = [...droppableRects.values()].sort((a, b) => a.left - b.left);
  const centre = collisionRect.left + collisionRect.width / 2;
  let index = columns.findIndex((r) => centre >= r.left && centre <= r.right);
  if (index === -1) index = 0;
  const target = columns[index + (event.code === "ArrowRight" ? 1 : -1)];
  if (!target) return undefined;

  return { x: currentCoordinates.x + (target.left - columns[index].left), y: currentCoordinates.y };
}
