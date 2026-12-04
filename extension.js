const vscode = require('vscode');
const {createWebviewHtml} = require('./webview-html');
const model = require('./media/model');
const VIEW = 'funscriptPreview.graph';
const {createViewPreferences} = require('./view-preferences');

function activate(context) {
  const panels = new Set();
  const readyPanels = new Set();
  const preferences = createViewPreferences(context.globalState);
  const sendPreferences = panel => panel.webview.postMessage({type: 'viewPreferences', ...preferences.get()});
  const updatePreferences = (source, patch) => {
    const changed = preferences.update(patch);
    if (!changed) return;
    for (const panel of readyPanels) {
      if (panel !== source) panel.webview.postMessage({type: 'viewPreferences', ...changed});
    }
  };
  const provider = {
    resolveCustomTextEditor(document, panel) {
      panels.add(panel);
      const webview = panel.webview;
      webview.options = { enableScripts: true, localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'media')] };
      const config = () => {
        const c = vscode.workspace.getConfiguration('funscriptPreview', document.uri);
        return {type: 'config', minimumSpeed: c.get('minimumSpeed', 10), speedLimit: c.get('speedLimit', 400), initialSecondsPerScreen: c.get('initialSecondsPerScreen', 20)};
      };
      const sendDocument = () => {
        try {
          webview.postMessage({type: 'document', actions: model.parse(document.getText())});
        } catch (error) {
          webview.postMessage({type: 'document', error: error.message});
        }
      };
      let ready = false;
      let timer;
      const subscriptions = [
        webview.onDidReceiveMessage(message => {
          if (message.type === 'ready') {
            ready = true; readyPanels.add(panel);
            webview.postMessage(config()); sendPreferences(panel); sendDocument();
          } else if (ready && message.type === 'updateViewPreferences') {
            updatePreferences(panel, message);
          }
        }),
        panel.onDidChangeViewState(event => {
          if (ready && event.webviewPanel.visible) sendPreferences(panel);
        }),
        vscode.workspace.onDidChangeTextDocument(event => {
          if (event.document.uri.toString() !== document.uri.toString() || !ready) return;
          clearTimeout(timer); timer = setTimeout(sendDocument, 100);
        }),
        vscode.workspace.onDidChangeConfiguration(event => {
          if (ready && event.affectsConfiguration('funscriptPreview', document.uri)) webview.postMessage(config());
        })
      ];
      panel.onDidDispose(() => { clearTimeout(timer); panels.delete(panel); readyPanels.delete(panel); subscriptions.forEach(s => s.dispose()); });
      webview.html = createWebviewHtml(webview, context.extensionUri);
    }
  };
  context.subscriptions.push(vscode.window.registerCustomEditorProvider(VIEW, provider, {supportsMultipleEditorsPerDocument: true, webviewOptions: {retainContextWhenHidden: false}}));
  context.subscriptions.push(vscode.commands.registerCommand('funscriptPreview.toggleWrap', () => {
    for (const panel of panels) if (panel.active) { panel.webview.postMessage({type: 'toggleWrap'}); break; }
  }));
}
module.exports = {activate};
