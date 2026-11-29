type AppEnv = "local" | "staging";

export function appEnv(): AppEnv | null {
  if (process.env.NEXT_PUBLIC_APP_ENV === "staging") return "staging";
  if (process.env.NODE_ENV === "development") return "local";
  return null;
}
