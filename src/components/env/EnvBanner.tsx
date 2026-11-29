import { appEnv } from "@/lib/app-env";
import styles from "./env-banner.module.css";

export function EnvBanner() {
  const env = appEnv();
  if (!env) return null;
  return (
    <div className={styles.banner} data-env={env} aria-hidden="true">
      <span className={styles.label}>{env.toUpperCase()}</span>
    </div>
  );
}
