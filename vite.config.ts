import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// "./" keeps every asset path relative, so the app works at
// https://<user>.github.io/wine-cellar/ without hard-coding the repo name.
export default defineConfig({
  base: "./",
  plugins: [react()],
});
