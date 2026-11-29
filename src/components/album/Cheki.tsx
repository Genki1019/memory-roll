import type { Photo } from "@/lib/album-types";
import album from "./album.module.css";
import s from "./cheki.module.css";

export function ChekiFace({ photo, stamp = false }: { photo: Photo; stamp?: boolean }) {
  return (
    <div className={s.chekiBody} data-orientation={photo.orientation}>
      <div className={s.chekiPhoto}>
        <img src={photo.src} alt="" draggable={false} decoding="async" />
      </div>
      <div className={s.chekiFoot}>
        {photo.note ? <span className={`${album.hand} ${s.note}`}>{photo.note}</span> : null}
        {stamp ? <span className={`${album.stamp} ${s.date}`}>{photo.takenAt}</span> : null}
      </div>
    </div>
  );
}

type Props = { photo: Photo; interactive?: boolean; hidden?: boolean };

export function Cheki({ photo, interactive = true, hidden = false }: Props) {
  const landscape = photo.orientation === "landscape";
  return (
    <div
      className={s.cheki}
      data-photo={interactive ? photo.id : undefined}
      style={{ rotate: `${photo.tilt}deg`, visibility: hidden ? "hidden" : undefined }}
    >
      <div className={`${s.chekiCard} ${landscape ? s.chekiTurned : ""}`}>
        <ChekiFace photo={photo} />
      </div>
    </div>
  );
}
