import type { CategoryLanguage, ProgrammingLanguage } from '@/shared/types/judge.types';

export const MOCK_PROGRAMMING_LANGUAGES: ProgrammingLanguage[] = [
  {
    id: 'lang-c',
    code: 'c',
    name: 'C (GCC)',
    judge0LanguageId: 50,
    monacoLanguage: 'c',
    defaultTemplate: `#include <stdio.h>\n\nint main() {\n    // Viết mã giải của bạn tại đây\n    return 0;\n}\n`,
    isActive: true,
  },
  {
    id: 'lang-cpp',
    code: 'cpp',
    name: 'C++ (G++ 17)',
    judge0LanguageId: 54,
    monacoLanguage: 'cpp',
    defaultTemplate: `#include <iostream>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    // Viết mã giải của bạn tại đây\n    return 0;\n}\n`,
    isActive: true,
  },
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
    id: 'lang-sql',
    code: 'sql_sqlite',
    name: 'SQL (SQLite)',
    judge0LanguageId: 82,
    monacoLanguage: 'sql',
    defaultTemplate: `-- Viết câu truy vấn SQL của bạn tại đây\nSELECT * FROM users;\n`,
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

// Ánh xạ ngôn ngữ mặc định theo danh mục (BR-16)
export const MOCK_CATEGORY_LANGUAGES: CategoryLanguage[] = [
  // PROGRAMMING: C, C++, Python
  { categoryId: 'cat-programming', languageId: 'lang-c' },
  { categoryId: 'cat-programming', languageId: 'lang-cpp' },
  { categoryId: 'cat-programming', languageId: 'lang-python' },
  // DSA: C++, Python, Java, C#
  { categoryId: 'cat-dsa', languageId: 'lang-cpp' },
  { categoryId: 'cat-dsa', languageId: 'lang-python' },
  { categoryId: 'cat-dsa', languageId: 'lang-java' },
  { categoryId: 'cat-dsa', languageId: 'lang-csharp' },
  // LANGUAGES: C, C++, Python, C#, Java, JS, TS
  { categoryId: 'cat-languages', languageId: 'lang-c' },
  { categoryId: 'cat-languages', languageId: 'lang-cpp' },
  { categoryId: 'cat-languages', languageId: 'lang-python' },
  { categoryId: 'cat-languages', languageId: 'lang-csharp' },
  { categoryId: 'cat-languages', languageId: 'lang-java' },
  { categoryId: 'cat-languages', languageId: 'lang-javascript' },
  { categoryId: 'cat-languages', languageId: 'lang-typescript' },
  // FRONTEND: JS, TS
  { categoryId: 'cat-frontend', languageId: 'lang-javascript' },
  { categoryId: 'cat-frontend', languageId: 'lang-typescript' },
  // BACKEND: C#, Java, Python, JS, TS
  { categoryId: 'cat-backend', languageId: 'lang-csharp' },
  { categoryId: 'cat-backend', languageId: 'lang-java' },
  { categoryId: 'cat-backend', languageId: 'lang-python' },
  { categoryId: 'cat-backend', languageId: 'lang-javascript' },
  { categoryId: 'cat-backend', languageId: 'lang-typescript' },
  // DATABASE: SQL
  { categoryId: 'cat-database', languageId: 'lang-sql' },
  // DEVTOOLS: Bash
  { categoryId: 'cat-devtools', languageId: 'lang-bash' },
];
