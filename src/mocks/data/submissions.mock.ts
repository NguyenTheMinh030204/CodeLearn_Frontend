import type {
  Submission,
  SubmissionStatus,
  SubmissionTestResult,
  UserSolvedProblem,
} from '@/shared/types/judge.types';
import { MOCK_PROBLEMS, MOCK_PROBLEM_LANGUAGES } from './problems.mock';
import { MOCK_TEST_CASES } from './test-cases.mock';

interface SubmissionSeed {
  userId: string;
  problemId: string;
  status: SubmissionStatus;
  daysAgo: number;
  hourOffset: number;
}

const SUBMISSION_SEEDS: SubmissionSeed[] = [
  // usr-client-01 (Minh): 16 lượt nộp, 11 Accepted (nhiều bài khác nhau + 1 lần nộp lại)
  { userId: 'usr-client-01', problemId: 'prb-01', status: 'Accepted', daysAgo: 28, hourOffset: 10 },
  { userId: 'usr-client-01', problemId: 'prb-02', status: 'Wrong Answer', daysAgo: 27, hourOffset: 14 },
  { userId: 'usr-client-01', problemId: 'prb-02', status: 'Accepted', daysAgo: 27, hourOffset: 15 },
  { userId: 'usr-client-01', problemId: 'prb-03', status: 'Accepted', daysAgo: 25, hourOffset: 9 },
  { userId: 'usr-client-01', problemId: 'prb-04', status: 'Compilation Error', daysAgo: 23, hourOffset: 11 },
  { userId: 'usr-client-01', problemId: 'prb-04', status: 'Accepted', daysAgo: 23, hourOffset: 12 },
  { userId: 'usr-client-01', problemId: 'prb-06', status: 'Accepted', daysAgo: 20, hourOffset: 16 },
  { userId: 'usr-client-01', problemId: 'prb-08', status: 'Accepted', daysAgo: 18, hourOffset: 10 },
  { userId: 'usr-client-01', problemId: 'prb-11', status: 'Time Limit Exceeded', daysAgo: 14, hourOffset: 13 },
  { userId: 'usr-client-01', problemId: 'prb-11', status: 'Accepted', daysAgo: 14, hourOffset: 14 },
  { userId: 'usr-client-01', problemId: 'prb-12', status: 'Accepted', daysAgo: 10, hourOffset: 15 },
  { userId: 'usr-client-01', problemId: 'prb-13', status: 'Runtime Error', daysAgo: 6, hourOffset: 19 },
  { userId: 'usr-client-01', problemId: 'prb-13', status: 'Accepted', daysAgo: 6, hourOffset: 20 },
  { userId: 'usr-client-01', problemId: 'prb-14', status: 'Accepted', daysAgo: 3, hourOffset: 11 },
  { userId: 'usr-client-01', problemId: 'prb-27', status: 'Accepted', daysAgo: 1, hourOffset: 9 },
  { userId: 'usr-client-01', problemId: 'prb-18', status: 'Wrong Answer', daysAgo: 0, hourOffset: 14 },

  // usr-client-02 (Lan): 13 lượt nộp, 9 Accepted
  { userId: 'usr-client-02', problemId: 'prb-01', status: 'Accepted', daysAgo: 26, hourOffset: 8 },
  { userId: 'usr-client-02', problemId: 'prb-09', status: 'Accepted', daysAgo: 22, hourOffset: 11 },
  { userId: 'usr-client-02', problemId: 'prb-10', status: 'Wrong Answer', daysAgo: 21, hourOffset: 12 },
  { userId: 'usr-client-02', problemId: 'prb-10', status: 'Accepted', daysAgo: 21, hourOffset: 13 },
  { userId: 'usr-client-02', problemId: 'prb-12', status: 'Accepted', daysAgo: 16, hourOffset: 14 },
  { userId: 'usr-client-02', problemId: 'prb-16', status: 'Accepted', daysAgo: 13, hourOffset: 15 },
  { userId: 'usr-client-02', problemId: 'prb-17', status: 'Time Limit Exceeded', daysAgo: 9, hourOffset: 17 },
  { userId: 'usr-client-02', problemId: 'prb-17', status: 'Accepted', daysAgo: 9, hourOffset: 18 },
  { userId: 'usr-client-02', problemId: 'prb-23', status: 'Accepted', daysAgo: 5, hourOffset: 10 },
  { userId: 'usr-client-02', problemId: 'prb-24', status: 'Accepted', daysAgo: 4, hourOffset: 16 },
  { userId: 'usr-client-02', problemId: 'prb-20', status: 'Wrong Answer', daysAgo: 2, hourOffset: 11 },
  { userId: 'usr-client-02', problemId: 'prb-20', status: 'Accepted', daysAgo: 2, hourOffset: 13 },
  { userId: 'usr-client-02', problemId: 'prb-22', status: 'Runtime Error', daysAgo: 1, hourOffset: 15 },

  // usr-client-03 (An): 10 lượt nộp, 7 Accepted
  { userId: 'usr-client-03', problemId: 'prb-01', status: 'Accepted', daysAgo: 24, hourOffset: 9 },
  { userId: 'usr-client-03', problemId: 'prb-07', status: 'Accepted', daysAgo: 19, hourOffset: 10 },
  { userId: 'usr-client-03', problemId: 'prb-25', status: 'Wrong Answer', daysAgo: 15, hourOffset: 11 },
  { userId: 'usr-client-03', problemId: 'prb-25', status: 'Accepted', daysAgo: 15, hourOffset: 12 },
  { userId: 'usr-client-03', problemId: 'prb-26', status: 'Accepted', daysAgo: 11, hourOffset: 14 },
  { userId: 'usr-client-03', problemId: 'prb-27', status: 'Accepted', daysAgo: 8, hourOffset: 15 },
  { userId: 'usr-client-03', problemId: 'prb-28', status: 'Compilation Error', daysAgo: 5, hourOffset: 16 },
  { userId: 'usr-client-03', problemId: 'prb-28', status: 'Accepted', daysAgo: 5, hourOffset: 17 },
  { userId: 'usr-client-03', problemId: 'prb-29', status: 'Accepted', daysAgo: 2, hourOffset: 10 },
  { userId: 'usr-client-03', problemId: 'prb-30', status: 'Wrong Answer', daysAgo: 1, hourOffset: 18 },

  // usr-client-04 (Khoa): 6 lượt nộp, 3 Accepted (người mới)
  { userId: 'usr-client-04', problemId: 'prb-01', status: 'Compilation Error', daysAgo: 12, hourOffset: 9 },
  { userId: 'usr-client-04', problemId: 'prb-01', status: 'Accepted', daysAgo: 12, hourOffset: 10 },
  { userId: 'usr-client-04', problemId: 'prb-02', status: 'Wrong Answer', daysAgo: 8, hourOffset: 14 },
  { userId: 'usr-client-04', problemId: 'prb-02', status: 'Accepted', daysAgo: 8, hourOffset: 15 },
  { userId: 'usr-client-04', problemId: 'prb-04', status: 'Accepted', daysAgo: 4, hourOffset: 11 },
  { userId: 'usr-client-04', problemId: 'prb-05', status: 'Wrong Answer', daysAgo: 2, hourOffset: 16 },

  // usr-client-05 (Hà): 14 lượt nộp, 11 Accepted (top leaderboard)
  { userId: 'usr-client-05', problemId: 'prb-08', status: 'Accepted', daysAgo: 29, hourOffset: 9 },
  { userId: 'usr-client-05', problemId: 'prb-11', status: 'Accepted', daysAgo: 26, hourOffset: 10 },
  { userId: 'usr-client-05', problemId: 'prb-12', status: 'Accepted', daysAgo: 24, hourOffset: 11 },
  { userId: 'usr-client-05', problemId: 'prb-13', status: 'Accepted', daysAgo: 21, hourOffset: 12 },
  { userId: 'usr-client-05', problemId: 'prb-14', status: 'Accepted', daysAgo: 18, hourOffset: 13 },
  { userId: 'usr-client-05', problemId: 'prb-15', status: 'Accepted', daysAgo: 15, hourOffset: 14 },
  { userId: 'usr-client-05', problemId: 'prb-18', status: 'Accepted', daysAgo: 12, hourOffset: 15 },
  { userId: 'usr-client-05', problemId: 'prb-19', status: 'Wrong Answer', daysAgo: 9, hourOffset: 16 },
  { userId: 'usr-client-05', problemId: 'prb-19', status: 'Accepted', daysAgo: 9, hourOffset: 17 },
  { userId: 'usr-client-05', problemId: 'prb-20', status: 'Accepted', daysAgo: 6, hourOffset: 18 },
  { userId: 'usr-client-05', problemId: 'prb-21', status: 'Accepted', daysAgo: 4, hourOffset: 19 },
  { userId: 'usr-client-05', problemId: 'prb-22', status: 'Time Limit Exceeded', daysAgo: 2, hourOffset: 10 },
  { userId: 'usr-client-05', problemId: 'prb-22', status: 'Accepted', daysAgo: 2, hourOffset: 11 },
  { userId: 'usr-client-05', problemId: 'prb-30', status: 'Wrong Answer', daysAgo: 1, hourOffset: 12 },

  // Dữ liệu demo mở rộng cho 20 học viên (usr-client-07 → usr-client-26) để phân trang bảng xếp hạng
  ...(
    [
      ['usr-client-07', ['prb-08', 'prb-11', 'prb-12', 'prb-13', 'prb-14', 'prb-15', 'prb-18', 'prb-19', 'prb-20', 'prb-21', 'prb-22', 'prb-24', 'prb-26', 'prb-28', 'prb-30'], 2, 1],
      ['usr-client-08', ['prb-01', 'prb-06', 'prb-08', 'prb-11', 'prb-12', 'prb-13', 'prb-14', 'prb-16', 'prb-18', 'prb-19', 'prb-20', 'prb-22', 'prb-24'], 3, 2],
      ['usr-client-09', ['prb-01', 'prb-04', 'prb-08', 'prb-09', 'prb-11', 'prb-13', 'prb-15', 'prb-17', 'prb-19', 'prb-21', 'prb-23', 'prb-25'], 2, 1],
      ['usr-client-10', ['prb-01', 'prb-02', 'prb-06', 'prb-09', 'prb-10', 'prb-12', 'prb-14', 'prb-16', 'prb-18', 'prb-20'], 4, 2],
      ['usr-client-11', ['prb-02', 'prb-05', 'prb-08', 'prb-11', 'prb-13', 'prb-15', 'prb-17', 'prb-19', 'prb-22'], 3, 1],
      ['usr-client-12', ['prb-01', 'prb-03', 'prb-07', 'prb-09', 'prb-12', 'prb-14', 'prb-16', 'prb-23', 'prb-24'], 5, 2],
      ['usr-client-13', ['prb-01', 'prb-04', 'prb-06', 'prb-08', 'prb-10', 'prb-12', 'prb-15', 'prb-18'], 4, 3],
      ['usr-client-14', ['prb-01', 'prb-02', 'prb-05', 'prb-07', 'prb-11', 'prb-14', 'prb-17', 'prb-20'], 6, 2],
      ['usr-client-15', ['prb-03', 'prb-06', 'prb-09', 'prb-12', 'prb-16', 'prb-19', 'prb-25'], 5, 1],
      ['usr-client-16', ['prb-01', 'prb-02', 'prb-04', 'prb-08', 'prb-10', 'prb-13', 'prb-16'], 7, 2],
      ['usr-client-17', ['prb-01', 'prb-05', 'prb-07', 'prb-11', 'prb-14', 'prb-18'], 6, 2],
      ['usr-client-18', ['prb-01', 'prb-03', 'prb-06', 'prb-09', 'prb-12', 'prb-23'], 8, 3],
      ['usr-client-19', ['prb-02', 'prb-04', 'prb-07', 'prb-10', 'prb-15'], 5, 2],
      ['usr-client-20', ['prb-01', 'prb-02', 'prb-05', 'prb-08', 'prb-11'], 9, 3],
      ['usr-client-21', ['prb-01', 'prb-03', 'prb-06', 'prb-25', 'prb-26'], 7, 2],
      ['usr-client-22', ['prb-01', 'prb-02', 'prb-04', 'prb-07'], 10, 3],
      ['usr-client-23', ['prb-01', 'prb-03', 'prb-05', 'prb-09'], 8, 2],
      ['usr-client-24', ['prb-01', 'prb-02', 'prb-06'], 11, 3],
      ['usr-client-25', ['prb-01', 'prb-03'], 12, 4],
      ['usr-client-26', ['prb-01'], 3, 1],
    ] as Array<[string, string[], number, number]>
  ).flatMap(([userId, problemIds, startDaysAgo, stepDays]): SubmissionSeed[] =>
    problemIds.flatMap((problemId, idx): SubmissionSeed[] => {
      const daysAgo = Math.max(0, startDaysAgo + idx * stepDays);
      const list: SubmissionSeed[] = [];
      if (idx % 3 === 1) {
        list.push({
          userId,
          problemId,
          status: 'Wrong Answer',
          daysAgo,
          hourOffset: 9 + (idx % 8),
        });
      }
      list.push({
        userId,
        problemId,
        status: 'Accepted',
        daysAgo,
        hourOffset: 10 + (idx % 8),
      });
      return list;
    })
  ),
];

