import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import type { Plugin, PluginContext } from "../api";
import { Extensions } from "../editor/Extensions";
import { ShapeFactory } from "../model/ShapeFactory";
import type { SvgDocument } from "../model/SvgDocument";

const categories = ["shapes", "commands", "decorators", "attributes"] as const;
type Category = typeof categories[number];
type Manifest = { name: string; contributes?: Partial<Record<Category, string[]>> };
type Options = Record<string, unknown>;
type Entry = { module: string; enabled?: boolean; options?: Options };

export class PluginLoader {
  constructor(
    private readonly registry: Extensions,
    private readonly document: () => SvgDocument,
    private readonly report: (error: string) => void = console.error,
  ) {}

  install(manifest: Manifest, plugin: Plugin, options: Options = {}): void {
    const staged = new Extensions();
    const factory = new ShapeFactory(this.registry.shapes);
    const check = (category: Category, name: string) => {
      if (!name || typeof name !== "string") throw new Error("invalid registration name");
      if (this.registry[category].has(name) || staged[category].has(name)) {
        throw new Error(`duplicate registration: ${category}/${name}`);
      }
    };
    const context: PluginContext = {
      document: this.document,
      create: (type, id, args) => factory.make(type, id, args),
      command: command => {
        const name = command.syntax.split(" ", 1)[0];
        check("commands", name);
        if (typeof command.execute !== "function") throw new Error("invalid command");
        staged.commands.set(name, command);
      },
      shape: provider => {
        check("shapes", provider.name);
        if (typeof provider.create !== "function" || typeof provider.restore !== "function") {
          throw new Error("invalid shape provider");
        }
        staged.shapes.set(provider.name, provider);
      },
      decorator: decorator => {
        check("decorators", decorator.name);
        if (typeof decorator.suffix !== "function") throw new Error("invalid decorator");
        staged.decorators.set(decorator.name, decorator);
      },
      attribute: handler => {
        check("attributes", handler.name);
        if (typeof handler.handles !== "function" || typeof handler.apply !== "function") {
          throw new Error("invalid attribute handler");
        }
        staged.attributes.set(handler.name, handler);
      },
    };
    try {
      plugin.activate(context, options);
      const declared = categories.flatMap(key =>
        (manifest.contributes?.[key] ?? []).map(name => `${key}/${name}`)).sort();
      const actual = categories.flatMap(key =>
        [...staged[key].keys()].map(name => `${key}/${name}`)).sort();
      if (JSON.stringify(declared) !== JSON.stringify(actual)) {
        this.report(`error: plugin manifest mismatch: ${manifest.name} (declared: ${declared.join(", ")}, registered: ${actual.join(", ")})`);
        return;
      }
      staged.shapes.forEach((item, key) => this.registry.shapes.set(key, item));
      staged.commands.forEach((item, key) => this.registry.commands.set(key, item));
      staged.attributes.forEach((item, key) => this.registry.attributes.set(key, item));
      staged.decorators.forEach((item, key) => this.registry.decorators.set(key, item));
    } catch (error) {
      const message = this.reason(error);
      this.report(message.startsWith("duplicate registration: ") ? `error: ${message}`
        : `error: plugin failed to activate: ${manifest.name} (${message})`);
    }
  }

  configure(path: string): void {
    const file = resolve(path);
    let entries: Entry[];
    try {
      entries = JSON.parse(readFileSync(file, "utf8")).plugins;
      if (!Array.isArray(entries) || !entries.every(item =>
        item && typeof item.module === "string" && item.module.trim() &&
        (item.enabled === undefined || typeof item.enabled === "boolean") &&
        (item.options === undefined || (item.options && typeof item.options === "object" && !Array.isArray(item.options)))
      )) throw new Error("invalid plugin config");
    } catch {
      this.report("error: invalid plugin config");
      return;
    }
    for (const entry of entries) {
      if (entry.enabled !== false) this.load(file, entry);
    }
  }

  private load(file: string, entry: Entry): void {
    const localRequire = createRequire(file);
    let target: string;
    try {
      target = localRequire.resolve(entry.module);
    } catch {
      this.report(`error: plugin not found: ${entry.module}`);
      return;
    }
    let name = entry.module;
    try {
      let directory = dirname(target);
      while (!existsSync(join(directory, "package.json")) && directory !== dirname(directory)) {
        directory = dirname(directory);
      }
      const manifest: Manifest = JSON.parse(readFileSync(join(directory, "package.json"), "utf8"));
      name = manifest.name ?? name;
      const plugin = localRequire(target).default;
      if (!plugin) {
        this.report(`error: plugin has no default export: ${entry.module}`);
        return;
      }
      this.install(manifest, plugin, entry.options);
    } catch (error) {
      this.report(`error: plugin failed to activate: ${name} (${this.reason(error)})`);
    }
  }

  private reason(error: unknown): string {
    return (error instanceof Error ? error.message : String(error)).replace(/[\r\n]+/g, " ");
  }
}
