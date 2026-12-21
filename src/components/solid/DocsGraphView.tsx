import { For, type Accessor, type JSX } from "solid-js";
import type { DocsGraphData, GraphEdge } from "../../lib/docsGraph";
import {
  GRAPH_CENTER_X,
  GRAPH_CENTER_Y,
  GRAPH_VIEW_HEIGHT,
  GRAPH_VIEW_WIDTH,
  type Point,
  type Points,
} from "../../lib/graphPhysics";

interface Props {
  graph: DocsGraphData;
  currentSlug: string;
  large: boolean;
  positions: Accessor<Points>;
  zoom: Accessor<number>;
  pan: Accessor<Point>;
  hovered: Accessor<string | undefined>;
  degrees: Record<string, number>;
  minZoom: number;
  maxZoom: number;
  focus: Accessor<string>;
  connected: (id: string) => boolean;
  edgeConnected: (edge: GraphEdge) => boolean;
  onHover: (id?: string) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
  onWheel: JSX.EventHandler<SVGSVGElement, WheelEvent>;
  onPointerDown: JSX.EventHandler<SVGSVGElement, PointerEvent>;
  onPointerMove: JSX.EventHandler<SVGSVGElement, PointerEvent>;
  onPointerUp: JSX.EventHandler<SVGSVGElement, PointerEvent>;
  onPointerCancel: () => void;
  onClick: JSX.EventHandler<SVGSVGElement, MouseEvent>;
}

export default function DocsGraphView(props: Props) {
  return (
    <div class="docs-graph-view">
      <div class="docs-graph-controls" aria-label="Graph controls">
        <button
          type="button"
          aria-label="Zoom in"
          disabled={props.zoom() >= props.maxZoom}
          onClick={props.onZoomIn}
        >
          +
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          disabled={props.zoom() <= props.minZoom}
          onClick={props.onZoomOut}
        >
          −
        </button>
        <button type="button" aria-label="Reset graph" onClick={props.onReset}>
          ↺
        </button>
      </div>
      <svg
        viewBox={`0 0 ${GRAPH_VIEW_WIDTH} ${GRAPH_VIEW_HEIGHT}`}
        class="docs-graph-canvas"
        aria-label="Documentation connections"
        role="group"
        classList={{ "has-hover": !!props.hovered() }}
        onWheel={props.onWheel}
        onPointerDown={props.onPointerDown}
        onPointerMove={props.onPointerMove}
        onPointerUp={props.onPointerUp}
        onPointerCancel={props.onPointerCancel}
        onClick={props.onClick}
      >
        <g transform={`translate(${GRAPH_CENTER_X} ${GRAPH_CENTER_Y}) scale(${props.zoom()}) translate(${-GRAPH_CENTER_X + props.pan().x} ${-GRAPH_CENTER_Y + props.pan().y})`}>
          <For each={props.graph.edges}>
            {(edge) => (
              <line
                x1={props.positions()[edge.source].x}
                y1={props.positions()[edge.source].y}
                x2={props.positions()[edge.target].x}
                y2={props.positions()[edge.target].y}
                class="docs-graph-edge"
                classList={{ "is-connected": props.edgeConnected(edge) }}
              />
            )}
          </For>
          <For each={props.graph.nodes}>
            {(node) => (
              <g>
                <a
                  href={`/docs/${node.id}`}
                  data-node={node.id}
                  aria-label={node.title}
                  aria-current={node.id === props.currentSlug ? "page" : undefined}
                  onPointerEnter={() => props.onHover(node.id)}
                  onPointerLeave={() => props.onHover(undefined)}
                  onFocus={() => props.onHover(node.id)}
                  onBlur={() => props.onHover(undefined)}
                  class="docs-graph-node"
                  classList={{
                    "is-current": node.id === props.currentSlug,
                    "is-related": props.connected(node.id),
                  }}
                  transform={`translate(${props.positions()[node.id].x} ${props.positions()[node.id].y})`}
                >
                  <title>{node.title}</title>
                  <circle r={7 + Math.min(8, props.degrees[node.id] * 1.5)} />
                  <text
                    y="-18"
                    style={{ "font-size": props.large ? "12px" : "22px" }}
                    text-anchor={
                      props.positions()[node.id].x < 150
                        ? "start"
                        : props.positions()[node.id].x > 450
                          ? "end"
                          : "middle"
                    }
                    classList={{ "show-label": (props.large && props.zoom() >= 1) || node.id === props.focus() }}
                  >
                    {node.title}
                  </text>
                </a>
              </g>
            )}
          </For>
        </g>
      </svg>
      <p class="docs-graph-hint">Drag to explore · Select a page to open</p>
    </div>
  );
}
