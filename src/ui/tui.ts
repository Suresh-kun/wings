// tui.ts — Hermes-style welcome banner and prompt.

import { builtinTools } from "../tools/builtin.js";

const RESET = "\x1b[0m";
const BOLD = "\x1b[1m";
const rgb = (r: number, g: number, b: number) => `\x1b[38;2;${r};${g};${b}m`;

const GOLD = rgb(255, 215, 0); // #FFD700
const AMBER = rgb(255, 191, 0); // #FFBF00
const BRONZE = rgb(205, 127, 50); // #CD7F32
const DARK_GOLD = rgb(184, 134, 11); // #B8860B
const CREAM = rgb(255, 248, 220); // #FFF8DC

const LOGO = [
  "██╗    ██╗██╗███╗   ██╗ ██████╗ ███████╗",
  "██║    ██║██║████╗  ██║██╔════╝ ██╔════╝",
  "██║ █╗ ██║██║██╔██╗ ██║██║  ███╗███████╗",
  "██║███╗██║██║██║╚██╗██║██║   ██║╚════██║",
  "╚███╔███╔╝██║██║ ╚████║╚██████╔╝███████║",
  " ╚══╝╚══╝ ╚═╝╚═╝  ╚═══╝ ╚═════╝ ╚══════╝",
];

// Caduceus (the winged staff of Hermes) for the welcome panel.
const HERO = [
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⣀⡀⠀⣀⣀⠀⢀⣀⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⢀⣠⣴⣾⣿⣿⣇⠸⣿⣿⠇⣸⣿⣿⣷⣦⣄⡀⠀⠀⠀⠀⠀⠀",
  "⠀⢀⣠⣴⣶⠿⠋⣩⡿⣿⡿⠻⣿⡇⢠⡄⢸⣿⠟⢿⣿⢿⣍⠙⠿⣶⣦⣄⡀⠀",
  "⠀⠀⠉⠉⠁⠶⠟⠋⠀⠉⠀⢀⣈⣁⡈⢁⣈⣁⡀⠀⠉⠀⠙⠻⠶⠈⠉⠉⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣴⣿⡿⠛⢁⡈⠛⢿⣿⣦⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠿⣿⣦⣤⣈⠁⢠⣴⣿⠿⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠉⠻⢿⣿⣦⡉⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠘⢷⣦⣈⠛⠃⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢠⣴⠦⠈⠙⠿⣦⡄⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠸⣿⣤⡈⠁⢤⣿⠇⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠉⠛⠷⠄⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⣀⠑⢶⣄⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣿⠁⢰⡆⠈⡿⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠳⠈⣡⠞⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
];

const HERO_COLORS = [
  BRONZE, BRONZE, AMBER, AMBER, GOLD, GOLD, AMBER, AMBER, BRONZE, BRONZE,
  DARK_GOLD, DARK_GOLD, DARK_GOLD, DARK_GOLD, DARK_GOLD,
];

const logoWidth = Math.max(...LOGO.map((line) => [...line].length));
const heroWidth = Math.max(...HERO.map((line) => [...line].length));
const heroLines = HERO.map((line, row) => `${HERO_COLORS[row] ?? AMBER}${line}${RESET}`);

