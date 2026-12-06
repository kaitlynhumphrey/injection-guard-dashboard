import { describe, expect, it } from 'vitest';
import { sourceGroup } from './source';

describe('sourceGroup', () => {
  it('groups URLs by host', () => {
    expect(sourceGroup('https://docs.example.com/a/b?x=1', 'web_fetch')).toBe('docs.example.com');
    expect(sourceGroup('http://example.com:8080/', 'web_fetch')).toBe('example.com:8080');
  });

  it('uses the file name for paths and "<tool> arguments" for argument scans', () => {
    expect(sourceGroup('/home/me/notes/todo.md', 'read')).toBe('todo.md');
    expect(sourceGroup(null, 'exec')).toBe('exec arguments');
  });
});
