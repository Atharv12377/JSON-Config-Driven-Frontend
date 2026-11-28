import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { validateFlowConfig } from './flowSchema.js';

const CONFIG_DIR = path.join(process.cwd(), 'src', 'configs');

/**
 * Load and validate every JSON flow configuration from src/configs.
 * The filename (without .json) is the public URL slug, for example
 * src/configs/railway-booking.json -> /flow/railway-booking.
 */
export function getFlowConfigs() {
  let filenames;
  try {
    filenames = readdirSync(CONFIG_DIR).filter((name) => name.endsWith('.json')).sort();
  } catch (error) {
    throw new Error(`Unable to read booking configurations from ${CONFIG_DIR}: ${error.message}`);
  }

  return filenames.map((filename) => {
    const filePath = path.join(CONFIG_DIR, filename);
    const id = path.basename(filename, '.json');

    try {
      const rawConfig = JSON.parse(readFileSync(filePath, 'utf8'));
      const config = validateFlowConfig(rawConfig);
      return { id, config };
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new Error(`Invalid booking configuration "${filename}": ${detail}`);
    }
  });
}

export function getFlowConfigById(flowId) {
  // Only allow a simple filename slug; never accept paths from the URL.
  if (!/^[a-zA-Z0-9_-]+$/.test(flowId)) return null;
  const filename = `${flowId}.json`;
  const filePath = path.join(CONFIG_DIR, filename);

  try {
    const rawConfig = JSON.parse(readFileSync(filePath, 'utf8'));
    const config = validateFlowConfig(rawConfig);
    return { id: flowId, config };
  } catch (error) {
    if (error && error.code === 'ENOENT') return null;
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Unable to load booking configuration "${filename}": ${detail}`);
  }
}
