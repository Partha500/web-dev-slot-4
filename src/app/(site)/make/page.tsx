import type { Metadata } from "next";
import { LevelMakerLoader } from "@/components/make/LevelMakerLoader";
import { getLevel, getPacks } from "@/levels/load";

export const metadata: Metadata = { title: "Make a level", description: "Build your own algorithm puzzle from blocks, and check that it can be solved." };

export default function MakePage() {
  const packs = getPacks();
  // One example of each pack is enough to start from. Answers never leave the server.
  const examples = packs.map((p) => ({ pack: p.title, level: getLevel(p.levels[0].slug)! }));
  return (
    <>
      <h1 className="font-pixel text-4xl sm:text-5xl">Make a level</h1>
      <p className="mt-3 mb-6 max-w-[60ch] leading-relaxed text-muted">Set up a scene, solve it yourself with blocks, and write down what players should learn from it. You get a file that is ready for the game. Your draft stays in this browser.</p>
      <LevelMakerLoader examples={examples} taken={packs.flatMap((p) => p.levels.map((l) => l.slug))} />
    </>
  );
}
