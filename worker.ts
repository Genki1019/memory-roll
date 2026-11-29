import handler from "./.open-next/worker.js";
import { purgeExpired } from "./src/lib/server/purge";

export default {
  fetch: handler.fetch,
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(purgeExpired(env).then((n) => console.log("purge", JSON.stringify(n))));
  },
} satisfies ExportedHandler<CloudflareEnv>;
