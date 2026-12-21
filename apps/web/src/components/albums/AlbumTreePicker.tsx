import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactElement } from 'react';
import type { AlbumTreeNode } from '@tedography/domain';
import { buildAlbumTreeDisplayList } from '../../utilities/albumTree';

interface AlbumTreePickerProps {
  nodes: AlbumTreeNode[];
  // The chosen album's ID; '' means no album.
  value: string;
  onChange: (albumId: string) => void;
  disabled?: boolean;
  id?: string;
}

const fieldButtonStyle: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '8px',
  fontSize: '13px',
  padding: '6px 8px',
  border: '1px solid #c8c8c8',
  borderRadius: '4px',
  backgroundColor: '#fff',
  cursor: 'pointer',
  textAlign: 'left'
};
const panelStyle: CSSProperties = {
  marginTop: '4px',
  border: '1px solid #d8d8d8',
  borderRadius: '8px',
  backgroundColor: '#fbfbfb',
  padding: '8px',
  display: 'grid',
  gap: '6px'
};
const searchStyle: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  fontSize: '13px',
  padding: '6px 8px',
  border: '1px solid #c8c8c8',
  borderRadius: '4px'
};
const listStyle: CSSProperties = { maxHeight: '260px', overflowY: 'auto' };
const rowStyle: CSSProperties = { display: 'flex', alignItems: 'center', gap: '4px', minHeight: '28px' };
const expandStyle: CSSProperties = {
  width: '22px',
  height: '22px',
  flex: 'none',
  border: 'none',
  background: 'none',
  cursor: 'pointer',
  padding: 0,
  fontSize: '12px',
  color: '#555'
};
const itemStyle: CSSProperties = {
  flex: 1,
  minWidth: 0,
  border: 'none',
  borderRadius: '6px',
  background: 'none',
  padding: '4px 8px',
  textAlign: 'left',
  fontSize: '13px',
  cursor: 'pointer',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap'
};
const groupItemStyle: CSSProperties = { ...itemStyle, fontWeight: 600, color: '#333' };
const selectedStyle: CSSProperties = { backgroundColor: '#eef4ff', boxShadow: 'inset 0 0 0 1px #c7dafd' };
const mutedStyle: CSSProperties = { fontSize: '12px', color: '#666', margin: '4px 8px' };

function pathOf(node: AlbumTreeNode, byId: Map<string, AlbumTreeNode>): string {
  const labels: string[] = [];
  const seen = new Set<string>();
  let current: AlbumTreeNode | undefined = node;
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    labels.unshift(current.label);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return labels.join(' / ');
}

function ancestorIds(node: AlbumTreeNode | undefined, byId: Map<string, AlbumTreeNode>): string[] {
  const ids: string[] = [];
  let parentId = node?.parentId ?? null;
  while (parentId && !ids.includes(parentId)) {
    ids.push(parentId);
    parentId = byId.get(parentId)?.parentId ?? null;
  }
  return ids;
}

/**
 * Chooses one album from the album tree, as in the Library sidebar: groups open and
 * close, and typing finds albums by name anywhere in the tree.
 */
export function AlbumTreePicker({ nodes, value, onChange, disabled, id }: AlbumTreePickerProps): ReactElement {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<string[]>([]);
  const selectedRef = useRef<HTMLButtonElement | null>(null);

  const byId = useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes]);
  const selected = value ? byId.get(value) : undefined;
  const treeRows = useMemo(() => buildAlbumTreeDisplayList(nodes, expanded), [nodes, expanded]);
  const matches = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length === 0) return null;
    return nodes
      .filter((node) => node.nodeType === 'Album')
      .map((node) => ({ node, path: pathOf(node, byId) }))
      .filter(({ path }) => words.every((word) => path.toLowerCase().includes(word)))
      .sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true, sensitivity: 'base' }));
  }, [nodes, byId, query]);

  // Opening shows where the chosen album is.
  useEffect(() => {
    if (!open) return;
    setQuery('');
    setExpanded((current) => [...new Set([...current, ...ancestorIds(selected, byId)])]);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (open) selectedRef.current?.scrollIntoView({ block: 'nearest' });
  }, [open, expanded]);

  function choose(albumId: string): void {
    onChange(albumId);
    setOpen(false);
  }

  const toggle = (groupId: string): void =>
    setExpanded((current) => (current.includes(groupId) ? current.filter((x) => x !== groupId) : [...current, groupId]));

  return (
    <div>
      <button
        id={id}
        type="button"
        style={{ ...fieldButtonStyle, ...(disabled ? { opacity: 0.55, cursor: 'not-allowed' } : {}) }}
        disabled={disabled}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {selected ? pathOf(selected, byId) : 'No album'}
        </span>
        <span aria-hidden="true">{open ? '▴' : '▾'}</span>
      </button>

      {open ? (
        <div style={panelStyle}>
          <input
            type="search"
            style={searchStyle}
            value={query}
            placeholder="Find an album"
            aria-label="Find an album"
            autoFocus
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.stopPropagation();
                if (query) setQuery('');
                else setOpen(false);
              } else if (event.key === 'Enter' && matches?.length === 1) {
                event.preventDefault();
                choose(matches[0]!.node.id);
              }
            }}
          />
          <div style={listStyle} role="tree" aria-label="Albums">
            <div style={rowStyle}>
              <span style={expandStyle} />
              <button
                type="button"
                role="treeitem"
                aria-selected={!value}
                style={{ ...itemStyle, fontStyle: 'italic', ...(!value ? selectedStyle : {}) }}
                ref={!value ? selectedRef : undefined}
                onClick={() => choose('')}
              >
                No album
              </button>
            </div>

            {matches ? (
              matches.length === 0 ? (
                <p style={mutedStyle}>No albums match “{query.trim()}”.</p>
              ) : (
                matches.map(({ node, path }) => (
                  <div key={node.id} style={rowStyle}>
                    <span style={expandStyle} />
                    <button
                      type="button"
                      role="treeitem"
                      aria-selected={node.id === value}
                      style={{ ...itemStyle, ...(node.id === value ? selectedStyle : {}) }}
                      title={path}
                      onClick={() => choose(node.id)}
                    >
                      {path}
                    </button>
                  </div>
                ))
              )
            ) : (
              treeRows.map((node) => {
                const isGroup = node.nodeType === 'Group';
                const isOpen = expanded.includes(node.id);
                const isSelected = node.id === value;
                return (
                  <div key={node.id} style={{ ...rowStyle, paddingLeft: `${node.depth * 16}px` }}>
                    {isGroup ? (
                      <button
                        type="button"
                        style={expandStyle}
                        aria-label={isOpen ? `Close ${node.label}` : `Open ${node.label}`}
                        onClick={() => toggle(node.id)}
                      >
                        {isOpen ? '▾' : '▸'}
                      </button>
                    ) : (
                      <span style={expandStyle} />
                    )}
                    <button
                      type="button"
                      role="treeitem"
                      aria-selected={isSelected}
                      aria-expanded={isGroup ? isOpen : undefined}
                      style={{ ...(isGroup ? groupItemStyle : itemStyle), ...(isSelected ? selectedStyle : {}) }}
                      title={pathOf(node, byId)}
                      ref={isSelected ? selectedRef : undefined}
                      // A group only opens or closes; photos go into albums.
                      onClick={() => (isGroup ? toggle(node.id) : choose(node.id))}
                    >
                      {node.label}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
