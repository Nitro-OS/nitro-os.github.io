import { createSignal, onMount, onCleanup, Show, type JSX } from "solid-js";
import type { DocsGraphData } from "../../lib/docsGraph";
import {
  clonePoints,
  createInitialGraphPoints,
  GRAPH_VIEW_HEIGHT,
  GRAPH_VIEW_WIDTH,
  simulateGraph,
  type Point,
  type Points,
} from "../../lib/graphPhysics";
import DocsGraphView from "./DocsGraphView";

interface DragState {
  id?: string;
  x: number;
  y: number;
  moved: boolean;
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;
const INITIAL_SIMULATION_STEPS = 160;
const ANIMATION_FRAME_BUDGET = 360;

export default function DocsGraph(props: { graph: DocsGraphData; currentSlug: string }) {
  let dialog!: HTMLDialogElement;
  let expandButton!: HTMLButtonElement;
  let root!: HTMLElement;

  const { nodes, edges } = props.graph;
  const initial = createInitialGraphPoints(nodes);
  const velocity: Points = Object.fromEntries(nodes.map((node) => [node.id, { x: 0, y: 0 }]));
  const degrees: Record<string, number> = Object.fromEntries(nodes.map((node) => [
    node.id,
    edges.filter((edge) => edge.source === node.id || edge.target === node.id).length,
  ]));

  const [expanded, setExpanded] = createSignal(false);
  const [hovered, setHovered] = createSignal<string>();
  const [zoom, setZoom] = createSignal(1);
  const [pan, setPan] = createSignal<Point>({ x: 0, y: 0 });

  for (let step = 0; step < INITIAL_SIMULATION_STEPS; step++) {
    simulateGraph(nodes, edges, initial, velocity);
  }
  const [positions, setPositions] = createSignal(initial);

  let frame = 0;
  let visible = false;
  let inView = false;
  let reducedMotion = false;
  let remaining = 0;
  let drag: DragState | undefined;
  let suppressClick = false;

  const stopAnimation = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  const wake = () => {
    remaining = ANIMATION_FRAME_BUDGET;
    if (frame || !visible || reducedMotion) return;
    let lastTime = 0;
    const tick = (time: number) => {
      if (time - lastTime < 16) {
        frame = requestAnimationFrame(tick);
        return;
      }
      lastTime = time;
      const next = clonePoints(positions());
      const energy = simulateGraph(nodes, edges, next, velocity, drag?.id);
      setPositions(next);
      if (--remaining > 0 && (energy > 0.0005 || drag?.id) && visible) {
        frame = requestAnimationFrame(tick);
      } else {
        frame = 0;
      }
    };
    frame = requestAnimationFrame(tick);
  };

  const syncVisibility = () => {
    visible = inView || expanded();
    if (visible) wake();
    else stopAnimation();
  };

  onMount(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => {
      reducedMotion = preference.matches;
      if (reducedMotion) stopAnimation();
      else wake();
    };
    updateMotion();

    const observer = new IntersectionObserver((entries) => {
      inView = entries.some((entry) => entry.isIntersecting);
      syncVisibility();
    });
    observer.observe(root);
    preference.addEventListener("change", updateMotion);

    const clearDrag = () => {
      drag = undefined;
    };
    window.addEventListener("pointerup", clearDrag);
    window.addEventListener("pointercancel", clearDrag);

    onCleanup(() => {
      observer.disconnect();
      stopAnimation();
      preference.removeEventListener("change", updateMotion);
      window.removeEventListener("pointerup", clearDrag);
      window.removeEventListener("pointercancel", clearDrag);
    });
  });

