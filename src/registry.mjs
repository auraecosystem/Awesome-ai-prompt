import { readdir, readFile } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";

const ID = /^[a-z0-9]+([._-][a-z0-9]+)*$/;
const VARIABLE = /^[a-z][a-z0-9_]*$/;

function parseScalar(value) {
  const v = value.trim();
  if (v === "true") return true;
  if (v === "false") return false;
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) return v.slice(1, -1);
  return v;
}

function parseFrontmatter(source, file) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) throw new Error(`${file}: missing YAML frontmatter`);
  const lines = match[1].split(/\r?\n/);
  const metadata = {};
  let activeArray = null;
  let activeObject = null;
  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const item = line.match(/^\s+-\s+(.+)$/);
    if (item && activeArray) {
      if (activeArray === "variables") {
        const pair = item[1].match(/^name:\s*(.+)$/);
        if (pair) { activeObject = { name: parseScalar(pair[1]) }; metadata.variables.push(activeObject); }
        else throw new Error(`${file}: variable entries must start with name`);
      } else metadata[activeArray].push(parseScalar(item[1]));
      continue;
    }
    const nested = line.match(/^\s{2,}(required|description|default):\s*(.*)$/);
    if (nested && activeArray === "variables" && activeObject) {
      activeObject[nested[1]] = nested[1] === "required" ? parseScalar(nested[2]) === true : parseScalar(nested[2]);
      continue;
    }
    const field = line.match(/^([a-zA-Z_][\w-]*):\s*(.*)$/);
    if (!field) throw new Error(`${file}: unsupported frontmatter syntax: ${line}`);
    const [, key, raw] = field;
    if (raw === "") {
      if (["tags", "providers", "variables"].includes(key)) metadata[key] = [], activeArray = key, activeObject = null;
      else metadata[key] = "";
    } else {
      metadata[key] = parseScalar(raw);
      activeArray = null;
      activeObject = null;
    }
  }
  return { metadata, content: match[2].trim() };
}

function validate(metadata, content, file) {
  const required = ["id", "name", "version", "description", "category", "tags", "variables"];
  for (const key of required) if (!(key in metadata)) throw new Error(`${file}: missing required field '${key}'`);
  if (!ID.test(metadata.id)) throw new Error(`${file}: invalid prompt id '${metadata.id}'`);
  if (!/^\d+\.\d+\.\d+$/.test(metadata.version)) throw new Error(`${file}: version must be semantic x.y.z`);
  if (!Array.isArray(metadata.tags) || metadata.tags.some(tag => typeof tag !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(tag))) throw new Error(`${file}: tags must be lowercase kebab-case strings`);
  if (metadata.providers !== undefined && (!Array.isArray(metadata.providers) || metadata.providers.some(provider => typeof provider !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(provider)))) throw new Error(`${file}: providers must be lowercase kebab-case strings`);
  if (!Array.isArray(metadata.variables)) throw new Error(`${file}: variables must be an array`);
  const names = new Set();
  for (const variable of metadata.variables) {
    if (!variable || !VARIABLE.test(variable.name ?? "") || typeof variable.required !== "boolean") throw new Error(`${file}: invalid variable declaration`);
    if (names.has(variable.name)) throw new Error(`${file}: duplicate variable '${variable.name}'`);
    names.add(variable.name);
  }
  if (!content) throw new Error(`${file}: prompt body is empty`);
  return metadata;
}

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const found = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...await walk(path));
    else if (entry.isFile() && entry.name.endsWith(".md")) found.push(path);
  }
  return found;
}

export async function createPromptRegistry(options = {}) {
  const rootDir = resolve(options.rootDir ?? process.env.APS_PROMPTS_DIR ?? new URL("../prompts", import.meta.url).pathname);
  let cache;
  async function load() {
    if (cache && !options.refresh) return cache;
    const files = await walk(rootDir);
    const prompts = [];
    const ids = new Set();
    for (const file of files) {
      const source = await readFile(file, "utf8");
      const parsed = parseFrontmatter(source, relative(rootDir, file));
      const metadata = validate(parsed.metadata, parsed.content, relative(rootDir, file));
      if (ids.has(metadata.id)) throw new Error(`duplicate prompt id '${metadata.id}'`);
      ids.add(metadata.id);
      prompts.push({ ...metadata, providers: metadata.providers ?? ["lmlm"], content: parsed.content, source: relative(rootDir, file).split(sep).join("/") });
    }
    cache = prompts;
    return prompts;
  }
  return {
    async list(filters = {}) {
      const prompts = await load();
      return prompts.filter(prompt =>
        (!filters.category || prompt.category === filters.category) &&
        (!filters.tag || prompt.tags.includes(filters.tag)) &&
        (!filters.provider || prompt.providers.includes(filters.provider)) &&
        (!filters.query || `${prompt.id} ${prompt.name} ${prompt.description} ${prompt.tags.join(" ")}`.toLowerCase().includes(String(filters.query).toLowerCase()))
      ).map(({ content, ...metadata }) => metadata);
    },
    async get(id) {
      if (!ID.test(id)) return null;
      return (await load()).find(prompt => prompt.id === id) ?? null;
    },
    async render(id, values = {}) {
      const prompt = await this.get(id);
      if (!prompt) return null;
      if (!values || typeof values !== "object" || Array.isArray(values)) throw new TypeError("variables must be an object");
      const declared = new Map(prompt.variables.map(variable => [variable.name, variable]));
      for (const key of Object.keys(values)) if (!declared.has(key)) throw new Error(`unknown prompt variable '${key}'`);
      let output = prompt.content;
      for (const [name, variable] of declared) {
        const value = values[name] ?? variable.default;
        if (value !== undefined && typeof value !== "string") throw new TypeError(`prompt variable '${name}' must be a string`);
        if (typeof value === "string" && value.length > 100_000) throw new Error(`prompt variable '${name}' exceeds 100 KB`);
        if ((value === undefined || value === null || value.trim() === "") && variable.required) throw new Error(`missing required prompt variable '${name}'`);
        output = output.replaceAll(`{{${name}}}`, String(value ?? ""));
      }
      const unresolved = output.match(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/);
      if (unresolved) throw new Error(`unresolved template variable '${unresolved[1]}'`);
      return { id: prompt.id, version: prompt.version, text: output };
    },
    async refresh() { cache = undefined; return load(); }
  };
}
