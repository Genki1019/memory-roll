import { useEffect } from "react";
import type { ShelfAlbum } from "../album-types";
import { createStore } from "./create-store";
import type { User } from "../server/auth";
import type { Group } from "../server/groups";
import { api } from "../routes";
import { request } from "../api-client";

export type Me = { user: User; groups: Group[] };
type State = { me: Me | null; loaded: boolean };

const store = createStore<State>({ me: null, loaded: false });
let pending: Promise<Me | null> | null = null;

async function fetchMe(): Promise<Me | null> {
  const res = await request(api.me);
  return res?.ok ? ((await res.json()) as Me) : null;
}

export function refreshMe() {
  pending = fetchMe().then((me) => {
    store.set({ me, loaded: true });
    return me;
  });
  return pending;
}

export function loadMe() {
  return pending ?? refreshMe();
}

export function useMe() {
  useEffect(() => {
    void loadMe();
  }, []);
  return store.useValue();
}

export function useSenderName(album: ShelfAlbum | null | undefined) {
  const { me } = useMe();
  return album?.source && me && album.source.ownerId !== me.user.id ? album.from : undefined;
}
