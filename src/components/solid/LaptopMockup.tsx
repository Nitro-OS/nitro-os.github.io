import { For, type Accessor } from "solid-js";
import { SHOWCASE_SCREENSHOTS } from "../../data/showcase";
import LaptopKeyboard from "./LaptopKeyboard";

const SCREENSHOT_INDEX = new Map(
  SHOWCASE_SCREENSHOTS.map((screenshot, index) => [screenshot.src, index]),
);

interface Props {
  progress: Accessor<number>;
  displayedSrc: Accessor<string>;
  onImageLoad: (src: string) => void;
}

export default function LaptopMockup(props: Props) {
  const angle = () => (-82 * (1 - props.progress())).toFixed(2);
  const brightness = () => (0.35 + 0.65 * props.progress()).toFixed(3);
  const glow = () => props.progress().toFixed(3);

  return (
    <div class="w-full max-w-5xl relative laptop-stage pt-4 pb-12 flex flex-col items-center overflow-visible">
      <div
        aria-hidden="true"
        class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4/5 h-64 bg-accent/15 blur-3xl rounded-full pointer-events-none transition-opacity duration-300"
        style={{ opacity: glow() }}
      />

      <div class="relative w-full laptop-preserve-3d flex flex-col items-center">
        <div
          class="relative w-full laptop-lid z-30 shadow-2xl"
          style={{
            transform: `rotateX(${angle()}deg)`,
            transition: "transform 0.12s cubic-bezier(0.2, 0.8, 0.4, 1)",
          }}
        >
          <div
            class="relative w-full bg-[#0c0f0d] border-[3px] sm:border-4 border-[#252f28] rounded-t-2xl sm:rounded-t-3xl overflow-hidden flex flex-col shadow-2xl p-2 sm:p-3 pb-1.5"
            style={{
              filter: `brightness(${brightness()})`,
              transition: "filter 0.12s ease-out",
            }}
          >
            <div aria-hidden="true" class="relative w-full flex items-center justify-center py-1 sm:py-1.5 shrink-0">
              <div class="flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#070a08] border border-white/[0.04]">
                <div class="w-1 h-1 rounded-full bg-[#020302] border border-white/10" />
                <div class="relative w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#020403] border border-white/20 shadow-inner flex items-center justify-center">
                  <div class="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-[#09111e] border border-[#17253a] flex items-center justify-center">
                    <div class="w-0.5 h-0.5 rounded-full bg-white/40" />
                  </div>
                </div>
                <div class="w-1 h-1 rounded-full bg-[#020302] border border-white/10" />
              </div>
            </div>

            <div class="relative aspect-video w-full shrink-0 bg-black rounded-lg sm:rounded-xl overflow-hidden shadow-inner flex flex-col">
              <div class="relative flex-1 w-full bg-bg overflow-hidden">
                <For each={SHOWCASE_SCREENSHOTS}>
                  {(screenshot, index) => {
                    const isActive = () => props.displayedSrc() === screenshot.src;
                    const offset = () => {
                      const activeIndex = SCREENSHOT_INDEX.get(props.displayedSrc()) ?? index();
                      return Math.sign(index() - activeIndex) * 100;
                    };
                    return (
                      <img
                        src={screenshot.src}
                        alt={screenshot.label}
                        aria-hidden={!isActive()}
                        class="showcase-screen absolute inset-0 h-full w-full object-contain select-none pointer-events-none"
                        style={{ "--screen-offset": `${offset()}%` }}
                        classList={{ "is-active": isActive() }}
                        onLoad={() => props.onImageLoad(screenshot.src)}
                        loading="eager"
                        decoding="async"
                      />
                    );
                  }}
                </For>
              </div>
            </div>

            <div aria-hidden="true" class="relative w-full flex items-center justify-center pt-2 sm:pt-2.5 pb-0.5 shrink-0">
              <div class="flex items-center gap-1.5 opacity-60 hover:opacity-90 transition-opacity select-none">
                <svg
                  viewBox="0 0 500 500"
                  class="w-2.5 h-2.5 sm:w-3 sm:h-3 text-neutral-300 fill-current shrink-0"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path d="M 174.3 78.7 L 168.3 95.0 L 152.7 153.0 L 156.8 164.0 L 170.6 179.0 L 174.4 185.5 L 170.0 184.4 L 152.6 173.8 L 148.6 174.1 L 145.8 177.3 L 110.1 319.4 L 113.9 321.1 L 128.7 313.9 L 131.7 314.5 L 110.1 341.0 L 102.8 353.0 L 75.3 420.0 L 69.7 438.0 L 73.7 436.2 L 100.0 411.0 L 124.0 392.1 L 149.0 377.2 L 180.7 364.7 L 186.3 359.8 L 188.0 353.0 L 188.7 243.0 L 190.6 241.2 L 197.0 247.0 L 267.0 353.0 L 272.2 358.8 L 281.0 363.3 L 305.0 366.4 L 329.0 371.9 L 359.0 383.9 L 390.0 403.8 L 429.2 438.6 L 427.6 431.0 L 397.3 356.0 L 386.2 339.0 L 364.3 313.5 L 365.0 312.3 L 386.5 322.1 L 389.5 322.2 L 391.0 320.5 L 371.8 236.7 L 368.9 234.1 L 364.6 234.4 L 350.1 243.6 L 345.7 244.5 L 362.8 222.0 L 365.4 215.0 L 365.5 209.0 L 345.4 133.0 L 330.3 85.2 L 327.6 84.0 L 324.8 89.0 L 299.0 171.0 L 297.8 287.0 L 297.0 291.8 L 295.2 293.2 L 290.4 288.0 L 220.3 167.0 L 179.4 82.1 L 176.7 78.7 Z" />
                </svg>
                <span class="text-[9px] sm:text-[10px] font-semibold tracking-widest text-neutral-400 font-display uppercase">
                  Nitro<span class="text-neutral-500 font-normal">OS</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        <div aria-hidden="true" class="relative w-3/4 h-2 sm:h-2.5 -mt-1 bg-gradient-to-r from-neutral-900 via-neutral-700 to-neutral-900 rounded-full border border-neutral-800 z-20 shadow-md" />

        <div
          aria-hidden="true"
          class="relative w-[101%] -mt-1 h-44 sm:h-64 md:h-80 laptop-base bg-gradient-to-b from-[#1b211d] via-[#141815] to-[#0c0f0d] border-2 border-[#2b352e] border-t-[3px] border-t-[#171d19] rounded-b-2xl sm:rounded-b-3xl shadow-[0_35px_70px_rgba(0,0,0,0.9),0_0_60px_rgba(41,156,69,0.18)] flex flex-col items-center px-4 sm:px-8 pt-3 sm:pt-5 z-10"
        >
          <LaptopKeyboard />
          <div class="w-28 sm:w-44 md:w-56 h-10 sm:h-16 md:h-20 mt-2 sm:mt-3 bg-white/[0.015] border border-white/[0.06] rounded-lg sm:rounded-xl shadow-inner" />
          <div class="absolute bottom-0 left-1/2 -translate-x-1/2 w-16 sm:w-24 h-1.5 sm:h-2 bg-[#0a0d0b] rounded-t-md border-t border-white/10" />
        </div>
      </div>
    </div>
  );
}
