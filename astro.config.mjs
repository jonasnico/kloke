import { defineConfig } from "astro/config";
import react from "@astrojs/react";

export default defineConfig({
  site: "https://jonasnico.github.io",
  base: "/quizzer",
  integrations: [react()],
});
