export interface GraphNode { id: string; title: string }
export interface GraphEdge { source: string; target: string }
export interface DocsGraph { nodes: GraphNode[]; edges: GraphEdge[] }

/** Only link existing pages; each undirected relationship appears once. */
export function buildDocsGraph(pages: { id: string; title: string; body?: string; links?: string[] }[]): DocsGraph {
  const nodes = pages.map(({ id, title }) => ({ id: id.replace(/\.mdx?$/, ''), title }));
  const ids = new Set(nodes.map(node => node.id));
  const edges = new Map<string, GraphEdge>();
  pages.forEach(page => {
    const source = page.id.replace(/\.mdx?$/, '');
    const body = (page.body || '').replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
    const links = [...(page.links || []), ...Array.from(body.matchAll(/(?:href=["']|\]\()([/][^\s"')]+)/g), match => match[1])];
    links.forEach(href => {
      const match = href.match(/^\/docs(?:\/([^?#/]+))?\/?(?:[?#].*)?$/);
      if (!match) return;
      const target = match[1] || 'introduction';
      if (!ids.has(target) || source === target) return;
      const [a, b] = [source, target].sort();
      edges.set(`${a}:${b}`, { source: a, target: b });
    });
  });
  return { nodes, edges: [...edges.values()] };
}
