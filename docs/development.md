# Development guide

ZirGozar is a Wails v2 desktop application with a Go backend and a React/TypeScript frontend built by Vite.

## Requirements

- Go 1.25 or newer
- Node.js 22 and npm
- Wails CLI v2.16.0
- On Linux, `build-essential`, `pkg-config`, `libgtk-3-dev`, and `libwebkit2gtk-4.1-dev`
- On Windows, Git Bash and Windows PowerShell (used by the Xray download script to extract ZIP archives)

Install the pinned Wails CLI:

```bash
go install github.com/wailsapp/wails/v2/cmd/wails@v2.16.0
```

Install frontend dependencies and prepare the Xray executable for the build host:

```bash
cd frontend && npm ci
cd ..
bash scripts/download-xray.sh
```

The download script pins Xray Core v26.12.22 and fetches its release asset for a supported build host. ZIP extraction uses `unzip` on Linux/macOS and Windows PowerShell's built-in `Expand-Archive` on Windows. URI-generated VMess and VLESS outbounds must keep the flat settings fields documented by the official [VMess](https://xtls.github.io/en/config/outbounds/vmess.html) and [VLESS](https://xtls.github.io/en/config/outbounds/vless.html) references; the removed `settings.vnext` form is not accepted by this core version. The bundled runtime cache version is kept in sync with the download script. Preparing a missing asset requires network access.

## Development and builds

Regenerate Wails bindings after changing exported methods on `App`:

```bash
wails generate module
```

Run the app in development mode:

```bash
wails dev
```

Build the frontend and desktop application:

```bash
cd frontend && npm run build
cd ..
wails build -tags webkit2_41
```

The Linux tag is not needed on macOS:

```bash
wails build
```

## Checks

```bash
cd frontend && npm run typecheck
cd ..
go test ./...
go vet ./...
```

`npm run build` includes the TypeScript check before creating Vite's production output. The GitHub Actions workflow builds Linux, macOS, and Windows targets.

## Frontend dependency recovery

If npm reports a platform-specific optional Rollup package missing, use the lockfile-based install from the target platform:

```bash
cd frontend
npm ci
```

Do not delete or regenerate `package-lock.json` as a first recovery step; it is the reproducible dependency manifest.
