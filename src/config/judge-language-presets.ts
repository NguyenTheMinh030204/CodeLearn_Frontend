export interface JudgeLanguagePreset {
  code: string;
  name: string;
  judge0LanguageId: number;
  monacoLanguage: string;
  defaultTemplate: string;
}

export const JUDGE_LANGUAGE_PRESETS: JudgeLanguagePreset[] = [
  {
    code: 'python',
    name: 'Python 3',
    judge0LanguageId: 71,
    monacoLanguage: 'python',
    defaultTemplate: `import sys\n\ndef solve():\n    # Viết mã giải của bạn tại đây\n    pass\n\nif __name__ == "__main__":\n    solve()\n`,
  },
  {
    code: 'javascript',
    name: 'JavaScript (Node.js)',
    judge0LanguageId: 63,
    monacoLanguage: 'javascript',
    defaultTemplate: `const fs = require('fs');\nconst input = fs.readFileSync(0, 'utf8').trim();\n\n// Viết mã giải của bạn tại đây\n`,
  },
  {
    code: 'typescript',
    name: 'TypeScript',
    judge0LanguageId: 74,
    monacoLanguage: 'typescript',
    defaultTemplate: `declare const require: (id: string) => { readFileSync: (fd: number, enc: string) => string };\nconst fs = require('fs');\nconst input: string = fs.readFileSync(0, 'utf8').trim();\n\n// Viết mã giải của bạn tại đây\n`,
  },
  {
    code: 'java',
    name: 'Java (OpenJDK 17)',
    judge0LanguageId: 62,
    monacoLanguage: 'java',
    defaultTemplate: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Viết mã giải của bạn tại đây\n    }\n}\n`,
  },
  {
    code: 'csharp',
    name: 'C# (.NET)',
    judge0LanguageId: 51,
    monacoLanguage: 'csharp',
    defaultTemplate: `using System;\n\npublic class Program {\n    public static void Main() {\n        // Viết mã giải của bạn tại đây\n    }\n}\n`,
  },
  {
    code: 'go',
    name: 'Go (Golang)',
    judge0LanguageId: 60,
    monacoLanguage: 'go',
    defaultTemplate: `package main\n\nimport "fmt"\n\nfunc main() {\n    // Viết mã giải của bạn tại đây\n    _ = fmt.Sprint\n}\n`,
  },
  {
    code: 'rust',
    name: 'Rust',
    judge0LanguageId: 73,
    monacoLanguage: 'rust',
    defaultTemplate: `use std::io::{self, Read};\n\nfn main() {\n    let mut input = String::new();\n    let _ = io::stdin().read_to_string(&mut input);\n    // Viết mã giải của bạn tại đây\n}\n`,
  },
  {
    code: 'kotlin',
    name: 'Kotlin',
    judge0LanguageId: 78,
    monacoLanguage: 'kotlin',
    defaultTemplate: `fun main() {\n    // Viết mã giải của bạn tại đây\n}\n`,
  },
  {
    code: 'php',
    name: 'PHP',
    judge0LanguageId: 68,
    monacoLanguage: 'php',
    defaultTemplate: `<?php\n// Viết mã giải của bạn tại đây\n`,
  },
  {
    code: 'swift',
    name: 'Swift',
    judge0LanguageId: 83,
    monacoLanguage: 'swift',
    defaultTemplate: `import Foundation\n\n// Viết mã giải của bạn tại đây\n`,
  },
  {
    code: 'sql_sqlite',
    name: 'SQL (SQLite)',
    judge0LanguageId: 82,
    monacoLanguage: 'sql',
    defaultTemplate: `-- Viết câu truy vấn SQL của bạn tại đây\nSELECT * FROM users;\n`,
  },
  {
    code: 'html',
    name: 'HTML / CSS',
    judge0LanguageId: 0,
    monacoLanguage: 'html',
    defaultTemplate: `<!DOCTYPE html>\n<html lang="vi">\n<head>\n  <meta charset="UTF-8" />\n</head>\n<body>\n  <h2>Xin chào CodeLearn</h2>\n</body>\n</html>\n`,
  },
  {
    code: 'react',
    name: 'React (JSX)',
    judge0LanguageId: 0,
    monacoLanguage: 'javascript',
    defaultTemplate: `function App() {\n  return <div>Hello CodeLearn</div>;\n}\n`,
  },
  {
    code: 'bash',
    name: 'Bash Shell Script',
    judge0LanguageId: 46,
    monacoLanguage: 'shell',
    defaultTemplate: `#!/bin/bash\n# Viết lệnh xử lý tại đây\n`,
  },
  {
    code: 'ruby',
    name: 'Ruby',
    judge0LanguageId: 72,
    monacoLanguage: 'ruby',
    defaultTemplate: `# Viết mã giải của bạn tại đây\nputs "Hello, CodeLearn!"\n`,
  },
  {
    code: 'dart',
    name: 'Dart',
    judge0LanguageId: 90,
    monacoLanguage: 'dart',
    defaultTemplate: `void main() {\n  // Viết mã giải của bạn tại đây\n}\n`,
  },
  {
    code: 'scala',
    name: 'Scala',
    judge0LanguageId: 81,
    monacoLanguage: 'scala',
    defaultTemplate: `object Main extends App {\n  // Viết mã giải của bạn tại đây\n}\n`,
  },
];
