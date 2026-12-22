import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Relative base, so the build works from any host or subfolder.
export default defineConfig({ base: "./", plugins: [react()] });
