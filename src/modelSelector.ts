// Arrow-key model picker. ↑/↓ to move, Enter to select, Esc to cancel.
import { emitKeypressEvents, type Key } from "node:readline";
import ollama from "ollama";
const rgb = (r: number, g: number, b: number) => `\x1b[38;2;${r};${g};${b}m`;
const GOLD = rgb(255, 215, 0);
const BRONZE = rgb(205, 127, 50);
const CORNSILK = rgb(255, 248, 220);
const RESET = "\x1b[0m";
const WIDTH = 64;

export let model = "qwen2.5:3b"; // use your current model here
export const  setModel = (name: string) => { model = name; };
export const listModels = async () =>
  (await ollama.list()).models.map((m) => m.name);

export function selectModel(models: string[], current: string): Promise<string | undefined> {
  if (!models.length) return Promise.resolve(undefined);

  const { stdin, stdout } = process;
  let index = Math.max(0, models.indexOf(current));
  let drawn = 0;

  const rule = (left: string, title: string, right: string) =>
    `${BRONZE}${left}─${GOLD}${title}${BRONZE}${"─".repeat(WIDTH - 3 - title.length)}${right}${RESET}`;

  const draw = () => {
    const rows = models.map((name, i) => {
      const text = `${i === index ? "❯" : " "} ${name}${name === current ? "  (current)" : ""}`;
      const fitted = text.slice(0, WIDTH - 3).padEnd(WIDTH - 3);
      return `${BRONZE}│ ${i === index ? GOLD : CORNSILK}${fitted}${BRONZE}│${RESET}`;
    });
    const lines = [rule("╭", " select model ", "╮"), ...rows, rule("╰", " ↑↓ move · enter select · esc cancel ", "╯")];
    if (drawn) stdout.write(`\x1b[${drawn}A`); // go back up and draw over the old list
    stdout.write(lines.map((l) => `\x1b[2K${l}\n`).join(""));
    drawn = lines.length;
  };

  return new Promise((resolve) => {
    // Set aside the chat prompt's key handlers while the menu is open.
    const saved = stdin.listeners("keypress") as ((...args: unknown[]) => void)[];
    const wasRaw = stdin.isRaw;

    const onKey = (_: string, key: Key) => {
      if (key.name === "up") index = (index - 1 + models.length) % models.length;
      else if (key.name === "down") index = (index + 1) % models.length;
      else if (key.name === "return") return done(models[index]);
      else if (key.name === "escape" || (key.ctrl && key.name === "c")) return done(undefined);
      else return;
      draw();
    };

    const done = (choice?: string) => {
      stdin.removeListener("keypress", onKey);
      saved.forEach((listener) => stdin.on("keypress", listener));
      stdin.setRawMode?.(wasRaw);
      resolve(choice);
    };

    emitKeypressEvents(stdin);
    stdin.removeAllListeners("keypress");
    stdin.on("keypress", onKey);
    stdin.setRawMode?.(true);
    stdin.resume();
    draw();
  });
}