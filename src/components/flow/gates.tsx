"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignInForm } from "@/components/account/SignInForm";
import { useMe } from "@/lib/stores/me";
import { useEffect, useState, type ReactNode } from "react";
import { ensureEditDraft, ensureNewDraft, rememberStep } from "@/lib/stores/draft";
import { AlbumWithReturn } from "@/components/shelf/AlbumWithReturn";
import { sampleAlbums } from "@/lib/sample-albums";
import { setOpenedAlbum, useOpenedAlbum } from "@/lib/stores/opened-album";
import { routes } from "@/lib/routes";
import { fetchSavedAlbum, useSavedAlbums } from "@/lib/stores/saved-albums";
import { useWords } from "@/lib/stores/words";
import s from "./gates.module.css";

function useSavedAlbum(id: string) {
  const saved = useSavedAlbums();
  const sample = sampleAlbums.some((a) => a.id === id);
  const [fetched, setFetched] = useState<{ id: string; signedOut: boolean } | null>(null);
  useEffect(() => {
    if (sample) return;
    let alive = true;
    void fetchSavedAlbum(id).then(({ signedOut }) => alive && setFetched({ id, signedOut }));
    return () => {
      alive = false;
    };
  }, [id, sample]);
  const album = saved.find((a) => a.id === id) ?? sampleAlbums.find((a) => a.id === id) ?? null;
  const done = fetched?.id === id;
  return { album, loaded: sample || done, signedOut: !sample && done && fetched.signedOut };
}

function SignIn({ lead }: { lead: string }) {
  const path = usePathname();
  return (
    <div className={s.notice}>
      <SignInForm callbackURL={path} lead={lead} />
    </div>
  );
}

function NotOwner({ id }: { id: string }) {
  return (
    <div className={s.notice}>
      <p>このアルバムを編集できるのは、作った人だけです。</p>
      <Link href={routes.album(id)} className={s.link}>
        アルバムを見る
      </Link>
    </div>
  );
}

function NotFound() {
  return (
    <div className={s.notice}>
      <p>アルバムが見つかりませんでした。</p>
      <Link href={routes.shelf} className={s.link}>
        棚へ
      </Link>
    </div>
  );
}

export function NewAlbumGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    void ensureNewDraft().finally(() => setReady(true));
  }, []);
  useRememberStep();
  return ready ? children : null;
}

function useRememberStep() {
  const pathname = usePathname();
  useEffect(() => {
    const step = pathname.split("/").pop();
    if (step === "arrange" || step === "write" || step === "confirm") rememberStep(step);
  }, [pathname]);
}

export function EditAlbumGate({ id, children }: { id: string; children: ReactNode }) {
  const { editingId } = useWords();
  useRememberStep();
  const { album, loaded, signedOut } = useSavedAlbum(id);
  const { me, loaded: meLoaded } = useMe();
  const owner = !!album?.source && album.source.ownerId === me?.user.id;

  useEffect(() => {
    if (editingId !== id && owner && album?.source) void ensureEditDraft(album.source);
  }, [editingId, id, album, owner]);

  if (signedOut || (meLoaded && !me)) return <SignIn lead="アルバムを編集するには、メールアドレスでログインしてください。" />;
  if (!loaded || !meLoaded) return null;
  if (!album?.source) return <NotFound />;
  if (!owner) return <NotOwner id={id} />;
  return editingId === id ? children : null;
}

export function AlbumView({ id }: { id: string }) {
  const opened = useOpenedAlbum();
  const { album, loaded, signedOut } = useSavedAlbum(id);

  useEffect(() => {
    if (opened?.id !== id && album) setOpenedAlbum(album);
  }, [opened, id, album]);

  if (opened?.id === id) return <AlbumWithReturn />;
  if (signedOut) return <SignIn lead="アルバムを見るには、メールアドレスでログインしてください。" />;
  if (loaded && !album) return <NotFound />;
  return null;
}
