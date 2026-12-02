import { FalProvider } from "./fal";
import { ReplicateProvider } from "./replicate";
import { StubProvider } from "./stub";
import type { MediaProvider } from "./types";

export function createMediaProvider(): MediaProvider {
  const choice = (process.env.MEDIA_PROVIDER ?? "stub").trim().toLowerCase();
  if (choice === "fal") return new FalProvider();
  if (choice === "replicate") return new ReplicateProvider();
  if (choice === "stub" || choice === "") return new StubProvider();
  throw new Error(`Unknown MEDIA_PROVIDER "${choice}". Use stub, fal, or replicate.`);
}

export type { MediaProvider, MediaRequest, MediaResult } from "./types";
