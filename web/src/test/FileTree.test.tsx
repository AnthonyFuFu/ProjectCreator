import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FileTree, buildTree } from '../components/FileTree';

describe('buildTree', () => {
  it('nests flat paths, creating implicit directories and sorting dirs first', () => {
    const tree = buildTree([
      { path: 'README.md', type: 'file' },
      { path: 'backend/src/Main.java', type: 'file' },
      { path: 'backend/pom.xml', type: 'file' },
    ]);
    expect(tree.map((n) => n.name)).toEqual(['backend', 'README.md']);
    const backend = tree[0];
    expect(backend.isDir).toBe(true);
    expect(backend.children.map((n) => n.name)).toEqual(['src', 'pom.xml']);
    expect(backend.children[0].children[0].path).toBe('backend/src/Main.java');
  });

  it('normalizes Windows separators', () => {
    const tree = buildTree([{ path: 'a\\b.txt', type: 'file' }]);
    expect(tree[0].name).toBe('a');
    expect(tree[0].children[0].name).toBe('b.txt');
  });
});

describe('<FileTree>', () => {
  it('shows the file count and file names', () => {
    render(
      <FileTree
        entries={[
          { path: 'AGENTS.md', type: 'file' },
          { path: 'docs', type: 'dir' },
          { path: 'docs/architecture.md', type: 'file' },
        ]}
      />
    );
    expect(screen.getByText('共 2 個檔案')).toBeInTheDocument();
    expect(screen.getByText('AGENTS.md')).toBeInTheDocument();
    expect(screen.getByText('architecture.md')).toBeInTheDocument();
  });
});
