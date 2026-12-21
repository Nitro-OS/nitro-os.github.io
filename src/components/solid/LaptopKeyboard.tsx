import { For, Show } from "solid-js";

interface KeyConfig {
  flex: string;
  bg: string;
  isPower?: boolean;
}

interface KeyboardRow {
  height: string;
  keys: KeyConfig[];
}

const MAIN_KEY_BG = "bg-[#161c18]";
const MODIFIER_KEY_BG = "bg-[#141916]";
const SPACE_KEY_BG = "bg-[#171e19]";

const makeKey = (flex: string, bg: string = MAIN_KEY_BG, isPower = false): KeyConfig => ({
  flex,
  bg,
  isPower,
});

const repeatKey = (count: number, key: KeyConfig = makeKey("flex-1")): KeyConfig[] =>
  Array.from({ length: count }, () => ({ ...key }));

const KEYBOARD_ROWS: KeyboardRow[] = [
  {
    height: "h-[14%]",
    keys: [...repeatKey(12, makeKey("flex-1", MODIFIER_KEY_BG)), makeKey("flex-1", MODIFIER_KEY_BG, true)],
  },
  {
    height: "h-[17%]",
    keys: [makeKey("flex-[1.5]"), ...repeatKey(11), makeKey("flex-[1.8]")],
  },
  {
    height: "h-[17%]",
    keys: [makeKey("flex-[1.6]"), ...repeatKey(11), makeKey("flex-[1.5]")],
  },
  {
    height: "h-[17%]",
    keys: [makeKey("flex-[1.9]"), ...repeatKey(10), makeKey("flex-[2.1]")],
  },
  {
    height: "h-[18%]",
    keys: [
      makeKey("flex-[1.3]", MODIFIER_KEY_BG),
      makeKey("flex-1", MODIFIER_KEY_BG),
      makeKey("flex-[1.2]", MODIFIER_KEY_BG),
      makeKey("flex-[6]", SPACE_KEY_BG),
      makeKey("flex-[1.2]", MODIFIER_KEY_BG),
      makeKey("flex-1", MODIFIER_KEY_BG),
      makeKey("flex-[1.5]", MODIFIER_KEY_BG),
    ],
  },
];

export default function LaptopKeyboard() {
  return (
    <div class="w-[92%] h-[56%] bg-[#080b09] rounded-lg border border-[#1e2520] p-1.5 sm:p-2.5 flex flex-col justify-between shadow-inner">
      <For each={KEYBOARD_ROWS}>
        {(row) => (
          <div class={`flex gap-1 ${row.height} w-full`}>
            <For each={row.keys}>
              {(keyConfig) => (
                <div
                  class={`${keyConfig.flex} ${keyConfig.bg} rounded-xs border-b border-[#0a0d0b] relative flex items-center justify-center`}
                >
                  <Show when={keyConfig.isPower}>
                    <span class="w-1 h-1 rounded-full bg-accent shadow-[0_0_3px_#299C45]" />
                  </Show>
                </div>
              )}
            </For>
          </div>
        )}
      </For>
    </div>
  );
}
