import type { CategoryLanguage, ProgrammingLanguage } from '@/shared/types/judge.types';

export const MOCK_PROGRAMMING_LANGUAGES: ProgrammingLanguage[] = [
  {
    id: 'lang-python',
    code: 'python',
    name: 'Python 3',
    judge0LanguageId: 71,
    monacoLanguage: 'python',
    defaultTemplate: `import sys\n\ndef solve():\n    # Viết mã giải của bạn tại đây\n    pass\n\nif __name__ == "__main__":\n    solve()\n`,
    isActive: true,
  },
  {
    id: 'lang-javascript',
    code: 'javascript',
    name: 'JavaScript (Node.js)',
    judge0LanguageId: 63,
    monacoLanguage: 'javascript',
    defaultTemplate: `const fs = require('fs');\nconst input = fs.readFileSync(0, 'utf8').trim();\n\n// Viết mã giải của bạn tại đây\n`,
    isActive: true,
  },
  {
    id: 'lang-typescript',
    code: 'typescript',
    name: 'TypeScript',
    judge0LanguageId: 74,
    monacoLanguage: 'typescript',
    defaultTemplate: `import * as fs from 'fs';\nconst input: string = fs.readFileSync(0, 'utf8').trim();\n\n// Viết mã giải của bạn tại đây\n`,
    isActive: true,
  },
  {
    id: 'lang-java',
    code: 'java',
    name: 'Java (OpenJDK 17)',
    judge0LanguageId: 62,
    monacoLanguage: 'java',
    defaultTemplate: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Viết mã giải của bạn tại đây\n    }\n}\n`,
    isActive: true,
  },
  {
    id: 'lang-csharp',
    code: 'csharp',
    name: 'C# (.NET)',
    judge0LanguageId: 51,
    monacoLanguage: 'csharp',
    defaultTemplate: `using System;\n\npublic class Program {\n    public static void Main() {\n        // Viết mã giải của bạn tại đây\n    }\n}\n`,
    isActive: true,
  },
  {
    id: 'lang-go',
    code: 'go',
    name: 'Go (Golang)',
    judge0LanguageId: 60,
    monacoLanguage: 'go',
    defaultTemplate: `package main\n\nimport "fmt"\n\nfunc main() {\n    // Viết mã giải của bạn tại đây\n    _ = fmt.Sprint\n}\n`,
    isActive: true,
  },
  {
    id: 'lang-rust',
    code: 'rust',
    name: 'Rust',
    judge0LanguageId: 73,
    monacoLanguage: 'rust',
    defaultTemplate: `use std::io::{self, Read};\n\nfn main() {\n    let mut input = String::new();\n    let _ = io::stdin().read_to_string(&mut input);\n    // Viết mã giải của bạn tại đây\n}\n`,
    isActive: true,
  },
  {
    id: 'lang-kotlin',
    code: 'kotlin',
    name: 'Kotlin',
    judge0LanguageId: 78,
    monacoLanguage: 'kotlin',
    defaultTemplate: `fun main() {\n    // Viết mã giải của bạn tại đây\n}\n`,
    isActive: true,
  },
  {
    id: 'lang-php',
    code: 'php',
    name: 'PHP',
    judge0LanguageId: 68,
    monacoLanguage: 'php',
    defaultTemplate: `<?php\n// Viết mã giải của bạn tại đây\n`,
    isActive: true,
  },
  {
    id: 'lang-swift',
    code: 'swift',
    name: 'Swift',
    judge0LanguageId: 83,
    monacoLanguage: 'swift',
    defaultTemplate: `import Foundation\n\n// Viết mã giải của bạn tại đây\n`,
    isActive: true,
  },
  {
    id: 'lang-sql',
    code: 'sql_sqlite',
    name: 'SQL (SQLite)',
    judge0LanguageId: 82,
    monacoLanguage: 'sql',
    defaultTemplate: `-- Viết câu truy vấn SQL của bạn tại đây\nSELECT * FROM users;\n`,
    isActive: true,
  },
  {
    id: 'lang-html',
    code: 'html',
    name: 'HTML / CSS',
    judge0LanguageId: 0,
    monacoLanguage: 'html',
    defaultTemplate: `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <style>
    body { font-family: system-ui, sans-serif; padding: 24px; background: #f8fafc; }
    .card { max-width: 360px; padding: 20px; border-radius: 12px; background: #fff; border: 1px solid #e2e8f0; }
    .btn { margin-top: 12px; padding: 8px 16px; border: none; border-radius: 8px; background: #6d28d9; color: #fff; cursor: pointer; }
  </style>
</head>
<body>
  <div class="card">
    <h2>Xin chào CodeLearn</h2>
    <p>Chỉnh sửa HTML/CSS và xem kết quả trực tiếp bên dưới.</p>
    <button class="btn" onclick="alert('Đã bấm nút!')">Tương tác</button>
  </div>
</body>
</html>
`,
    isActive: true,
  },
  {
    id: 'lang-react',
    code: 'react',
    name: 'React (JSX)',
    judge0LanguageId: 0,
    monacoLanguage: 'javascript',
    defaultTemplate: `function App() {
  const [count, setCount] = React.useState(0);

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', padding: 24 }}>
      <h2 style={{ marginBottom: 8 }}>Bộ đếm React</h2>
      <p>Giá trị hiện tại: <strong>{count}</strong></p>
      <button
        onClick={() => setCount(count + 1)}
        style={{
          marginTop: 12,
          padding: '8px 16px',
          borderRadius: 8,
          border: 'none',
          background: '#6d28d9',
          color: '#fff',
          cursor: 'pointer',
        }}
      >
        Tăng (+1)
      </button>
    </div>
  );
}
`,
    isActive: true,
  },
  {
    id: 'lang-bash',
    code: 'bash',
    name: 'Bash Shell Script',
    judge0LanguageId: 46,
    monacoLanguage: 'shell',
    defaultTemplate: `#!/bin/bash\n# Viết lệnh xử lý tại đây\n`,
    isActive: true,
  },
];

