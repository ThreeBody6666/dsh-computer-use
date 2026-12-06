# DSH Computer Use

[中文](README.zh-CN.md)

Native Windows Computer Use bundle for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness). It uses the DSH Cordis tool registry directly and does not use MCP. Verified against DSH `0.2.1-rc.5`.

## Compatibility

| dsh line | plugin | notes |
| --- | --- | --- |
| `>= 0.2.0-rc.1 < 0.3.0` | `0.3.x` | this release — configuration through the plugin's own volatile fields |
| `0.1.x` | `0.2.x` | used the removed `dsh-settings` namespaces + a custom settings card; **does not load on dsh 0.2** |

Upgrading from 0.2.x: move `computer-use-vision` / `computer-use-control` values
into the `computer-use-settings` row's `config` (`vision.*` and `enabled`).
The composer on/off pill and the custom settings card are gone with the 0.1.x
client runtime; the master switch is now the `enabled` field of the same form.

## Capabilities

- `computer_screenshot`: captures the virtual desktop and returns a DSH image attachment.
- `computer_click`, `computer_drag`, `computer_scroll`: pointer control using bounded virtual-desktop coordinates.
- `computer_type`, `computer_keypress`: Unicode text and supported keyboard shortcuts sent to the active control.
- `computer_wait`: allows an application to settle before the next observation.
- `computer_observe`: captures the desktop and sends it to a user-selected vision model when the active DSH model cannot inspect images.

Every Computer Use tool asks through DSH's native approval service by default. `CTRL+ALT+DELETE`, empty text, unsupported keys, invalid durations, and coordinates outside the virtual desktop are rejected before input is sent.

## Permissions and approvals

> **If a `computer_*` tool reports `the user rejected tool "computer_screenshot"` without any prompt:** this usually is *not* a real user refusal. When the session runs under `approval: never` (for example a `danger-full-access` preset), approval-required tools are **fail-closed and auto-rejected**, and the error text is misleading. Type `/permission workspace-write` (approval = ask) in the conversation input box to restore the approval prompts.

Two independent gates guard every computer action:

- **Master switch**: the `enabled` field of the `computer-use-settings` entry. When false, all `computer_*` tools are denied with an explicit reason. Volatile, so a change takes effect without a restart.
- **Approval gate**: `tools/pre-execute` returns an `ask` request for every `computer_*` call while `requireApproval` is `true` (the bundled `cordis.patch.yml` keeps it enabled). Turn it off only if you accept running computer actions without confirmation; changing it requires a DSH restart.

## Vision model settings

After installing and restarting DSH, open **Settings > Plugins > Plugin configuration**, then expand the `computer-use-settings` entry. Enter an OpenAI-compatible HTTPS base URL, API key, vision-capable model name, and response-token limit, then enable the model. The API key is declared `role('secret')`, so it is redacted from every client-facing projection and is not included in tool responses.

| Field | Requirement |
| --- | --- |
| `vision.enabled` | Turn this on only after the endpoint, key, and model are configured. |
| `vision.baseURL` | An HTTPS OpenAI-compatible API base URL, such as `https://api.example.com/v1`. |
| `vision.apiKey` | Stored as a write-only DSH secret. Leaving the field blank during an update preserves the existing key. |
| `vision.model` | The vision-capable model identifier accepted by the provider. |
| `vision.maxTokens` | An integer from `64` to `8192`; the default is `1000`. |

`computer_observe` sends the current screenshot only to this configured endpoint. Keep it disabled unless you understand where the visual data will be processed.

### Why this appears in the settings UI

DSH exposes a plugin's volatile configuration as a form keyed by its profile
entry id. The plugin declares its vision fields volatile and registers
`computer-use-vision` as a configurable model provider pointing at that entry,
so the native Models page can read and save it. The `computer-use` tools row is
mounted separately, keeping its runtime dependencies out of the settings path.

## Install

From npm (recommended). `--profile` is required — it selects which DSH profile gets the plugin:

```powershell
dsh plugin --profile web add @crazy_th/dsh-computer-use
```

Replace `web` with the profile you actually use (`tui`, `headless`, ...).

From source (development):

```powershell
pnpm install
pnpm run build
dsh plugin --profile web add link:<path-to-this-checkout>
```

Restart DSH after installation. To inspect the active layer:

```powershell
dsh --profile web --dump-config
```

The bundled `cordis.patch.yml` enables approval and scales screenshots to at most 1600x1200. Override those values in the profile's `cordis.patch.yml` when needed.

### Verify the installation

The composed configuration must contain both `computer-use-settings` and `computer-use`:

```powershell
dsh --profile web --dump-config
```

For the Web profile, start DSH on the default local port and open the page locally:

```powershell
dsh web --port 3082
# Open http://127.0.0.1:3082, then Settings > Plugins > Plugin configuration.
```

If the form is absent, restart DSH after rebuilding or reinstalling the plugin. Do not use a cached page from a different DSH instance or profile.

## Development

```powershell
pnpm test
pnpm run typecheck
pnpm run build
```

The automation driver is Windows-only. It uses `user32.dll` for input and `System.Drawing` for screen capture; it does not install a global hook or run a background process.

## License

MIT
