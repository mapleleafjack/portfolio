import { useId, useMemo } from 'react';
import { DIAGRAM_GEOMETRY, layoutArchitectureDiagram } from './architectureDiagramLayout.js';

export default function ArchitectureDiagram({ diagram }) {
  const rawId = useId();
  const markerId = `arch-arrow-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const layout = useMemo(() => layoutArchitectureDiagram(diagram), [diagram]);

  if (layout.nodes.size === 0) return null;
  const { nodeWidth, nodeHeight, columnGap, padding } = DIAGRAM_GEOMETRY;

  return (
    <figure className="arch-diagram">
      <div className="arch-diagram__scroll">
        <svg
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          role="img"
          aria-label={diagram.ariaLabel || diagram.caption || 'System architecture diagram'}
        >
          <defs>
            <marker
              id={markerId}
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" className="arch-diagram__arrow" />
            </marker>
          </defs>

          {layout.columns.map((column, index) => (
            <text
              key={column.label}
              x={padding + index * (nodeWidth + columnGap)}
              y={padding + 12}
              className="arch-diagram__column-label"
            >
              {column.label}
            </text>
          ))}

          {layout.edges.map((edge, index) => (
            <g key={`${edge.from}-${edge.to}-${index}`}>
              <path
                d={edge.path}
                className={`arch-diagram__edge${edge.dashed ? ' arch-diagram__edge--dashed' : ''}`}
                markerEnd={`url(#${markerId})`}
              />
              {edge.label && edge.labelPoint && (
                <text
                  x={edge.labelPoint.x}
                  y={edge.labelPoint.y}
                  dy="-6"
                  textAnchor="middle"
                  className="arch-diagram__edge-label"
                >
                  {edge.label}
                </text>
              )}
            </g>
          ))}

          {[...layout.nodes.values()].map((node) => (
            <g
              key={node.id}
              className={`arch-diagram__node${node.tone === 'accent' ? ' arch-diagram__node--accent' : ''}`}
            >
              <rect x={node.x} y={node.y} width={nodeWidth} height={nodeHeight} rx="10" />
              <text x={node.x + 14} y={node.y + 23} className="arch-diagram__node-title">
                {node.title}
              </text>
              {node.sub && (
                <text x={node.x + 14} y={node.y + 41} className="arch-diagram__node-sub">
                  {node.sub}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
      {diagram.caption && <figcaption className="arch-diagram__caption">{diagram.caption}</figcaption>}
    </figure>
  );
}
