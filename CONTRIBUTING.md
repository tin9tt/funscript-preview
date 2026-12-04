# Contributing

## Development setup

Use Node.js 18 or later and VS Code 1.85 or later. No runtime dependencies need installation.

Run the extension in an Extension Development Host by pressing F5 in this repository, or use:

```sh
code --extensionDevelopmentPath="$PWD" .
```

Open `example.funscript` in the development host.

## Checks

Use the existing npm scripts:

```sh
npm test
npm run check
```

Tests use Node's built-in test runner. Keep parsing, speed classification, geometry, and preferences independent of VS Code and DOM APIs so their contracts can be tested directly. When changing interaction or rendering, also check the extension manually:

- Open a valid file and confirm the graph and warning colors.
- Toggle wrap and zoom with the toolbar and keyboard/wheel gestures.
- Check zoom and wrap when switching files, splitting editors, and restarting VS Code.
- Edit the JSON and check automatic refresh and invalid-data feedback.

## Packaging

```sh
npm run package
```

This invokes `@vscode/vsce` via `npx` and may download the packaging tool. Install the resulting VSIX in VS Code to test the packaged extension. Do not commit generated VSIX files.

## Changes

Keep the user-facing behavior in [README](README.md) and module contracts in [DesignDoc](DesignDoc.md) consistent with implementation changes. Add or update tests for changes to observable contracts. Keep unrelated behavior changes out of refactoring commits.
