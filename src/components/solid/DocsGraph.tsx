import { createSignal, onMount, onCleanup, For, Show } from 'solid-js';
import type { DocsGraph as GraphData } from '../../lib/docsGraph';

export default function DocsGraph(props: { graph: GraphData; currentSlug: string }) {
  let dialog!: HTMLDialogElement;
  let expandButton!: HTMLButtonElement;
  const [expanded, setExpanded] = createSignal(false);
  const [hovered, setHovered] = createSignal<string>();
  const [zoom, setZoom] = createSignal(1);
  const [pan, setPan] = createSignal({ x: 0, y: 0 });
  const count = props.graph.nodes.length;
  const initial = Object.fromEntries(props.graph.nodes.map((node, index) => {
    const angle = index * Math.PI * 2 / count;
    return [node.id, { x: 300 + Math.cos(angle) * 200, y: 240 + Math.sin(angle) * 170 }];
  }));
  type Point = { x: number; y: number };
  const velocity: Record<string, Point> = Object.fromEntries(props.graph.nodes.map(node => [node.id, { x: 0, y: 0 }]));
  function simulate(points: Record<string, Point>, pinned?: string) {
    const forces = Object.fromEntries(props.graph.nodes.map(node => [node.id, { x: 0, y: 0 }]));
    for (let a = 0; a < count; a++) for (let b = a + 1; b < count; b++) {
      const first = props.graph.nodes[a].id, second = props.graph.nodes[b].id;
      const dx = points[first].x - points[second].x, dy = points[first].y - points[second].y;
      const length = Math.max(8, Math.hypot(dx, dy));
      const strength = 2200 / (length * length);
      forces[first].x += dx / length * strength; forces[first].y += dy / length * strength;
      forces[second].x -= dx / length * strength; forces[second].y -= dy / length * strength;
    }
    props.graph.edges.forEach(edge => {
      const dx = points[edge.target].x - points[edge.source].x;
      const dy = points[edge.target].y - points[edge.source].y;
      const length = Math.max(1, Math.hypot(dx, dy));
      const strength = (length - 95) * 0.018;
      forces[edge.source].x += dx / length * strength; forces[edge.source].y += dy / length * strength;
      forces[edge.target].x -= dx / length * strength; forces[edge.target].y -= dy / length * strength;
    });
    let energy = 0;
    props.graph.nodes.forEach(node => {
      const point = points[node.id], force = forces[node.id], speed = velocity[node.id];
      if (node.id === pinned) { speed.x = 0; speed.y = 0; return; }
      force.x += (Math.max(55 - point.x, 0) - Math.max(point.x - 545, 0)) * 0.08;
      force.y += (Math.max(55 - point.y, 0) - Math.max(point.y - 425, 0)) * 0.08;
      speed.x = (speed.x + force.x + (300 - point.x) * 0.003) * 0.75;
      speed.y = (speed.y + force.y + (240 - point.y) * 0.003) * 0.75;
      point.x += speed.x; point.y += speed.y;
      energy += speed.x * speed.x + speed.y * speed.y;
    });
    return energy;
  }
  for (let step = 0; step < 160; step++) simulate(initial);
  const [positions, setPositions] = createSignal(initial);
  let frame = 0;
  let visible = false;
  let reducedMotion = false;
  let root!: HTMLElement;
  let remaining = 0;
  const wake = () => {
    remaining = 360;
    if (frame || !visible || reducedMotion) return;
    let lastTime = 0;
    const tick = (time: number) => {
      if (time - lastTime < 16) { frame = requestAnimationFrame(tick); return; }
      lastTime = time;
      const next = Object.fromEntries(Object.entries(positions()).map(([id, point]) => [id, { ...point }]));
      const energy = simulate(next, drag?.id);
      setPositions(next);
      if (--remaining > 0 && (energy > 0.0005 || drag?.id) && visible) frame = requestAnimationFrame(tick);
      else frame = 0;
    };
    frame = requestAnimationFrame(tick);
  };
  onMount(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => {
      reducedMotion = preference.matches;
      if (reducedMotion) { cancelAnimationFrame(frame); frame = 0; }
      else wake();
    };
    updateMotion();
    const observer = new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting) || expanded();
      if (visible) wake();
      else { cancelAnimationFrame(frame); frame = 0; }
    });
    observer.observe(root);
    preference.addEventListener('change', updateMotion);
    onCleanup(() => { observer.disconnect(); cancelAnimationFrame(frame); preference.removeEventListener('change', updateMotion); });
  });
  const reset = () => {
    setZoom(1); setPan({ x: 0, y: 0 });
    Object.values(velocity).forEach(speed => { speed.x = 0; speed.y = 0; });
    setPositions(initial); wake();
  };
  const degree = (id: string) => props.graph.edges.filter(edge => edge.source === id || edge.target === id).length;
  const focus = () => hovered() || props.currentSlug;
  const connected = (id: string) => id === focus() || props.graph.edges.some(edge =>
    (edge.source === focus() && edge.target === id) || (edge.target === focus() && edge.source === id));
  let drag: { id?: string; x: number; y: number; moved: boolean } | undefined;
  let suppressClick = false;
  const graph = (large: boolean) => (
    <div class="docs-graph-view">
      <div class="docs-graph-controls" aria-label="Graph controls">
        <button type="button" aria-label="Zoom in" onClick={() => setZoom(value => Math.min(3, value + 0.25))}>+</button>
        <button type="button" aria-label="Zoom out" onClick={() => setZoom(value => Math.max(0.5, value - 0.25))}>−</button>
        <button type="button" aria-label="Reset graph" onClick={reset}>↺</button>
      </div>
      <svg viewBox="0 0 600 480" class="docs-graph-canvas" aria-label="Documentation connections" role="group" classList={{ "has-hover": !!hovered() }}
        onWheel={event => {
          event.preventDefault();
          setZoom(value => Math.max(0.5, Math.min(3, value * Math.exp(-event.deltaY * 0.002))));
        }}
        onPointerDown={event => {
          if (event.button !== 0) return;
          const node = (event.target as Element).closest('[data-node]');
          drag = { id: node?.getAttribute('data-node') || undefined, x: event.clientX, y: event.clientY, moved: false };
          suppressClick = false;
          wake();
        }}
        onPointerMove={event => {
          if (!drag) return;
          const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
          if (!drag.moved && Math.hypot(dx, dy) < 4) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.moved = true;
          const rect = event.currentTarget.getBoundingClientRect();
          const scale = Math.max(600 / rect.width, 480 / rect.height) / zoom();
          if (drag.id) {
            const id = drag.id;
            setPositions(previous => ({ ...previous, [id]: { x: previous[id].x + dx * scale, y: previous[id].y + dy * scale } }));
          } else setPan(previous => ({ x: previous.x + dx * scale, y: previous.y + dy * scale }));
          wake();
          drag.x = event.clientX; drag.y = event.clientY;
        }}
        onPointerUp={event => {
          suppressClick = !!drag?.moved; drag = undefined; wake();
          if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
        }}
        onPointerCancel={() => { drag = undefined; suppressClick = true; }}
        onClick={event => { if (suppressClick) { event.preventDefault(); suppressClick = false; } }}>
        <g transform={`translate(300 240) scale(${zoom()}) translate(${-300 + pan().x} ${-240 + pan().y})`}>
          <For each={props.graph.edges}>{edge => <line
            x1={positions()[edge.source].x} y1={positions()[edge.source].y}
            x2={positions()[edge.target].x} y2={positions()[edge.target].y}
            class="docs-graph-edge" classList={{ 'is-connected': edge.source === focus() || edge.target === focus() }} />}</For>
          <For each={props.graph.nodes}>{node => <g><a href={`/docs/${node.id}`} data-node={node.id}
            aria-label={node.title} aria-current={node.id === props.currentSlug ? 'page' : undefined}
            onPointerEnter={() => setHovered(node.id)} onPointerLeave={() => setHovered(undefined)}
            onFocus={() => setHovered(node.id)} onBlur={() => setHovered(undefined)}
            class="docs-graph-node" classList={{ 'is-current': node.id === props.currentSlug, 'is-related': connected(node.id) }}
            transform={`translate(${positions()[node.id].x} ${positions()[node.id].y})`}>
            <title>{node.title}</title>
            <circle r={7 + Math.min(8, degree(node.id) * 1.5)} />
            <text y="-18" style={{ "font-size": large ? "12px" : "22px" }} text-anchor={positions()[node.id].x < 150 ? "start" : positions()[node.id].x > 450 ? "end" : "middle"} classList={{ 'show-label': large && zoom() >= 1 || node.id === focus() }}>{node.title}</text>
          </a></g>}</For>
        </g>
      </svg>
      <p class="docs-graph-hint">Drag to explore · Select a page to open</p>
    </div>
  );
  return <section ref={root} class="docs-graph" aria-label="Interactive graph">
    <div class="docs-graph-heading"><h2>Interactive graph</h2>
      <button ref={expandButton} type="button" aria-label="Expand interactive graph" onClick={() => { reset(); setExpanded(true); dialog.showModal(); }}>↗</button>
    </div>
    {graph(false)}
    <dialog ref={dialog} class="docs-graph-dialog" onClose={() => { setExpanded(false); reset(); expandButton.focus(); }}
      onClick={event => { if (event.target === dialog) dialog.close(); }} aria-label="Interactive documentation graph">
      <div class="docs-graph-heading"><h2>Explore the documentation</h2><button type="button" aria-label="Close graph" onClick={() => dialog.close()}>✕</button></div>
      <Show when={expanded()}>{graph(true)}</Show>
    </dialog>
  </section>;
}