const mix = (a: number, b: number, t: number) => Math.round(a + (b - a) * t);
const stripAnsi = (text: string) => text.replace(/\x1b\[[0-9;]*m/g, "");
const visibleLength = (text: string) => stripAnsi(text).length;

// Diagonal gold-to-bronze gradient across the WINGS logo.
function paintLogo(line: string, row: number): string {
  const chars = [...line];
  const rowTint = (row / (LOGO.length - 1)) * 0.55;
  const colored = chars.map((char, i) => {
    const t = Math.min(1, rowTint + (i / chars.length) * 0.45);
    return rgb(mix(255, 205, t), mix(226, 127, t), mix(110, 50, t)) + char;
  });
  return colored.join("") + RESET;
}

function padEnd(text: string, width: number): string {
  return text + " ".repeat(Math.max(0, width - visibleLength(text)));
}

function clip(text: string, width: number): string {
  if (width <= 0) return "";
  return text.length <= width ? text : text.slice(0, width - 1) + "…";
}

function wrap(text: string, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line && line.length + 1 + word.length > width) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function rightColumn(session: string, width: number): string[] {
  const header = (title: string) => `${AMBER}${BOLD}✦ ${title}${RESET}`;
  const names = builtinTools.map((tool) => tool.name).join(", ");
  const prefix = "built-in: ";
  const toolLines = wrap(names, Math.max(12, width - prefix.length));

  const lines: string[] = [
    `${AMBER}${BOLD}✦ WINGS AGENT${RESET}`,
    `${CREAM}Send a message to begin.${RESET}`,
    "",
    header("Available Tools"),
  ];
  toolLines.forEach((part, i) => {
    lines.push(
      i === 0
        ? `${DARK_GOLD}${prefix}${RESET}${CREAM}${part}${RESET}`
        : `${" ".repeat(prefix.length)}${CREAM}${part}${RESET}`,
    );
  });
  lines.push("", header("MCP Servers"));
  lines.push(
    process.env.GITHUB_TOKEN
      ? `${CREAM}github${RESET} ${DARK_GOLD}·${RESET} ${GOLD}configured${RESET}`
      : `${DARK_GOLD}not configured${RESET}`,
  );
  lines.push("", header("Commands"));
  lines.push(`${GOLD}/model${RESET}  ${CREAM}switch model${RESET}`);
  lines.push(`${GOLD}/exit${RESET}   ${CREAM}quit${RESET}`);
  lines.push("");
  lines.push(`${DARK_GOLD}session${RESET}  ${CREAM}${clip(session, Math.max(8, width - 9))}${RESET}`);
  lines.push(`${DARK_GOLD}folder ${RESET}  ${CREAM}${clip(process.cwd(), Math.max(8, width - 9))}${RESET}`);
  return lines;
}

function buildPanel(session: string): string[] {
  const cols = process.stdout.columns ?? 100;
  const panelWidth = Math.min(96, Math.max(36, cols - 2));
  const innerWidth = panelWidth - 2;
  const rows: string[] = [];

  // Put the WINGS logo inside the panel, centered at the top.
  if (innerWidth >= logoWidth + 2) {
    const logoIndent = " ".repeat(Math.floor((innerWidth - logoWidth) / 2));
    LOGO.forEach((line, row) => rows.push(logoIndent + paintLogo(line, row)));
    rows.push("");
  }

  if (panelWidth >= 78) {
    const rightWidth = innerWidth - 4 - heroWidth - 3;
    const gap = ` ${DARK_GOLD}│${RESET} `;
    const leftLines = ["", ...heroLines, ""];
    const rightLines = rightColumn(session, rightWidth);
    const height = Math.max(leftLines.length, rightLines.length);

    for (let i = 0; i < height; i++) {
      const left = padEnd(leftLines[i] ?? "", heroWidth);
      const right = padEnd(rightLines[i] ?? "", rightWidth);
      rows.push(`  ${left}${gap}${right}  `);
    }
  } else {
    const contentWidth = innerWidth - 4;
    if (innerWidth >= heroWidth + 2) {
      const indent = " ".repeat(Math.floor((innerWidth - heroWidth) / 2));
      rows.push("");
      for (const line of heroLines) rows.push(indent + line);
      rows.push("");
    }
    for (const line of rightColumn(session, contentWidth)) {
      rows.push(`  ${padEnd(line, contentWidth)}  `);
    }
  }

  const fill = Math.max(0, panelWidth - 18);
  const panel: string[] = [
    `${BRONZE}╭─${RESET} ${AMBER}${BOLD}✦ wings agent${RESET} ${BRONZE}${"─".repeat(fill)}╮${RESET}`,
  ];
  for (const row of rows) {
    const padded = row + " ".repeat(Math.max(0, innerWidth - visibleLength(row)));
    panel.push(`${BRONZE}│${RESET}${padded}${BRONZE}│${RESET}`);
  }
  panel.push(`${BRONZE}╰${"─".repeat(innerWidth)}╯${RESET}`);
  return panel;
}

export const PROMPT = `\n${GOLD}❯ ${RESET}`;

export function banner(session: string) {
  console.clear();

  const cols = process.stdout.columns ?? 100;
  const panel = buildPanel(session);
  const panelWidth = visibleLength(panel[0] ?? "");
  const indent = " ".repeat(Math.max(0, Math.floor((cols - panelWidth) / 2)));

  console.log();
  for (const line of panel) console.log(indent + line);
  console.log();
}
