import { createStore } from "./create-store";

const notice = createStore<{ id: number; message: string } | null>(null);

export function showNotice(message: string) {
  notice.set({ id: Date.now(), message });
}

export function clearNotice() {
  notice.set(null);
}

export const useNotice = notice.useValue;