const BASE_TIME = new Date('2026-12-03T08:00:00Z').getTime();

function buildSampleCode(problemCode: string, langId: string, status: SubmissionStatus): string {
  if (langId === 'lang-sql') {
    return status === 'Accepted'
      ? `-- Bài ${problemCode}\nSELECT u.full_name, e.enrolled_at\nFROM users u\nJOIN enrollments e ON e.user_id = u.id\nWHERE e.completed_at IS NOT NULL\nORDER BY u.full_name ASC;`
      : `-- Bài ${problemCode} (thiếu điều kiện lọc)\nSELECT full_name FROM users;`;
  }
  if (langId === 'lang-bash') {
    return `#!/bin/bash\n# Bài ${problemCode}\ngrep -c "\\[ERROR\\]"`;
  }
  if (langId === 'lang-python') {
    return status === 'Compilation Error'
      ? `def solve()\n    print("Loi cu phap thieu dau hai cham")`
      : `import sys\n\n# Bài ${problemCode}\ndef solve():\n    data = sys.stdin.read().split()\n    print(sum(map(int, data)) if data else 0)\n\nsolve()`;
  }
  return `// Bài ${problemCode} (${status})\n#include <iostream>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    return 0;\n}`;
}

export const MOCK_SUBMISSIONS: Submission[] = SUBMISSION_SEEDS.map((seed, idx) => {
  const id = `sub-${String(idx + 1).padStart(3, '0')}`;
  const problem = MOCK_PROBLEMS.find((p) => p.id === seed.problemId);
  const allowedLangs = MOCK_PROBLEM_LANGUAGES.filter((pl) => pl.problemId === seed.problemId);
  const languageId = allowedLangs[0]?.languageId ?? 'lang-python';
  const submittedMs = BASE_TIME - seed.daysAgo * 86400000 - (24 - seed.hourOffset) * 3600000;
  const submittedAt = new Date(submittedMs).toISOString();
  const judgedAt = new Date(submittedMs + 1400).toISOString();

  return {
    id,
    userId: seed.userId,
    problemId: seed.problemId,
    languageId,
    sourceCode: buildSampleCode(problem?.code ?? 'CL', languageId, seed.status),
    status: seed.status,
    executionTimeMs: seed.status === 'Compilation Error' ? null : 18 + (idx % 45),
    memoryUsedKb: seed.status === 'Compilation Error' ? null : 3200 + (idx % 12) * 256,
    compileOutput:
      seed.status === 'Compilation Error'
        ? 'SyntaxError: expected ":" at line 1'
        : null,
    errorMessage:
      seed.status === 'Runtime Error'
        ? 'Segmentation fault / IndexError: list index out of range'
        : seed.status === 'Wrong Answer'
          ? 'Kết quả đầu ra không khớp với dữ liệu mong đợi ở test case #2.'
          : seed.status === 'Time Limit Exceeded'
            ? 'Chương trình vượt quá giới hạn thời gian 2000ms.'
            : null,
    submittedAt,
    judgedAt,
  };
});

