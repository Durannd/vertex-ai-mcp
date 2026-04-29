import * as fs from 'fs/promises';
import * as path from 'path';
import ignore from 'ignore';
import * as mime from 'mime-types';

export interface FileData {
  path: string;
  content: string;
}

export interface ImageData {
  path: string;
  mimeType: string;
  base64: string;
}

/**
 * Validates and resolves a path to prevent directory traversal.
 */
export function resolveSafePath(base: string, requested: string): string {
  const resolvedBase = path.resolve(base);
  const resolvedPath = path.resolve(requested);
  
  if (!resolvedPath.startsWith(resolvedBase)) {
    throw new Error(`Path traversal attempt detected: ${requested} is outside of ${base}`);
  }
  return resolvedPath;
}

/**
 * Recursively reads a directory and returns file contents, respecting .gitignore and .mcpignore.
 */
export async function readDirectoryRecursive(
  dirPath: string,
  basePath: string = dirPath,
  additionalIgnore: string[] = []
): Promise<FileData[]> {
  const safeDirPath = path.resolve(dirPath);
  const safeBasePath = path.resolve(basePath);
  
  const ig = ignore();
  
  // Default ignores
  ig.add(['.git', 'node_modules', 'dist', 'package-lock.json', '.env']);
  ig.add(additionalIgnore);

  // Load .gitignore and .mcpignore if they exist
  try {
    const gitignorePath = path.join(basePath, '.gitignore');
    const mcpignorePath = path.join(basePath, '.mcpignore');
    
    const [gitignore, mcpignore] = await Promise.all([
      fs.readFile(gitignorePath, 'utf-8').catch(() => ''),
      fs.readFile(mcpignorePath, 'utf-8').catch(() => '')
    ]);

    if (gitignore) ig.add(gitignore);
    if (mcpignore) ig.add(mcpignore);
  } catch (error) {
    // Ignore errors if files don't exist
  }

  const files: FileData[] = [];
  const entries = await fs.readdir(dirPath, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    const relativePath = path.relative(basePath, fullPath);

    if (ig.ignores(relativePath)) {
      continue;
    }

    if (entry.isDirectory()) {
      const subFiles = await readDirectoryRecursive(fullPath, basePath, additionalIgnore);
      files.push(...subFiles);
    } else if (entry.isFile()) {
      // Check if it's likely a text file
      const mimeType = mime.lookup(fullPath) || '';
      if (isTextFile(entry.name, mimeType)) {
        try {
          const content = await fs.readFile(fullPath, 'utf-8');
          files.push({ path: relativePath, content });
        } catch (error) {
          console.error(`Error reading file ${fullPath}:`, error);
        }
      }
    }
  }

  return files;
}

/**
 * Scans for image files in a directory.
 */
export async function scanImages(dirPath: string): Promise<ImageData[]> {
  const images: ImageData[] = [];
  const entries = await fs.readdir(dirPath, { withFileTypes: true });

  for (const entry of entries) {
    if (entry.isFile()) {
      const fullPath = path.join(dirPath, entry.name);
      const mimeType = mime.lookup(fullPath) || '';

      if (mimeType.startsWith('image/')) {
        try {
          const buffer = await fs.readFile(fullPath);
          images.push({
            path: entry.name,
            mimeType,
            base64: buffer.toString('base64'),
          });
        } catch (error) {
          console.error(`Error reading image ${fullPath}:`, error);
        }
      }
    }
  }

  return images;
}

function isTextFile(filename: string, mimeType: string): boolean {
  const textExtensions = [
    '.ts', '.js', '.tsx', '.jsx', '.json', '.md', '.txt', '.py', '.go', 
    '.java', '.c', '.cpp', '.h', '.hpp', '.rs', '.php', '.rb', '.sh', 
    '.yml', '.yaml', '.xml', '.css', '.html', '.sql', '.prisma'
  ];
  
  if (textExtensions.some(ext => filename.endsWith(ext))) return true;
  if (mimeType.startsWith('text/')) return true;
  if (mimeType === 'application/json') return true;
  if (mimeType === 'application/javascript') return true;
  if (mimeType === 'application/x-typescript') return true;
  
  return false;
}
