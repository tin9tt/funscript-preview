const crypto = require('node:crypto');
const vscode = require('vscode');

function createWebviewHtml(webview, extensionUri) {
  const nonce = crypto.randomBytes(18).toString('base64');
  const uri = name => webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, 'media', name));
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource}; script-src 'nonce-${nonce}';"><link rel="stylesheet" href="${uri('preview.css')}"><title>Funscript Preview</title></head><body>
  <header><div class="toolbar"><button id="wrap" type="button" aria-pressed="false" title="Toggle Wrap (Alt/Option+Z)">Wrap: Off</button><button id="out" type="button" aria-label="Zoom out">−</button><button id="in" type="button" aria-label="Zoom in">+</button><button id="reset" type="button">Reset zoom</button><span id="scale"></span><span id="stats"></span></div><div class="legend"><span>Speed (pos/s)</span><span class="zero-line"></span><span>0</span><span class="red-line"></span><span id="under"></span><span id="minimum"></span><span class="gradient"></span><span id="limit"></span><span class="red-line"></span><span id="over"></span></div></header>
  <main id="stage"><div id="viewport" tabindex="0" aria-label="Funscript timeline"><div id="spacer"></div></div><canvas id="canvas" aria-hidden="true"></canvas><div id="notice" role="status">Loading…</div></main>
  <footer>Alt/Option+Z: wrap · Shift+wheel: move · Cmd/Ctrl+wheel: zoom</footer>
  <script nonce="${nonce}" src="${uri('model.js')}"></script><script nonce="${nonce}" src="${uri('layout.js')}"></script><script nonce="${nonce}" src="${uri('renderer.js')}"></script><script nonce="${nonce}" src="${uri('preview.js')}"></script></body></html>`;
}

module.exports = {createWebviewHtml};
