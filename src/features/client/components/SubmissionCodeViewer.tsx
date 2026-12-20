import { useMemo, useState } from 'react';
import { Check, Copy, FileCode2 } from 'lucide-react';
import { cn } from '@/shared/utils/cn';

interface SubmissionCodeViewerProps {
  code: string;
  languageName: string;
  problemCode?: string;
  className?: string;
}

type TokenType = 'plain' | 'comment' | 'string' | 'keyword' | 'type' | 'number' | 'directive';

interface CodeToken {
  type: TokenType;
  value: string;
}

const TOKEN_CLASSES: Record<TokenType, string> = {
  plain: 'text-[#E6EDF3]',
  comment: 'text-[#8B949E] italic',
  string: 'text-[#A5D6FF]',
  keyword: 'text-[#FF7B72]',
  type: 'text-[#79C0FF]',
  number: 'text-[#79C0FF]',
  directive: 'text-[#D2A8FF]',
};

const KEYWORDS_BY_FAMILY: Record<string, Set<string>> = {
  c_like: new Set([
    'auto', 'break', 'case', 'catch', 'class', 'const', 'constexpr', 'continue', 'default',
    'delete', 'do', 'else', 'enum', 'explicit', 'export', 'extends', 'false', 'final',
    'finally', 'for', 'foreach', 'friend', 'function', 'goto', 'if', 'implements', 'import',
    'in', 'inline', 'interface', 'internal', 'let', 'namespace', 'new', 'null', 'nullptr',
    'operator', 'out', 'override', 'package', 'private', 'protected', 'public', 'readonly',
    'ref', 'return', 'sealed', 'sizeof', 'static', 'struct', 'super', 'switch', 'template',
    'this', 'throw', 'throws', 'true', 'try', 'typedef', 'typename', 'typeof', 'undefined',
    'using', 'var', 'virtual', 'void', 'volatile', 'while', 'async', 'await', 'from', 'as',
  ]),
  python: new Set([
    'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class',
    'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global',
    'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return',
    'try', 'while', 'with', 'yield', 'match', 'case',
  ]),
  sql: new Set([
    'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE',
    'CREATE', 'TABLE', 'ALTER', 'DROP', 'JOIN', 'INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER',
    'ON', 'AS', 'AND', 'OR', 'NOT', 'IN', 'IS', 'NULL', 'ORDER', 'BY', 'GROUP', 'HAVING',
    'LIMIT', 'OFFSET', 'DISTINCT', 'UNION', 'ALL', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END',
    'EXISTS', 'BETWEEN', 'LIKE', 'ASC', 'DESC', 'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'WITH',
  ]),
  shell: new Set([
    'if', 'then', 'else', 'elif', 'fi', 'for', 'while', 'do', 'done', 'case', 'esac',
    'in', 'function', 'return', 'exit', 'echo', 'export', 'local', 'read', 'set', 'unset',
  ]),
};

const COMMON_TYPES = new Set([
  'int', 'long', 'short', 'double', 'float', 'char', 'bool', 'boolean', 'byte', 'string',
  'String', 'vector', 'map', 'unordered_map', 'set', 'unordered_set', 'pair', 'queue',
  'stack', 'deque', 'size_t', 'uint', 'ulong', 'decimal', 'object', 'List', 'Dictionary',
  'HashMap', 'ArrayList', 'Set', 'Map', 'Promise', 'Array', 'Record', 'number', 'unknown',
  'any', 'never', 'str', 'list', 'dict', 'tuple', 'int64', 'int32', 'uint32', 'uint64',
]);