// Ánh xạ ngôn ngữ hiện đại theo 7 danh mục (BR-16)
export const MOCK_CATEGORY_LANGUAGES: CategoryLanguage[] = [
  // PROGRAMMING: Python, JS, TS, Go, C#, Java
  { categoryId: 'cat-programming', languageId: 'lang-python' },
  { categoryId: 'cat-programming', languageId: 'lang-javascript' },
  { categoryId: 'cat-programming', languageId: 'lang-typescript' },
  { categoryId: 'cat-programming', languageId: 'lang-go' },
  { categoryId: 'cat-programming', languageId: 'lang-csharp' },
  { categoryId: 'cat-programming', languageId: 'lang-java' },
  // DSA: Python, Java, C#, Go, Rust, JS, TS
  { categoryId: 'cat-dsa', languageId: 'lang-python' },
  { categoryId: 'cat-dsa', languageId: 'lang-java' },
  { categoryId: 'cat-dsa', languageId: 'lang-csharp' },
  { categoryId: 'cat-dsa', languageId: 'lang-go' },
  { categoryId: 'cat-dsa', languageId: 'lang-rust' },
  { categoryId: 'cat-dsa', languageId: 'lang-javascript' },
  { categoryId: 'cat-dsa', languageId: 'lang-typescript' },
  // LANGUAGES: Full bộ ngôn ngữ hiện đại
  { categoryId: 'cat-languages', languageId: 'lang-python' },
  { categoryId: 'cat-languages', languageId: 'lang-javascript' },
  { categoryId: 'cat-languages', languageId: 'lang-typescript' },
  { categoryId: 'cat-languages', languageId: 'lang-csharp' },
  { categoryId: 'cat-languages', languageId: 'lang-java' },
  { categoryId: 'cat-languages', languageId: 'lang-go' },
  { categoryId: 'cat-languages', languageId: 'lang-rust' },
  { categoryId: 'cat-languages', languageId: 'lang-kotlin' },
  { categoryId: 'cat-languages', languageId: 'lang-swift' },
  { categoryId: 'cat-languages', languageId: 'lang-php' },
  // FRONTEND: HTML/CSS, React, JS, TS
  { categoryId: 'cat-frontend', languageId: 'lang-html' },
  { categoryId: 'cat-frontend', languageId: 'lang-react' },
  { categoryId: 'cat-frontend', languageId: 'lang-javascript' },
  { categoryId: 'cat-frontend', languageId: 'lang-typescript' },
  // BACKEND: C#, Java, Python, Go, Rust, JS, TS, PHP, Kotlin
  { categoryId: 'cat-backend', languageId: 'lang-csharp' },
  { categoryId: 'cat-backend', languageId: 'lang-java' },
  { categoryId: 'cat-backend', languageId: 'lang-python' },
  { categoryId: 'cat-backend', languageId: 'lang-go' },
  { categoryId: 'cat-backend', languageId: 'lang-rust' },
  { categoryId: 'cat-backend', languageId: 'lang-javascript' },
  { categoryId: 'cat-backend', languageId: 'lang-typescript' },
  { categoryId: 'cat-backend', languageId: 'lang-php' },
  { categoryId: 'cat-backend', languageId: 'lang-kotlin' },
  // DATABASE: SQL
  { categoryId: 'cat-database', languageId: 'lang-sql' },
  // DEVTOOLS: Bash, Python
  { categoryId: 'cat-devtools', languageId: 'lang-bash' },
  { categoryId: 'cat-devtools', languageId: 'lang-python' },
];
