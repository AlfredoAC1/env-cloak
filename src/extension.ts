import * as vscode from 'vscode';
import { COPY_VALUE_COMMAND, EnvCodeLensProvider } from './codeLensProvider';
import { EnvDecorator, isEnvFile } from './decorator';

const TOGGLE_MASK_COMMAND = 'env-cloak.toggleMask';
const IS_ENV_FILE_CONTEXT = 'envCloak.isEnvFile';

function updateEditorContext(editor: vscode.TextEditor | undefined): void {
  const isEnv = Boolean(editor && isEnvFile(editor.document));
  void vscode.commands.executeCommand('setContext', IS_ENV_FILE_CONTEXT, isEnv);
}

export function activate(context: vscode.ExtensionContext): void {
  const decorator = new EnvDecorator();
  const codeLensProvider = new EnvCodeLensProvider();

  const toggleMaskDisposable = vscode.commands.registerCommand(TOGGLE_MASK_COMMAND, () => {
    const isNowMasked = decorator.toggle();
    const statusMessage = isNowMasked
      ? '$(eye-closed) Env Cloak: valores ocultos'
      : '$(eye) Env Cloak: valores visibles';
    vscode.window.setStatusBarMessage(statusMessage, 2500);
  });

  const copyValueDisposable = vscode.commands.registerCommand(
    COPY_VALUE_COMMAND,
    async (key: string, value: string) => {
      if (typeof value !== 'string') {
        return;
      }

      await vscode.env.clipboard.writeText(value);
      vscode.window.setStatusBarMessage(
        `$(check) Valor de ${key} copiado al portapapeles`,
        2500
      );
    }
  );

  const codeLensRegistration = vscode.languages.registerCodeLensProvider(
    { pattern: '**/.env*' },
    codeLensProvider
  );

  const activeEditorListener = vscode.window.onDidChangeActiveTextEditor((editor) => {
    updateEditorContext(editor);
    if (editor) {
      decorator.updateEditor(editor);
    }
  });

  const visibleEditorsListener = vscode.window.onDidChangeVisibleTextEditors((editors) => {
    for (const editor of editors) {
      decorator.updateEditor(editor);
    }
  });

  const openDocumentListener = vscode.workspace.onDidOpenTextDocument((document) => {
    if (isEnvFile(document)) {
      decorator.updateVisibleEditors();
      codeLensProvider.refresh();
    }
  });

  const changeDocumentListener = vscode.workspace.onDidChangeTextDocument((event) => {
    if (isEnvFile(event.document)) {
      decorator.updateDocument(event.document);
      codeLensProvider.refresh();
    }
  });

  context.subscriptions.push(
    decorator,
    codeLensProvider,
    toggleMaskDisposable,
    copyValueDisposable,
    codeLensRegistration,
    activeEditorListener,
    visibleEditorsListener,
    openDocumentListener,
    changeDocumentListener
  );

  updateEditorContext(vscode.window.activeTextEditor);
  decorator.updateVisibleEditors();
}

export function deactivate(): void {
  // All disposables are automatically cleaned up via context.subscriptions.
}
