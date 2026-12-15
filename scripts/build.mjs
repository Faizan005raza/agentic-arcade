import { build } from "vite";
import { mkdir, writeFile } from "node:fs/promises";
await mkdir(".tooling", { recursive: true });
const result = await build({
  configFile: false,
  build: {
    write: false,
    lib: {
      entry: "src/games/snake/session.ts",
      formats: ["es"],
      fileName: "snake",
    },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const chunk = (Array.isArray(result) ? result[0] : result).output.find(
  (item) => item.type === "chunk",
);
import { createHash } from "node:crypto";
const name = `snake-${createHash("sha256").update(chunk.code).digest("hex").slice(0, 12)}.js`;
await build({ define: { __SNAKE_URL__: JSON.stringify(`assets/${name}`) } });
await writeFile(`dist/assets/${name}`, chunk.code);
