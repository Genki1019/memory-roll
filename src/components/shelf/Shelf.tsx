import { sampleAlbums } from "@/lib/sample-albums";
import { AddressBook } from "./AddressBook";
import { DraftFilms } from "./DraftFilms";
import { ShelfAlbums } from "./ShelfAlbums";
import { ShelfCamera } from "./ShelfCamera";
import { ShelfNotice } from "./ShelfNotice";
import { TrashBasket } from "./TrashBasket";
import s from "./shelf.module.css";

export function Shelf() {
  return (
    <div className={s.room}>
      <header className={s.header}>
        <span className={s.headerLabel}>MEMORY ROLL</span>
        <h1 className={s.headerTitle}>わたしの棚</h1>
      </header>

      <section className={s.tier} aria-label="カメラ">
        <div className={s.items}>
          <ShelfCamera />
          <DraftFilms />
          <AddressBook />
        </div>
        <div className={s.board} aria-hidden />
      </section>

      <ShelfAlbums albums={sampleAlbums} />

      <div className={s.floor}>
        <TrashBasket />
      </div>
      <ShelfNotice />
    </div>
  );
}
