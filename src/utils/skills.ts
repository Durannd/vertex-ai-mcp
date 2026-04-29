import * as fs from 'fs/promises';
import * as path from 'path';

export interface EnrichmentData {
  systemInstruction?: string;
  additionalContext?: string;
}

/**
 * Discovers and reads system instructions and relevant skills from the workspace.
 */
export async function discoverWorkspaceContext(
  workspaceRoot: string,
  requestedSkills: string[] = []
): Promise<EnrichmentData> {
  const data: EnrichmentData = {};

  // 1. Read GEMINI.md for system instructions
  try {
    const geminiPath = path.join(workspaceRoot, 'GEMINI.md');
    data.systemInstruction = await fs.readFile(geminiPath, 'utf-8');
  } catch (error) {
    // Optional: could also check root-level docs/ or other conventions
  }

  // 2. Discover requested skills
  if (requestedSkills.length > 0) {
    const skillContexts: string[] = [];
    
    // Potential skill locations
    const skillPaths = [
      path.join(workspaceRoot, '.agents', 'skills'),
      path.join(workspaceRoot, 'skills'),
      path.join(workspaceRoot, '.gemini', 'skills'),
    ];

    for (const skillName of requestedSkills) {
      let found = false;
      for (const basePath of skillPaths) {
        // Try various filenames: skillName.md, skillName/SKILL.md, etc.
        const variations = [
          path.join(basePath, `${skillName}.md`),
          path.join(basePath, skillName, 'SKILL.md'),
          path.join(basePath, skillName, `${skillName}.md`),
        ];

        for (const variant of variations) {
          try {
            const content = await fs.readFile(variant, 'utf-8');
            skillContexts.push(`### Skill: ${skillName}\n${content}`);
            found = true;
            break;
          } catch (e) { /* ignore */ }
        }
        if (found) break;
      }
    }

    if (skillContexts.length > 0) {
      data.additionalContext = `The following specialized skills are available and should be followed:\n\n${skillContexts.join('\n\n')}`;
    }
  }

  return data;
}
