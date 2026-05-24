import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: { index: "src/index.ts", schema: "src/schema/index.ts" },
    format: ["esm", "cjs"],
    dts: true,
    sourcemap: true,
    clean: true,
    splitting: false,
    treeshake: true,
  },
  {
    entry: { "cli/index": "src/cli/index.ts" },
    format: ["esm"],
    dts: false,
    sourcemap: true,
    splitting: false,
    treeshake: true,
    banner: { js: "#!/usr/bin/env node" },
    outExtension: () => ({ js: ".mjs" }),
    noExternal: [/.*/],
  },
]);
