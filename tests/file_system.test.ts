import { describe, it, expect, vi } from 'vitest';
import * as fs from 'fs/promises';
import { readDirectoryRecursive } from '../src/utils/file_system.js';
import * as path from 'path';

describe('file_system utilities', () => {
  it('should filter files based on default ignores', async () => {
    // This is a bit hard to test without real files or complex mocks
    // But we can check if it at least runs
    const files = await readDirectoryRecursive('.');
    const hasGit = files.some(f => f.path.includes('.git'));
    expect(hasGit).toBe(false);
  });
});
