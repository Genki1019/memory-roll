import {
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragMoveEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useRef, useState } from "react";
import type { FlipBookHandle } from "@/components/album/FlipBook";
import { ALBUM_CAPACITY, setAlbumEntries, type AlbumEntry } from "@/lib/stores/arrange";
import { arrange } from "@/lib/motion-tokens";
import { ALBUM, NEW_SECTION, TRAY } from "./drag";
import { useCornerTurn } from "./use-corner-turn";

type Arranged = { albumEntries: AlbumEntry[]; placed: Set<string>; chapters: Map<string, number> };

export function useArrangeDrag({ albumEntries, placed, chapters }: Arranged) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [overTray, setOverTray] = useState(false);
  const bookRef = useRef<FlipBookHandle>(null);
  const bookZoneRef = useRef<HTMLDivElement>(null);
  const corner = useCornerTurn(bookRef, bookZoneRef);
  const full = albumEntries.length >= ALBUM_CAPACITY;

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: arrange.pressTolerancePx } }),
    useSensor(TouchSensor, { activationConstraint: { delay: arrange.pressDelayMs, tolerance: arrange.pressTolerancePx } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const zoneOf = (id: string) => (id === ALBUM || placed.has(id) ? ALBUM : TRAY);
  const indexOf = (id: string) => albumEntries.findIndex((e) => e.id === id);
  const withoutNew = () => albumEntries.filter((e) => e.id !== NEW_SECTION);

  const onDragStart = ({ active }: DragStartEvent) => setActiveId(String(active.id));

  const onDragMove = ({ activatorEvent, delta }: DragMoveEvent) => corner.track(activatorEvent, delta);

  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return;
    const id = String(active.id);
    const from = zoneOf(id);
    const to = zoneOf(String(over.id));
    const isNew = id === NEW_SECTION;
    const isSection = isNew || chapters.has(id);
    setOverTray(isSection && to === TRAY);

    if (from === ALBUM && to === ALBUM) {
      const a = indexOf(id);
      const b = over.id === ALBUM ? albumEntries.length - 1 : indexOf(String(over.id));
      if (a >= 0 && b >= 0 && a !== b) setAlbumEntries(arrayMove(albumEntries, a, b));
      return;
    }
    if (from === to || (isSection && !isNew)) return;

    if (to === ALBUM) {
      if (full) return;
      const at = over.id === ALBUM ? albumEntries.length : indexOf(String(over.id));
      const next: AlbumEntry[] = [...albumEntries];
      next.splice(at < 0 ? albumEntries.length : at, 0, { kind: isNew ? "section" : "print", id });
      setAlbumEntries(next);
    } else {
      setAlbumEntries(albumEntries.filter((e) => e.id !== id));
    }
  };

  const finish = () => {
    corner.release();
    setActiveId(null);
    setOverTray(false);
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    finish();
    if (!over) {
      setAlbumEntries(withoutNew());
      return;
    }
    const id = String(active.id);
    const overId = String(over.id);
    if ((id === NEW_SECTION || chapters.has(id)) && zoneOf(overId) === TRAY) {
      setAlbumEntries(albumEntries.filter((e) => e.id !== id));
      return;
    }
    setAlbumEntries(albumEntries.map((e) => (e.id === NEW_SECTION ? { kind: "section", id: `sc-${crypto.randomUUID()}` } : e)));
  };

  const onDragCancel = () => {
    finish();
    setAlbumEntries(withoutNew());
  };

  return {
    activeId,
    overTray,
    bookRef,
    bookZoneRef,
    dndProps: { sensors, onDragStart, onDragMove, onDragOver, onDragEnd, onDragCancel },
  };
}
