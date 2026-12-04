import type { TestCase } from '@/shared/types/judge.types';
import { MOCK_PROBLEMS } from './problems.mock';

const CUSTOM_SAMPLE_CASES: Record<
  string,
  { input: string; expectedOutput: string; explanation: string; hiddenInput: string; hiddenOutput: string }
> = {
  'prb-01': {
    input: '3 5',
    expectedOutput: '8',
    explanation: '3 + 5 = 8.',
    hiddenInput: '-100 250',
    hiddenOutput: '150',
  },
  'prb-02': {
    input: '14',
    expectedOutput: 'CHAN',
    explanation: '14 chia hết cho 2 nên in CHAN.',
    hiddenInput: '-7',
    hiddenOutput: 'LE',
  },
  'prb-03': {
    input: '2024',
    expectedOutput: 'YES',
    explanation: '2024 chia hết cho 4 và không chia hết cho 100.',
    hiddenInput: '1900',
    hiddenOutput: 'NO',
  },
  'prb-04': {
    input: '5',
    expectedOutput: '15',
    explanation: '1 + 2 + 3 + 4 + 5 = 15.',
    hiddenInput: '100',
    hiddenOutput: '5050',
  },
  'prb-08': {
    input: '5\n2 9 4 9 1',
    expectedOutput: '9 1',
    explanation: 'Giá trị lớn nhất là 9, xuất hiện đầu tiên ở chỉ số 1.',
    hiddenInput: '3\n-5 -2 -9',
    hiddenOutput: '-2 1',
  },
  'prb-11': {
    input: '5 7\n1 3 5 7 9',
    expectedOutput: '3',
    explanation: 'Phần tử 7 nằm ở chỉ số 3 (0-based).',
    hiddenInput: '4 6\n1 2 4 8',
    hiddenOutput: '-1',
  },
  'prb-12': {
    input: '4 9\n2 7 11 15',
    expectedOutput: '0 1',
    explanation: 'a[0] + a[1] = 2 + 7 = 9.',
    hiddenInput: '3 10\n1 4 5',
    hiddenOutput: '-1',
  },
  'prb-13': {
    input: '({[]})',
    expectedOutput: 'VALID',
    explanation: 'Tất cả ngoặc đóng mở đúng cặp và đúng thứ tự.',
    hiddenInput: '([)]',
    hiddenOutput: 'INVALID',
  },
  'prb-27': {
    input: '',
    expectedOutput: 'Le Dang Khoa | 2026-04-01\nNguyen The Minh | 2026-02-12',
    explanation: 'Chỉ lấy các bản ghi có completed_at khác NULL.',
    hiddenInput: '',
    hiddenOutput: 'Le Dang Khoa | 2026-04-01\nNguyen The Minh | 2026-02-12',
  },
  'prb-29': {
    input: '[INFO] Server started\n[ERROR] Connection timeout\n[ERROR] Retry failed',
    expectedOutput: '2',
    explanation: 'Có 2 dòng chứa [ERROR].',
    hiddenInput: '[INFO] Healthy',
    hiddenOutput: '0',
  },
};

export const MOCK_TEST_CASES: TestCase[] = MOCK_PROBLEMS.flatMap((problem) => {
  const custom = CUSTOM_SAMPLE_CASES[problem.id];
  const sampleInput = custom ? custom.input : '5\n1 2 3 4 5';
  const sampleOutput = custom ? custom.expectedOutput : '15';
  const sampleExplanation = custom
    ? custom.explanation
    : `Ví dụ minh họa cho bài ${problem.code}: ${problem.title}.`;
  const hiddenInput = custom ? custom.hiddenInput : '10\n2 4 6 8 10 1 3 5 7 9';
  const hiddenOutput = custom ? custom.hiddenOutput : '55';

  return [
    {
      id: `tc-${problem.id}-1`,
      problemId: problem.id,
      input: sampleInput,
      expectedOutput: sampleOutput,
      isSample: true,
      explanation: sampleExplanation,
      orderIndex: 1,
    },
    {
      id: `tc-${problem.id}-2`,
      problemId: problem.id,
      input: hiddenInput,
      expectedOutput: hiddenOutput,
      isSample: false,
      explanation: null,
      orderIndex: 2,
    },
    {
      id: `tc-${problem.id}-3`,
      problemId: problem.id,
      input: `${hiddenInput}\n`,
      expectedOutput: hiddenOutput,
      isSample: false,
      explanation: null,
      orderIndex: 3,
    },
  ];
});
