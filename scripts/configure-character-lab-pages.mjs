import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { apiUrl } from '../character-lab/ai-config.js';

const releaseDir = process.argv[2];
if (!releaseDir) throw new Error('Pass the Pages staging directory.');
const config = { apiUrl: apiUrl(process.env.CHARACTER_LAB_API_URL ?? '') };
await writeFile(join(releaseDir, 'character-lab', 'ai-deployment.json'), JSON.stringify(config) + '\n');
