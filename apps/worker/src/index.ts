import { config as loadEnv } from "dotenv";
import path from "node:path";

import { repoRoot } from "@fj/db";

loadEnv({ path: path.join(repoRoot(), ".env") });

const { startWorker } = await import("./run");
await startWorker();
