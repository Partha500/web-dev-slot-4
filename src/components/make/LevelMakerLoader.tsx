"use client";

import dynamic from "next/dynamic";
import { Loader } from "../ui/Loader";

/** The draft is in the browser's storage, so nothing can be prepared on the server. */
export const LevelMakerLoader = dynamic(() => import("./LevelMaker").then((m) => m.LevelMaker), { ssr: false, loading: () => <Loader text="Unpacking tools…" /> });
