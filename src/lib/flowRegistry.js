import { mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { validateFlowConfig } from './flowSchema.js';
import { PROTECTED_FLOWS } from './protectedFlows.js';

const CONFIG_DIR = path.join(process.cwd(), 'src', 'configs');
const publishableId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class FlowConfigError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function saveFlowConfig(payload) {
  let config;
  try {
    config = validateFlowConfig(payload);
  } catch (error) {
    if (!error.issues) throw error;
    const message = error.issues.map(({ path, message }) => `${path.join('.') || 'configuration'}: ${message}`).join('\n');
    throw new FlowConfigError(400, message);
  }
  const id = config.flowId;
  if (!publishableId.test(id)) throw new FlowConfigError(400, 'Flow ID must use lowercase letters, numbers, and hyphens.');
  mkdirSync(CONFIG_DIR, { recursive: true });
  try {
    writeFileSync(path.join(CONFIG_DIR, `${id}.json`), `${JSON.stringify(config, null, 2)}\n`, { flag: 'wx' });
  } catch (error) {
    if (error.code === 'EEXIST') throw new FlowConfigError(409, `A flow with ID "${id}" already exists.`);
    throw error;
  }
  return id;
}

export function deleteFlowConfig(id) {
  if (!publishableId.test(id)) throw new FlowConfigError(400, 'Invalid flow ID.');
  if (PROTECTED_FLOWS.has(id)) throw new FlowConfigError(403, 'Starter demo flows are protected from deletion.');
  try {
    unlinkSync(path.join(CONFIG_DIR, `${id}.json`));
  } catch (error) {
    if (error.code === 'ENOENT') throw new FlowConfigError(404, 'Flow not found.');
    throw error;
  }
}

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
