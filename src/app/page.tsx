import { redirect } from "next/navigation";
import { Shelf } from "@/components/shelf/Shelf";
import { currentUser } from "@/lib/server/auth";
import { routes } from "@/lib/routes";

export default async function Home() {
  if (!(await currentUser())) redirect(routes.login(routes.shelf));
  return (
    <main>
      <Shelf />
    </main>
  );
}
