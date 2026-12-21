export interface GraphNode {
  id: string;
  title: string;
}

export interface GraphEdge {
  source: string;
  target: string;
}

export interface DocsGraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

const SLUG_PATTERN = /\.mdx?$/;
const LINK_PATTERN = /(?:href=["']|\]\()([/][^\s"')]+)/g;
const DOCS_URL_PATTERN = /^\/docs(?:\/([^?#/]+))?\/?(?:[?#].*)?$/;

function extractLinks(body = ""): string[] {
  const content = body
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`[^`]*`/g, "");
  return Array.from(content.matchAll(LINK_PATTERN), (match) => match[1]);
}

export function buildDocsGraph(
  pages: { id: string; title: string; body?: string; links?: string[] }[],
): DocsGraphData {
  const nodes = pages.map(({ id, title }) => ({ id: id.replace(SLUG_PATTERN, ""), title }));
  const ids = new Set(nodes.map((node) => node.id));
  const edges = new Map<string, GraphEdge>();

  pages.forEach((page) => {
    const source = page.id.replace(SLUG_PATTERN, "");
    const links = [...(page.links || []), ...extractLinks(page.body)];

    links.forEach((href) => {
      const match = href.match(DOCS_URL_PATTERN);
      if (!match) return;
      const target = match[1] || "introduction";
      if (!ids.has(target) || source === target) return;
      const [a, b] = [source, target].sort();
      edges.set(`${a}:${b}`, { source: a, target: b });
    });
  });

  return { nodes, edges: [...edges.values()] };
}
