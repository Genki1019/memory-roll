"use client";

import { DndContext, DragOverlay, MeasuringStrategy } from "@dnd-kit/core";
import { routes } from "@/lib/routes";
import { SortableContext } from "@dnd-kit/sortable";
import Link from "next/link";
import { NextStep, StepHeader } from "@/components/flow/StepHeader";
import { useState } from "react";
import { FlipBook, bookPosition } from "@/components/album/FlipBook";
import album from "@/components/album/album.module.css";
import step from "@/components/album/step.module.css";
import { coverStyle } from "@/components/album/cover-style";
import { ALBUM_CAPACITY, addPrint, addSection } from "@/lib/stores/arrange";
import { arrange } from "@/lib/motion-tokens";
import { SINGLE_PAGE_QUERY, useMediaQuery } from "@/lib/use-media-query";
import { useWords } from "@/lib/stores/words";
import { ALBUM, NEW_SECTION, TRAY, collide, noShift } from "./drag";
import { SortableItem, TrayCheki, TraySection, Zone } from "./TrayItems";
import { TrayPageFace } from "./TrayPageFace";
import { useArrangeDrag } from "./use-arrange-drag";
import { usePrintTray } from "./use-print-tray";
import s from "./print-tray.module.css";
import { useDraftMode } from "@/lib/draft-mode";

const tilts = [-2.5, 1.8, -1.2, 2.6, -2];

export function PrintTray() {
  const {
    prints,
    printById,
    albumEntries,
    placed,
    tray,
    chapters,
    full,
    pageCount,
    showStack,
  } = usePrintTray();
  const { tones, albumTone } = useWords();
  const mode = useDraftMode();
  const singleMatch = useMediaQuery(SINGLE_PAGE_QUERY);
  const single = singleMatch === true;
  const [anchor, setAnchor] = useState(0);
  const { current, last } = bookPosition(single, anchor, pageCount);

  const { activeId, overTray, bookRef, bookZoneRef, dndProps } = useArrangeDrag(
    { albumEntries, placed, chapters },
  );

  const active = activeId ? (
    activeId === NEW_SECTION || chapters.has(activeId) ? (
      <TraySection chapter={chapters.get(activeId) ?? chapters.size + 1} />
    ) : (
      printById.has(activeId) && <TrayCheki print={printById.get(activeId)!} />
    )
  ) : null;

  return (
    <div
      className={`${album.desk} ${step.step} ${s.desk}`}
      data-layout={single ? "single" : "spread"}
      style={coverStyle(albumTone)}
    >
      <StepHeader
        step="arrange"
        empty={prints.length === 0 && albumEntries.length === 0}
        next={
          <NextStep
            href={routes.step(mode, "write")}
            label="次へ"
            disabled={albumEntries.length === 0}
          />
        }
      />

      {prints.length === 0 ? (
        <div className={step.empty}>
          <p>まだプリントしたチェキがありません。</p>
          <Link href={routes.shelf} className={step.back}>
            カメラでプリントする
          </Link>
        </div>
      ) : (
        <DndContext
          {...dndProps}
          collisionDetection={collide}
          measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
        >
          <SortableContext
            items={albumEntries.map((e) => e.id)}
            strategy={noShift}
          >
            <div ref={bookZoneRef} className={s.bookZone}>
              <Zone id={ALBUM} className={s.bookDrop}>
                {singleMatch === null ? (
                  <div className={album.book} aria-hidden />
                ) : (
                  <FlipBook
                    ref={bookRef}
                    single={single}
                    pageCount={pageCount}
                    anchor={anchor}
                    onAnchorChange={setAnchor}
                    renderFace={(faceRef, side, options) => (
                      <TrayPageFace
                        {...options}
                        faceRef={faceRef}
                        side={side}
                        albumEntries={albumEntries}
                        pageCount={pageCount}
                        chapters={chapters}
                        tones={tones}
                        printById={printById}
                      />
                    )}
                    locked={activeId !== null}
                    swipe={false}
                  />
                )}
              </Zone>
              <span className={album.stamp} data-stamp>
                {String(current + 1).padStart(2, "0")} /{" "}
                {String(last + 1).padStart(2, "0")}
              </span>
            </div>
          </SortableContext>

          <div className={s.dock}>
            <div className={s.trayHead}>
              <span className={s.count} data-full={full || undefined}>
                {albumEntries.length} / {ALBUM_CAPACITY}
              </span>
              <span className={s.trayTitle}>
                {overTray
                  ? "ここに置くと区切りを外します"
                  : `まだ並べていないチェキ ${tray.length}`}
              </span>
            </div>

            <SortableContext
              items={[
                ...(showStack ? [NEW_SECTION] : []),
                ...tray.map((p) => p.id),
              ]}
              strategy={noShift}
            >
              <Zone
                id={TRAY}
                className={s.tray}
                data-remove={overTray || undefined}
              >
                {showStack ? (
                  <div className={s.trayCell} onClick={addSection}>
                    <SortableItem
                      id={NEW_SECTION}
                      label="区切りのカードを足す"
                      className={s.item}
                    >
                      <div className={s.sectionStack}>
                        <TraySection chapter={chapters.size + 1} />
                      </div>
                    </SortableItem>
                  </div>
                ) : null}
                {tray.map((p, i) => (
                  <div
                    key={p.id}
                    className={s.trayCell}
                    style={{ rotate: `${tilts[i % tilts.length]}deg` }}
                    onClick={() => addPrint(p.id)}
                  >
                    <SortableItem
                      id={p.id}
                      label="並べていないチェキ"
                      className={s.item}
                    >
                      <TrayCheki print={p} />
                    </SortableItem>
                  </div>
                ))}
                {tray.length === 0 ? (
                  <p className={s.trayEmpty}>ぜんぶ並べました</p>
                ) : null}
              </Zone>
            </SortableContext>
          </div>

          <DragOverlay>
            {active ? (
              <div className={s.lifted} style={{ scale: arrange.liftScale }}>
                {active}
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      <p className={step.note}>
        長押しで持ち上げて差し込みます。持ったままページの端で止めると、ページがめくれます。
      </p>
    </div>
  );
}