function resolveLanguageMeta(languageName: string, problemCode?: string): {
  family: 'c_like' | 'python' | 'sql' | 'shell';
  fileName: string;
} {
  const lower = languageName.toLowerCase();
  const baseName = problemCode
    ? problemCode.toLowerCase().replace(/[^a-z0-9]+/g, '_')
    : 'solution';

  if (lower.includes('c++') || lower.includes('cpp')) {
    return { family: 'c_like', fileName: `${baseName}.cpp` };
  }
  if (lower === 'c' || lower.startsWith('c ') || lower.includes('gcc')) {
    return { family: 'c_like', fileName: `${baseName}.c` };
  }
  if (lower.includes('c#') || lower.includes('csharp')) {
    return { family: 'c_like', fileName: 'Program.cs' };
  }
  if (lower.includes('python') || lower.includes('py')) {
    return { family: 'python', fileName: `${baseName}.py` };
  }
  if (lower.includes('java') && !lower.includes('javascript')) {
    return { family: 'c_like', fileName: 'Solution.java' };
  }
  if (lower.includes('typescript') || lower.includes('ts')) {
    return { family: 'c_like', fileName: `${baseName}.ts` };
  }
  if (lower.includes('javascript') || lower.includes('node') || lower.includes('js')) {
    return { family: 'c_like', fileName: `${baseName}.js` };
  }
  if (lower.includes('go')) {
    return { family: 'c_like', fileName: 'main.go' };
  }
  if (lower.includes('rust')) {
    return { family: 'c_like', fileName: 'main.rs' };
  }
  if (lower.includes('sql') || lower.includes('postgres') || lower.includes('sqlite') || lower.includes('mysql')) {
    return { family: 'sql', fileName: `${baseName}.sql` };
  }
  if (lower.includes('bash') || lower.includes('shell') || lower.includes('sh')) {
    return { family: 'shell', fileName: `${baseName}.sh` };
  }
  return { family: 'c_like', fileName: `${baseName}.txt` };
}

function tokenizeLines(
  code: string,
  family: 'c_like' | 'python' | 'sql' | 'shell'
): CodeToken[][] {
  const rawLines = code.replace(/\r\n/g, '\n').split('\n');
  const keywords = KEYWORDS_BY_FAMILY[family];
  let inBlockComment = false;

  return rawLines.map((line) => {
    const tokens: CodeToken[] = [];
    let i = 0;
    const len = line.length;

    const push = (type: TokenType, value: string) => {
      if (!value) return;
      const prev = tokens[tokens.length - 1];
      if (prev && prev.type === type) {
        prev.value += value;
      } else {
        tokens.push({ type, value });
      }
    };

    if (family === 'c_like' && !inBlockComment && /^\s*#/.test(line)) {
      const commentIdx = line.indexOf('//');
      if (commentIdx >= 0) {
        push('directive', line.slice(0, commentIdx));
        push('comment', line.slice(commentIdx));
      } else {
        push('directive', line);
      }
      return tokens;
    }

    while (i < len) {
      if (inBlockComment) {
        const endIdx = line.indexOf('*/', i);
        if (endIdx === -1) {
          push('comment', line.slice(i));
          break;
        }
        push('comment', line.slice(i, endIdx + 2));
        i = endIdx + 2;
        inBlockComment = false;
        continue;
      }

      const ch = line[i];
      const next = line[i + 1];

      // Line comments
      if (
        (family === 'c_like' && ch === '/' && next === '/') ||
        ((family === 'python' || family === 'shell') && ch === '#') ||
        (family === 'sql' && ch === '-' && next === '-')
      ) {
        push('comment', line.slice(i));
        break;
      }

      // Block comments
      if ((family === 'c_like' || family === 'sql') && ch === '/' && next === '*') {
        const endIdx = line.indexOf('*/', i + 2);
        if (endIdx === -1) {
          push('comment', line.slice(i));
          inBlockComment = true;
          break;
        }
        push('comment', line.slice(i, endIdx + 2));
        i = endIdx + 2;
        continue;
      }

      // Strings
      if (ch === '"' || ch === "'" || (family === 'c_like' && ch === '`')) {
        const quote = ch;
        let j = i + 1;
        while (j < len) {
          if (line[j] === '\\' && j + 1 < len) {
            j += 2;
            continue;
          }
          if (line[j] === quote) {
            j += 1;
            break;
          }
          j += 1;
        }
        push('string', line.slice(i, j));
        i = j;
        continue;
      }

      // Numbers
      if (/[0-9]/.test(ch) && (i === 0 || !/[A-Za-z0-9_$]/.test(line[i - 1]))) {
        let j = i + 1;
        while (j < len && /[0-9a-fA-FxX._]/.test(line[j])) {
          j += 1;
        }
        push('number', line.slice(i, j));
        i = j;
        continue;
      }

      // Identifiers & keywords
      if (/[A-Za-z_$]/.test(ch)) {
        let j = i + 1;
        while (j < len && /[A-Za-z0-9_$]/.test(line[j])) {
          j += 1;
        }
        const word = line.slice(i, j);
        const isKeyword =
          family === 'sql' ? keywords.has(word.toUpperCase()) : keywords.has(word);
        if (isKeyword) {
          push('keyword', word);
        } else if (family !== 'sql' && COMMON_TYPES.has(word)) {
          push('type', word);
        } else {
          push('plain', word);
        }
        i = j;
        continue;
      }

      push('plain', ch);
      i += 1;
    }

    return tokens;
  });
}

