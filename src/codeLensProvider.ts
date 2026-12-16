import * as vscode from 'vscode';
import { isEnvFile, parseEnvDocument } from './decorator';

export const COPY_VALUE_COMMAND = 'env-cloak.copyValue';

/**
 * Provides a discreet "Copiar valor" CodeLens action for each valid `.env*` variable
 * so users can copy the real value to the clipboard without unmasking the file.
 */
export class EnvCodeLensProvider implements vscode.CodeLensProvider, vscode.Disposable {
  private readonly _onDidChangeCodeLenses = new vscode.EventEmitter<void>();
  public readonly onDidChangeCodeLenses: vscode.Event<void> =
    this._onDidChangeCodeLenses.event;

  public refresh(): void {
    this._onDidChangeCodeLenses.fire();
  }

  public provideCodeLenses(
    document: vscode.TextDocument,
    token: vscode.CancellationToken
  ): vscode.CodeLens[] {
    if (!isEnvFile(document)) {
      return [];
    }

    const variables = parseEnvDocument(document);
    const codeLenses: vscode.CodeLens[] = [];

    for (const variable of variables) {
      if (token.isCancellationRequested) {
        return [];
      }

      if (variable.rawValue.length === 0) {
        continue;
      }

      codeLenses.push(
        new vscode.CodeLens(variable.lineRange, {
          title: '$(copy) Copiar valor',
          tooltip: `Copiar el valor real de ${variable.key} al portapapeles sin desenmascarar`,
          command: COPY_VALUE_COMMAND,
          arguments: [variable.key, variable.value],
        })
      );
    }

    return codeLenses;
  }

  public dispose(): void {
    this._onDidChangeCodeLenses.dispose();
  }
}
