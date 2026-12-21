import { createEffect, createSignal, onMount, For, Show } from "solid-js";
import { TABS, SHOWCASE_SCREENSHOTS } from "../../data/showcase";
import LaptopMockup from "./LaptopMockup";
import { useShowcaseScrollProgress } from "./useShowcaseScrollProgress";

type TabId = (typeof TABS)[number]["id"];

export default function ShowcaseTabs() {
  const [activeTab, setActiveTab] = createSignal<TabId>("desktop");
  const [activeSubtabs, setActiveSubtabs] = createSignal<Record<TabId, string>>({
    desktop: "wallpaper",
    launcher: "launcher",
    dev: "nitrovim-code",
    npk: "fastfetch",
    settings: "feel",
  });
  const [displayedSrc, setDisplayedSrc] = createSignal(SHOWCASE_SCREENSHOTS[0].src);
  const [loadedSources, setLoadedSources] = createSignal<ReadonlySet<string>>(new Set());
  let sectionRef: HTMLDivElement | undefined;

  const scrollProgress = useShowcaseScrollProgress(() => sectionRef);

  const currentTabObj = () => TABS.find((tab) => tab.id === activeTab());
  const currentSubtabObj = () => {
    const tab = currentTabObj();
    if (!tab) return null;
    const subtabId = activeSubtabs()[tab.id];
    return tab.subtabs.find((subtab) => subtab.id === subtabId) || tab.subtabs[0];
  };

  const markLoaded = (src: string) => {
    setLoadedSources((previous) => {
      if (previous.has(src)) return previous;
      const next = new Set(previous);
      next.add(src);
      return next;
    });
  };

  createEffect(() => {
    const selected = currentSubtabObj();
    if (selected && loadedSources().has(selected.src)) {
      setDisplayedSrc(selected.src);
    }
  });

  const setSubtab = (tabId: TabId, subtabId: string) => {
    setActiveSubtabs((previous) => ({
      ...previous,
      [tabId]: subtabId,
    }));
  };

  onMount(() => {
    const cachedImages = Array.from(
      sectionRef?.querySelectorAll<HTMLImageElement>(".showcase-screen") ?? [],
    );
    setLoadedSources(new Set(
      cachedImages
        .filter((image) => image.complete && image.naturalWidth > 0)
        .map((image) => image.getAttribute("src"))
        .filter((src): src is string => src !== null),
    ));
  });

  return (
    <div ref={sectionRef} class="w-full flex flex-col items-center">
      <div class="relative z-40 flex flex-col min-[920px]:flex-row items-center justify-between w-full gap-4 mb-8">
        <div
          role="tablist"
          aria-label="Nitro OS surfaces"
          class="flex flex-wrap justify-center w-full min-[920px]:w-fit gap-1.5 bg-surface-2/60 p-1.5 rounded-2xl border border-border/80 backdrop-blur-md sm:flex-row sm:rounded-full sm:p-1 sm:gap-1"
        >
          <For each={TABS}>
            {(tab) => (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab() === tab.id}
                onClick={() => setActiveTab(tab.id)}
                class={`w-full sm:w-auto rounded-xl sm:rounded-full px-4 sm:px-5 py-2 text-[13.5px] font-medium tracking-tight text-center transition-all duration-200 cursor-pointer ${
                  activeTab() === tab.id
                    ? "bg-accent text-white font-semibold shadow-sm"
                    : "text-text-muted hover:text-text hover:bg-surface-2/40 sm:hover:bg-transparent"
                }`}
              >
                {tab.label}
              </button>
            )}
          </For>
        </div>

        <Show when={currentTabObj()}>
          {(tab) => (
            <Show when={tab().subtabs.length > 1}>
              <div class="flex items-center gap-1 bg-surface-2/80 p-0.5 rounded-full border border-border">
                <For each={tab().subtabs}>
                  {(subtab) => {
                    const isActive = () => currentSubtabObj()?.id === subtab.id;
                    return (
                      <button
                        type="button"
                        onClick={() => setSubtab(tab().id, subtab.id)}
                        aria-pressed={isActive()}
                        class={`px-3 py-1 rounded-full text-[11.5px] font-medium transition-all duration-200 cursor-pointer ${
                          isActive()
                            ? "bg-accent text-white font-semibold"
                            : "text-text-muted hover:text-text"
                        }`}
                      >
                        {subtab.label}
                      </button>
                    );
                  }}
                </For>
              </div>
            </Show>
          )}
        </Show>
      </div>

      <LaptopMockup
        progress={scrollProgress}
        displayedSrc={displayedSrc}
        onImageLoad={markLoaded}
      />
    </div>
  );
}