export function SubmissionCodeViewer({
  code,
  languageName,
  problemCode,
  className,
}: SubmissionCodeViewerProps) {
  const [copied, setCopied] = useState(false);

  const { family, fileName } = useMemo(
    () => resolveLanguageMeta(languageName, problemCode),
    [languageName, problemCode]
  );

  const tokenizedLines = useMemo(() => tokenizeLines(code, family), [code, family]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Trình duyệt không hỗ trợ Clipboard API
    }
  };

  return (
    <div
      className={cn(
        'rounded-[10px] border border-[#2D333B] bg-[#0D1117] overflow-hidden',
        className
      )}
    >
      {/* Editor Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#161B22] border-b border-[#2D333B] text-[12.5px]">
        <div className="flex items-center gap-2.5 min-w-0">
          <FileCode2 className="h-4 w-4 text-[#8B949E] shrink-0" />
          <span className="font-mono font-medium text-[#E6EDF3] truncate">{fileName}</span>
          <span className="inline-flex items-center rounded-[5px] bg-[#21262D] border border-[#30363D] px-2 py-0.5 text-[11px] font-medium text-[#C9D1D9]">
            {languageName}
          </span>
          <span className="hidden sm:inline text-[11.5px] text-[#8B949E] tabular-nums">
            {tokenizedLines.length} dòng
          </span>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          aria-label="Sao chép mã nguồn"
          className={cn(
            'inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1 text-[12px] font-medium transition-colors cursor-pointer shrink-0',
            copied
              ? 'border-[#238636] bg-[#238636]/20 text-[#3FB950]'
              : 'border-[#30363D] bg-[#21262D] text-[#C9D1D9] hover:border-[#8B949E] hover:text-white'
          )}
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'Đã sao chép' : 'Sao chép mã nguồn'}</span>
        </button>
      </div>

      {/* Code Body */}
      <div className="overflow-x-auto max-h-[560px] overflow-y-auto py-3">
        <table className="w-full border-collapse font-mono text-[13px] leading-[1.65]">
          <tbody>
            {tokenizedLines.map((tokens, lineIdx) => (
              <tr key={lineIdx} className="hover:bg-[#161B22]/70">
                <td className="w-12 pl-3 pr-4 text-right select-none text-[#6E7681] align-top tabular-nums border-r border-[#21262D]">
                  {lineIdx + 1}
                </td>
                <td className="pl-4 pr-5 whitespace-pre text-[#E6EDF3]">
                  {tokens.length === 0 ? (
                    ' '
                  ) : (
                    tokens.map((tok, tokIdx) => (
                      <span key={tokIdx} className={TOKEN_CLASSES[tok.type]}>
                        {tok.value}
                      </span>
                    ))
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
