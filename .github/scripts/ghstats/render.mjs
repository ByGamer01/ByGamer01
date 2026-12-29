// Renders the ghstats.dev card here: the hosted service shares one API quota and is often down.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { fetchGitHubStats, renderCard, resolveTheme } from "./ghstats.mjs";

const COLORS = {
  light: { bg: "ffffff", text: "59636e", title_color: "1f2328", icon_color: "8A3FFC", border_color: "d1d9e0" },
  dark: { bg: "0d1117", text: "9198a1", title_color: "f0f6fc", icon_color: "A371F7", border_color: "3d444d" },
};
const options = {
  theme: "default",
  custom_title: "GitHub stats",
  hide: ["hours", "trend", "avg"], // leaves the card as tall as the monthly chart next to it
  hide_border: false,
  hide_title: false,
  show_icons: true,
  show_ring: true,
  show_emoji: false,
  border_radius: 8,
  size: "default",
  compact_count: 6,
};

const stats = await fetchGitHubStats(process.env.STATS_USER);
for (const [mode, colors] of Object.entries(COLORS)) {
  writeFileSync(join(process.env.OUT_DIR, `ghstats-${mode}.svg`), renderCard(stats, resolveTheme("default", colors), options));
}
