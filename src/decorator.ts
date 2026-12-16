import * as path from 'path';
import * as vscode from 'vscode';

export interface EnvVariable {
  readonly line: number;
  readonly key: string;
  readonly rawValue: string;
  readonly value: string;
  readonly lineRange: vscode.Range;
  readonly valueRange: vscode.Range;
  readonly maskAnchorRange: vscode.Range;
}

const MASK_PLACEHOLDER = '••••••••';

/**
 * Determines whether a VS Code document corresponds to a `.env*` file.
 */
export function isEnvFile(document: vscode.TextDocument): boolean {
  const filePath = document.fileName || document.uri.path;
  if (!filePath) {
    return false;
  }

  const fileName = path.basename(filePath);
  return fileName.toLowerCase().startsWith('.env');
}

/**
 * Extracts the real variable value, unwrapping a single pair of matching outer quotes if present.
 */
function extractRealValue(rawValue: string): string {
  const trimmed = rawValue.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1);
  }

  return rawValue;
}

/**
 * Parses valid variable assignments from a `.env*` document,
 * ignoring empty lines and `#` comments.
 */
export function parseEnvDocument(document: vscode.TextDocument): EnvVariable[] {
  const variables: EnvVariable[] = [];

  for (let lineIndex = 0; lineIndex < document.lineCount; lineIndex++) {
    const textLine = document.lineAt(lineIndex);
    const rawLine = textLine.text;
    const trimmedLine = rawLine.trim();

    if (!trimmedLine || trimmedLine.startsWith('#')) {
      continue;
    }

    const equalsIndex = rawLine.indexOf('=');
    if (equalsIndex <= 0) {
      continue;
    }

    const key = rawLine
      .slice(0, equalsIndex)
      .trim()
      .replace(/^export\s+/, '')
      .trim();

    if (!key) {
      continue;
    }

    const valueStartChar = equalsIndex + 1;
    const rawValue = rawLine.slice(valueStartChar);

    variables.push({
      line: lineIndex,
      key,
      rawValue,
      value: extractRealValue(rawValue),
      lineRange: textLine.range,
      valueRange: new vscode.Range(lineIndex, valueStartChar, lineIndex, rawLine.length),
      maskAnchorRange: new vscode.Range(lineIndex, valueStartChar, lineIndex, valueStartChar),
    });
  }

  return variables;
}

/**
 * Manages visual masking decorations for `.env*` files without mutating file contents.
 */
export class EnvDecorator implements vscode.Disposable {
  private masked = true;
  private readonly hiddenValueDecorationType: vscode.TextEditorDecorationType;
  private readonly maskPlaceholderDecorationType: vscode.TextEditorDecorationType;

  constructor() {
    this.hiddenValueDecorationType = vscode.window.createTextEditorDecorationType({
      textDecoration: 'none; display: none;',
    });

    this.maskPlaceholderDecorationType = vscode.window.createTextEditorDecorationType({
      after: {
        contentText: MASK_PLACEHOLDER,
        color: new vscode.ThemeColor('editorCodeLens.foreground'),
      },
    });
  }

  public get isMasked(): boolean {
    return this.masked;
  }

  public toggle(): boolean {
    this.masked = !this.masked;
    this.updateVisibleEditors();
    return this.masked;
  }

  public setMasked(masked: boolean): void {
    this.masked = masked;
    this.updateVisibleEditors();
  }

  public updateVisibleEditors(): void {
    for (const editor of vscode.window.visibleTextEditors) {
      this.updateEditor(editor);
    }
  }

  public updateDocument(document: vscode.TextDocument): void {
    for (const editor of vscode.window.visibleTextEditors) {
      if (editor.document.uri.toString() === document.uri.toString()) {
        this.updateEditor(editor);
      }
    }
  }

  public updateEditor(editor: vscode.TextEditor): void {
    if (!isEnvFile(editor.document) || !this.masked) {
      editor.setDecorations(this.hiddenValueDecorationType, []);
      editor.setDecorations(this.maskPlaceholderDecorationType, []);
      return;
    }

    const variables = parseEnvDocument(editor.document);
    const hiddenRanges: vscode.Range[] = [];
    const placeholderRanges: vscode.Range[] = [];

    for (const variable of variables) {
      if (variable.rawValue.length === 0) {
        continue;
      }

      hiddenRanges.push(variable.valueRange);
      placeholderRanges.push(variable.maskAnchorRange);
    }

    editor.setDecorations(this.hiddenValueDecorationType, hiddenRanges);
    editor.setDecorations(this.maskPlaceholderDecorationType, placeholderRanges);
  }

  public dispose(): void {
    this.hiddenValueDecorationType.dispose();
    this.maskPlaceholderDecorationType.dispose();
  }
}
