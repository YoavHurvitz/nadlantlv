import type { ReactNode } from "react";

import { Header } from "@/components/header";

export default function StudioLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl px-4 py-8">{children}</main>
    </>
  );
}
