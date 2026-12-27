import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/site/SiteNav";

const REPO = "https://github.com/open-source-code-camp/web-dev-slot-4";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid-bg flex min-h-dvh flex-col max-sm:pb-[calc(3.5rem+env(safe-area-inset-bottom))]">
      <a href="#main" className="btn btn-main absolute top-2 left-2 z-50 not-focus:sr-only">Skip to the content</a>
      <header className="border-b border-line/60 bg-bg-deep/70">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2 sm:px-6">
          <Link href="/" className="flex min-h-11 shrink-0 items-center">
            <Image src="/logo.svg" alt="AlgoBlocks" width={279} height={123} unoptimized loading="eager" className="h-12 w-auto" />
          </Link>
          <SiteNav />
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-16 sm:px-6 sm:pt-10">{children}</main>
      <footer className="border-t border-line bg-bg-deep">
        <p className="mx-auto max-w-6xl px-4 py-6 text-muted sm:px-6">
          Built in the open for Open Source Code Camp 2.0.{" "}
          <a href={REPO} className="text-mint underline underline-offset-4">See the code</a> or{" "}
          <Link href="/make" className="text-mint underline underline-offset-4">make your own level</Link>.
        </p>
      </footer>
    </div>
  );
}
