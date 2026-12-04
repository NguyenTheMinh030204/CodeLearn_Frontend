import { APP_CONFIG } from '@/config/app-config';
import { generateId, mockStore, simulateDelay } from '@/mocks/store';
import type { AiConversation, AiMessage, AiMode } from '@/shared/types/ai-badge.types';

export interface SendAiMessagePayload {
  userId: string;
  conversationId?: string | null;
  mode: AiMode;
  content: string;
  codeSnapshot?: string | null;
  lessonId?: string | null;
  problemId?: string | null;
  languageId?: string | null;
}

function buildMockAiReply(payload: SendAiMessagePayload): {
  reply: string;
  referencedLessonTitle: string | null;
} {
  const lesson = payload.lessonId
    ? mockStore.lessons.find((l) => l.id === payload.lessonId)
    : null;
  const problem = payload.problemId
    ? mockStore.problems.find((p) => p.id === payload.problemId)
    : null;
  const lang = payload.languageId
    ? mockStore.programmingLanguages.find((l) => l.id === payload.languageId)
    : null;

  const langNote = lang ? ` (${lang.name})` : '';
  const problemNote = problem ? ` cho bài **${problem.code} — ${problem.title}**` : '';

  if (payload.mode === 'LessonQA' && lesson) {
    return {
      referencedLessonTitle: lesson.title,
      reply: `**[Phản hồi mô phỏng RAG — dựa trên bài học: ${lesson.title}]**\n\nVới câu hỏi *"${payload.content.trim()}"*, nội dung bài học nhấn mạnh việc xác định rõ đầu vào, điều kiện dừng và kiểm tra các trường hợp biên trước khi triển khai mã nguồn.`,
    };
  }
  if (payload.mode === 'Hint') {
    return {
      referencedLessonTitle: lesson?.title ?? null,
      reply: `**[Gợi ý từng bước${problemNote} — chế độ demo]**\n\n1. Đọc kỹ ràng buộc kích thước đầu vào để chọn cấu trúc dữ liệu phù hợp.\n2. Xử lý các trường hợp biên như mảng rỗng, ` + '`n = 0`' + ` hoặc số âm.\n3. Thử tự chạy tay với bộ test mẫu trước khi tối ưu vòng lặp.`,
    };
  }
  if (payload.mode === 'ExplainCode') {
    return {
      referencedLessonTitle: null,
      reply: `**[Giải thích mã nguồn${langNote} — chế độ demo]**\n\nĐoạn mã bạn gửi xử lý dữ liệu đầu vào theo luồng tuần tự. Hãy chú ý kiểm tra kiểu dữ liệu trả về và phạm vi chỉ số mảng để tránh lỗi ngoài biên.`,
    };
  }
  if (payload.mode === 'DebugAssistant') {
    return {
      referencedLessonTitle: null,
      reply: `**[Hỗ trợ gỡ lỗi${langNote}${problemNote} — chế độ demo]**\n\nCác nguyên nhân phổ biến dẫn đến lỗi:\n- Truy cập chỉ số mảng vượt quá kích thước hoặc ngăn xếp rỗng.\n- Tràn số nguyên khi cộng/nhân giá trị lớn (nên dùng kiểu 64-bit khi cần).\n- Định dạng in ra thừa hoặc thiếu khoảng trắng/xuống dòng.`,
    };
  }
  if (payload.mode === 'CodeReview') {
    return {
      referencedLessonTitle: null,
      reply: `**[Đánh giá mã nguồn${langNote} — chế độ demo]**\n\n- **Cấu trúc:** Nên tách phần đọc dữ liệu và hàm xử lý chính để dễ kiểm thử.\n- **Đặt tên:** Ưu tiên tên biến mô tả đúng ý nghĩa nghiệp vụ.\n- **Độ phức tạp:** Kiểm tra xem có vòng lặp lồng nhau không cần thiết hay không.`,
    };
  }

  return {
    referencedLessonTitle: lesson?.title ?? null,
    reply: `**[Gia sư AI${langNote} — chế độ demo]**\n\nCâu hỏi của bạn: *"${payload.content.trim()}"*.\n\nBạn nên nắm chắc khái niệm nền tảng trước, viết thử một ví dụ nhỏ và kiểm tra kết quả trên **Chạy thử** để xác nhận cách hoạt động.`,
  };
}

export const aiMockService = {
  async getConversations(userId: string): Promise<AiConversation[]> {
    await simulateDelay(120);
    return mockStore.aiConversations
      .filter((c) => c.userId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((c) => structuredClone(c));
  },

  async getMessages(conversationId: string, userId: string): Promise<AiMessage[]> {
    await simulateDelay(100);
    const conv = mockStore.aiConversations.find(
      (c) => c.id === conversationId && c.userId === userId
    );
    if (!conv) throw new Error('Không tìm thấy cuộc hội thoại.');
    return mockStore.aiMessages
      .filter((m) => m.conversationId === conversationId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((m) => structuredClone(m));
  },

  async sendMessage(
    payload: SendAiMessagePayload
  ): Promise<{ conversation: AiConversation; userMessage: AiMessage; assistantMessage: AiMessage }> {
    await simulateDelay(400);
    if (!payload.content.trim()) {
      throw new Error('Vui lòng nhập nội dung câu hỏi.');
    }

    const recentLogs = mockStore.aiUsageLogs.filter((l) => l.userId === payload.userId);
    if (recentLogs.length >= APP_CONFIG.aiRateLimitPerHour + 40) {
      throw new Error('Bạn đã đạt giới hạn tần suất gọi AI trong giờ (BR-12). Vui lòng thử lại sau.');
    }

    const now = new Date().toISOString();
    let conversation: AiConversation | undefined;

    if (payload.conversationId) {
      conversation = mockStore.aiConversations.find(
        (c) => c.id === payload.conversationId && c.userId === payload.userId
      );
    }

    if (!conversation) {
      const titleText = payload.content.trim();
      conversation = {
        id: generateId('conv'),
        userId: payload.userId,
        mode: payload.mode,
        title: titleText.length > 56 ? `${titleText.slice(0, 56)}...` : titleText,
        lessonId: payload.lessonId ?? null,
        problemId: payload.problemId ?? null,
        languageId: payload.languageId ?? null,
        createdAt: now,
        updatedAt: now,
      };
      mockStore.aiConversations.unshift(conversation);
    } else {
      conversation.updatedAt = now;
    }

    const userMessage: AiMessage = {
      id: generateId('msg'),
      conversationId: conversation.id,
      role: 'User',
      content: payload.content.trim(),
      codeSnapshot: payload.codeSnapshot ?? null,
      submissionId: null,
      createdAt: now,
    };
    mockStore.aiMessages.push(userMessage);

    const { reply, referencedLessonTitle } = buildMockAiReply(payload);
    const assistantTime = new Date(Date.now() + 50).toISOString();
    const assistantMessage: AiMessage = {
      id: generateId('msg'),
      conversationId: conversation.id,
      role: 'Assistant',
      content: reply,
      codeSnapshot: null,
      submissionId: null,
      referencedLessonTitle,
      createdAt: assistantTime,
    };
    mockStore.aiMessages.push(assistantMessage);

    mockStore.aiUsageLogs.push({
      id: generateId('aul'),
      userId: payload.userId,
      mode: payload.mode,
      totalTokens: 350,
      status: 'Success',
      createdAt: assistantTime,
    });

    return {
      conversation: structuredClone(conversation),
      userMessage: structuredClone(userMessage),
      assistantMessage: structuredClone(assistantMessage),
    };
  },
};
