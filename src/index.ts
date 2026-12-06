import type { Context } from '@deepseek-ai/cordis'
import Schema from '@deepseek-ai/schemastery'
import type { VisionSettings } from './vision.js'

export const name = 'computer-use-settings'

/**
 * Vision model configuration, owned by this plugin's profile entry.
 *
 * Every field is `.volatile()` so dsh-settings exposes it as an editable form
 * identified by the profile entry id (see `settingsNs` below) and so a write
 * lands without remounting the plugin. `role('secret')` keeps the API key out
 * of every client-facing projection.
 *
 * The pre-0.2 shape registered two standalone `dsh-settings` namespaces
 * (`computer-use-vision`, `computer-use-control`) through
 * `ctx.settings.register(...)`. That service and `settingsNamespace` no longer
 * exist in dsh >= 0.2, and `declared: false` is no longer part of the
 * configurable-provider entry.
 */
export const Config = Schema.object({
  vision: Schema.object({
    /** Master switch for the `computer_observe` vision route. */
    enabled: Schema.boolean().default(false).volatile(),
    /** OpenAI-compatible base URL; must start with https://. */
    baseURL: Schema.string().default('').volatile(),
    /** API key for the vision endpoint; never echoed back to clients. */
    apiKey: Schema.string().role('secret').default('').volatile(),
    /** Model id sent to the vision endpoint. */
    model: Schema.string().default('').volatile(),
    /** Completion budget for one screenshot description. */
    maxTokens: Schema.number().step(1).min(64).max(8_192).default(1_000).volatile(),
  }).default({}),
  /** Master switch for the `computer_*` tools themselves. */
  enabled: Schema.boolean().default(true).volatile(),
})

/** The vision fields as plain data, read through the volatile references. */
export function readVisionSettings(config: Config): VisionSettings {
  return {
    enabled: config.vision.enabled.get() ?? false,
    baseURL: config.vision.baseURL.get() ?? '',
    apiKey: config.vision.apiKey.get() ?? '',
    model: config.vision.model.get() ?? '',
    maxTokens: config.vision.maxTokens.get() ?? 1_000,
  }
}

/** Read the computer-use master switch (missing => enabled). */
export function readEnabled(config: Config): boolean {
  return config.enabled.get() !== false
}

/**
 * The mounted configuration of the `computer-use-settings` row.
 *
 * The tools row (`./tools`) is a separate plugin row and does not receive this
 * configuration, but both rows come from this package, so they share one module
 * instance: the settings row publishes its config here and the tools row reads
 * it. Only the reference is stored — volatile fields are read through `.get()`
 * on every access, so a settings write stays live without remounting.
 */
let mounted: Config | undefined

/** The live settings configuration, or `undefined` before the settings row mounts. */
export function settingsConfig(): Config | undefined {
  return mounted
}

export function apply(ctx: Context, config: Config): void {
  mounted = config
  ctx.effect(() => () => {
    if (mounted === config) mounted = undefined
  }, 'computer-use-settings: mounted config')
  // A vision model is a configurable model provider, so the settings form that
  // dsh-settings generates for this entry is what the Models page edits. The
  // computer-use tools consume the same values through `readVisionSettings`.
  const settingsNs = ctx.fiber.entry?.options.id ?? 'computer-use-settings'
  ctx.llm.registerConfigurableProviders([{
    provider: 'computer-use-vision',
    displayName: 'Computer Use Vision',
    settingsNs,
    settingsPath: ['vision'],
  }])
}
