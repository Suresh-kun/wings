// Looks only: colours, logo, prompt and reply frame.
const rgb = (r: number, g: number, b: number) => `\x1b[38;2;${r};${g};${b}m`;
const GOLD = rgb(255, 215, 0);
const AMBER = rgb(255, 191, 0);
const BRONZE = rgb(205, 127, 50);
const CORNSILK = rgb(255, 248, 220);
const RESET = "\x1b[0m";

const LOGO = [
  " ════════════════════╗  ██╗    ██╗██╗███╗   ██╗ ██████╗ ███████╗",
  "   ╚═══════════════╗ ║  ██║    ██║██║████╗  ██║██╔════╝ ██╔════╝",
  "       ╚═════════╗ ║ ║  ██║ █╗ ██║██║██╔██╗ ██║██║  ███╗███████╗",
  "           ╚═══╗ ║ ║ ║  ██║███╗██║██║██║╚██╗██║██║   ██║╚════██║",
  "               ╚═╩═╩═╝  ╚███╔███╔╝██║██║ ╚████║╚██████╔╝███████║",
  "                         ╚══╝╚══╝ ╚═╝╚═╝  ╚═══╝ ╚═════╝ ╚══════╝",
];

const WIDTH = 64;

const rule = (left: string, title: string, right: string) =>
  `${BRONZE}${left}─${GOLD}${title}${BRONZE}${"─".repeat(WIDTH - 3 - title.length)}${right}${RESET}`;

export const PROMPT = `\n${GOLD}❯ ${RESET}`;

export function banner(session: string) {
  console.clear();
  const shades = [GOLD, GOLD, AMBER, AMBER, BRONZE, BRONZE];
  LOGO.forEach((row, i) => console.log(shades[i] + row + RESET));
  console.log("\n" + rule("╭", " wings ", "╮"));
  for (const text of [`session: ${session}`, "/exit to quit"]) {
    console.log(`${BRONZE}│ ${CORNSILK}${text.padEnd(WIDTH - 3)}${BRONZE}│${RESET}`);
  }
  console.log(rule("╰", "", "╯"));
}

// Everything reply() prints goes inside the rounded frame.
export async function frame(reply: () => Promise<unknown>) {
  const real = process.stdout.write;
  const write = (s: string) => real.call(process.stdout, s);
  const edge = `\n${BRONZE}│${CORNSILK} `;
  let col = 0;
  let breaks = 0; // held back so there is no empty line at the end

  write(rule("╭", " ◆ wings ", "╮") + edge);
  process.stdout.write = ((chunk: string | Uint8Array, ...rest: unknown[]) => {
    for (const c of Buffer.from(chunk).toString()) {
      if (c === "\n" || (c === " " && col >= WIDTH - 12)) {
        breaks++;
        col = 0;
      } else if (c !== "\r") {
        for (; breaks; breaks--) write(edge);
        write(c);
        col++;
      }
    }
    (rest.find((r) => typeof r === "function") as (() => void) | undefined)?.();
    return true;
  }) as typeof real;

  try {
    await reply();
  } finally {
    process.stdout.write = real;
    write("\n" + rule("╰", "", "╯") + "\n");
  }
}