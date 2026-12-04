import { useMemo } from 'react';
import type { FileTreeEntry } from '../api/types';

interface TreeNode {
  name: string;
  path: string;
  isDir: boolean;
  children: TreeNode[];
}

/** Turns the flat path list returned by /api/preview into a nested tree. */
export function buildTree(entries: FileTreeEntry[]): TreeNode[] {
  const root: TreeNode = { name: '', path: '', isDir: true, children: [] };
  const index = new Map<string, TreeNode>([['', root]]);

  const ensure = (fullPath: string, isDir: boolean): TreeNode => {
    const existing = index.get(fullPath);
    if (existing) {
      if (isDir) existing.isDir = true;
      return existing;
    }
    const slash = fullPath.lastIndexOf('/');
    const parentPath = slash === -1 ? '' : fullPath.slice(0, slash);
    const parent = ensure(parentPath, true);
    const node: TreeNode = { name: fullPath.slice(slash + 1), path: fullPath, isDir, children: [] };
    parent.children.push(node);
    index.set(fullPath, node);
    return node;
  };

  for (const e of entries) {
    const p = e.path.replace(/\\/g, '/').replace(/\/+$/, '');
    if (p) ensure(p, e.type === 'dir');
  }

  const sort = (nodes: TreeNode[]) => {
    nodes.sort((a, b) => (a.isDir === b.isDir ? a.name.localeCompare(b.name) : a.isDir ? -1 : 1));
    nodes.forEach((n) => sort(n.children));
  };
  sort(root.children);
  return root.children;
}

function Node({ node }: { node: TreeNode }) {
  if (!node.isDir) {
    return <li className="tree-file">{node.name}</li>;
  }
  return (
    <li className="tree-dir">
      <details open={node.path.split('/').length < 2}>
        <summary>{node.name}/</summary>
        <ul>
          {node.children.map((c) => (
            <Node key={c.path} node={c} />
          ))}
        </ul>
      </details>
    </li>
  );
}

export function FileTree({ entries }: { entries: FileTreeEntry[] }) {
  const tree = useMemo(() => buildTree(entries), [entries]);
  const fileCount = entries.filter((e) => e.type === 'file').length;
  return (
    <div className="file-tree">
      <p className="muted">共 {fileCount} 個檔案</p>
      <ul aria-label="將建立的檔案">
        {tree.map((n) => (
          <Node key={n.path} node={n} />
        ))}
      </ul>
    </div>
  );
}