export const MOCK_SUBMISSION_TEST_RESULTS: SubmissionTestResult[] = MOCK_SUBMISSIONS.flatMap((sub) => {
  if (sub.status === 'Pending' || sub.status === 'Running') return [];
  const tcs = MOCK_TEST_CASES.filter((tc) => tc.problemId === sub.problemId);
  const finalStatus = sub.status as Exclude<SubmissionStatus, 'Pending' | 'Running'>;
  return tcs.map((tc, tcIdx) => {
    const passed = finalStatus === 'Accepted' || (finalStatus === 'Wrong Answer' && tcIdx === 0);
    const tcStatus: SubmissionTestResult['status'] = passed ? 'Accepted' : finalStatus;

    return {
      id: `str-${sub.id}-${tcIdx + 1}`,
      submissionId: sub.id,
      testCaseId: tc.id,
      isSample: tc.isSample,
      status: tcStatus,
      executionTimeMs: sub.executionTimeMs,
      memoryUsedKb: sub.memoryUsedKb,
      actualOutput: tc.isSample ? (passed ? tc.expectedOutput : '0') : null,
      stderr: sub.status === 'Runtime Error' ? sub.errorMessage : null,
    };
  });
});

// Tính nhất quán user_solved_problems (chỉ 1 bản ghi đầu tiên cho mỗi cặp userId + problemId)
const solvedMap = new Map<string, UserSolvedProblem>();
const sortedSubs = [...MOCK_SUBMISSIONS].sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
for (const sub of sortedSubs) {
  if (sub.status !== 'Accepted') continue;
  const key = `${sub.userId}::${sub.problemId}`;
  if (!solvedMap.has(key)) {
    solvedMap.set(key, {
      userId: sub.userId,
      problemId: sub.problemId,
      firstAcceptedSubmissionId: sub.id,
      solvedAt: sub.judgedAt ?? sub.submittedAt,
    });
  }
}

export const MOCK_USER_SOLVED_PROBLEMS: UserSolvedProblem[] = Array.from(solvedMap.values());