  const reset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    Object.values(velocity).forEach((speed) => {
      speed.x = 0;
      speed.y = 0;
    });
    setPositions(initial);
    drag = undefined;
    suppressClick = false;
    wake();
  };

  const focus = () => hovered() || props.currentSlug;
  const connected = (id: string) => {
    const active = focus();
    return id === active || edges.some((edge) =>
      (edge.source === active && edge.target === id) ||
      (edge.target === active && edge.source === id));
  };
  const edgeConnected = (edge: typeof edges[number]) =>
    edge.source === focus() || edge.target === focus();
  const handleHover = (id?: string) => setHovered(id);

  const openDialog = () => {
    reset();
    setExpanded(true);
    dialog.showModal();
    syncVisibility();
  };

  const closeDialog = () => {
    setExpanded(false);
    syncVisibility();
    reset();
    expandButton.focus();
  };

  const handleWheel: JSX.EventHandler<SVGSVGElement, WheelEvent> = (event) => {
    if (!expanded() && !event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    setZoom((value) => Math.max(
      MIN_ZOOM,
      Math.min(MAX_ZOOM, value * Math.exp(-event.deltaY * 0.002)),
    ));
  };

  const handlePointerDown: JSX.EventHandler<SVGSVGElement, PointerEvent> = (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    const node = (event.target as Element).closest("[data-node]");
    drag = {
      id: node?.getAttribute("data-node") || undefined,
      x: event.clientX,
      y: event.clientY,
      moved: false,
    };
    suppressClick = false;
    wake();
  };

  const handlePointerMove: JSX.EventHandler<SVGSVGElement, PointerEvent> = (event) => {
    if (!drag) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    drag.moved = true;
    const rect = event.currentTarget.getBoundingClientRect();
    const scale = Math.max(GRAPH_VIEW_WIDTH / rect.width, GRAPH_VIEW_HEIGHT / rect.height) / zoom();
    if (drag.id) {
      const id = drag.id;
      setPositions((previous) => ({
        ...previous,
        [id]: { x: previous[id].x + dx * scale, y: previous[id].y + dy * scale },
      }));
    } else {
      setPan((previous) => ({ x: previous.x + dx * scale, y: previous.y + dy * scale }));
    }
    wake();
    drag.x = event.clientX;
    drag.y = event.clientY;
  };

  const handlePointerUp: JSX.EventHandler<SVGSVGElement, PointerEvent> = (event) => {
    suppressClick = !!drag?.moved;
    drag = undefined;
    wake();
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handlePointerCancel = () => {
    drag = undefined;
    suppressClick = false;
  };

  const handleClick: JSX.EventHandler<SVGSVGElement, MouseEvent> = (event) => {
    if (!suppressClick) return;
    event.preventDefault();
    suppressClick = false;
  };

  const viewProps = {
    graph: props.graph,
    currentSlug: props.currentSlug,
    positions,
    zoom,
    pan,
    hovered,
    degrees,
    minZoom: MIN_ZOOM,
    maxZoom: MAX_ZOOM,
    focus,
    connected,
    edgeConnected,
    onHover: handleHover,
    onZoomIn: () => setZoom((value) => Math.min(MAX_ZOOM, value + 0.25)),
    onZoomOut: () => setZoom((value) => Math.max(MIN_ZOOM, value - 0.25)),
    onReset: reset,
    onWheel: handleWheel,
    onPointerDown: handlePointerDown,
    onPointerMove: handlePointerMove,
    onPointerUp: handlePointerUp,
    onPointerCancel: handlePointerCancel,
    onClick: handleClick,
  };

  return (
    <section ref={root} class="docs-graph" aria-label="Interactive graph">
      <div class="docs-graph-heading">
        <h2>Interactive graph</h2>
        <button
          ref={expandButton}
          type="button"
          aria-label="Expand interactive graph"
          onClick={openDialog}
        >
          ↗
        </button>
      </div>
      <DocsGraphView {...viewProps} large={false} />
      <dialog
        ref={dialog}
        class="docs-graph-dialog"
        onClose={closeDialog}
        onClick={(event) => {
          if (event.target === dialog) dialog.close();
        }}
        aria-label="Interactive documentation graph"
      >
        <div class="docs-graph-heading">
          <h2>Explore the documentation</h2>
          <button type="button" aria-label="Close graph" onClick={() => dialog.close()}>
            ✕
          </button>
        </div>
        <Show when={expanded()}>
          <DocsGraphView {...viewProps} large />
        </Show>
      </dialog>
    </section>
  );
}
