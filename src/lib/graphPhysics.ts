import type { GraphEdge, GraphNode } from "./docsGraph";

export interface Point {
  x: number;
  y: number;
}

export type Points = Record<string, Point>;

export const GRAPH_VIEW_WIDTH = 600;
export const GRAPH_VIEW_HEIGHT = 480;
export const GRAPH_CENTER_X = GRAPH_VIEW_WIDTH / 2;
export const GRAPH_CENTER_Y = GRAPH_VIEW_HEIGHT / 2;

export function createInitialGraphPoints(nodes: GraphNode[]): Points {
  const count = Math.max(1, nodes.length);
  return Object.fromEntries(nodes.map((node, index) => {
    const angle = (index * Math.PI * 2) / count;
    return [node.id, {
      x: GRAPH_CENTER_X + Math.cos(angle) * 200,
      y: GRAPH_CENTER_Y + Math.sin(angle) * 170,
    }];
  }));
}

export function clonePoints(points: Points): Points {
  return Object.fromEntries(Object.entries(points).map(([id, point]) => [id, { ...point }]));
}

export function simulateGraph(
  nodes: GraphNode[],
  edges: GraphEdge[],
  points: Points,
  velocity: Points,
  pinned?: string,
): number {
  const forces: Points = Object.fromEntries(nodes.map((node) => [node.id, { x: 0, y: 0 }]));
  const count = nodes.length;

  for (let a = 0; a < count; a++) {
    for (let b = a + 1; b < count; b++) {
      const first = nodes[a].id;
      const second = nodes[b].id;
      const dx = points[first].x - points[second].x;
      const dy = points[first].y - points[second].y;
      const length = Math.max(8, Math.hypot(dx, dy));
      const strength = 2200 / (length * length);
      forces[first].x += (dx / length) * strength;
      forces[first].y += (dy / length) * strength;
      forces[second].x -= (dx / length) * strength;
      forces[second].y -= (dy / length) * strength;
    }
  }

  edges.forEach((edge) => {
    const dx = points[edge.target].x - points[edge.source].x;
    const dy = points[edge.target].y - points[edge.source].y;
    const length = Math.max(1, Math.hypot(dx, dy));
    const strength = (length - 95) * 0.018;
    forces[edge.source].x += (dx / length) * strength;
    forces[edge.source].y += (dy / length) * strength;
    forces[edge.target].x -= (dx / length) * strength;
    forces[edge.target].y -= (dy / length) * strength;
  });

  let energy = 0;
  nodes.forEach((node) => {
    const point = points[node.id];
    const force = forces[node.id];
    const speed = velocity[node.id];
    if (node.id === pinned) {
      speed.x = 0;
      speed.y = 0;
      return;
    }
    force.x += (Math.max(55 - point.x, 0) - Math.max(point.x - (GRAPH_VIEW_WIDTH - 55), 0)) * 0.08;
    force.y += (Math.max(55 - point.y, 0) - Math.max(point.y - (GRAPH_VIEW_HEIGHT - 55), 0)) * 0.08;
    speed.x = (speed.x + force.x + (GRAPH_CENTER_X - point.x) * 0.003) * 0.75;
    speed.y = (speed.y + force.y + (GRAPH_CENTER_Y - point.y) * 0.003) * 0.75;
    point.x += speed.x;
    point.y += speed.y;
    energy += speed.x * speed.x + speed.y * speed.y;
  });

  return energy;
}
