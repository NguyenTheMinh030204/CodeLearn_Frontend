import { APP_CONFIG } from '@/config/app-config';
import { generateId, mockStore, simulateDelay } from '@/mocks/store';
import type { AiConversation, AiMessage, AiMode } from '@/shared/types/ai-badge.types';

export interface SendAiMessagePayload {
  userId: string;
  conversationId?: string | null;
  mode: AiMode;
  content: string;
  codeSnapshot?: string | null;
  courseId?: string | null;
  lessonId?: string | null;
  problemId?: string | null;
  languageId?: string | null;
  submissionId?: string | null;
}

function buildMockAiReply(payload: SendAiMessagePayload): {
  reply: string;
  referencedLessonTitle: string | null;
} {
  const course = payload.courseId
    ? mockStore.courses.find((c) => c.id === payload.courseId)
    : null;
  const lesson = payload.lessonId
    ? mockStore.lessons.find((l) => l.id === payload.lessonId)
    : null;
  const problem = payload.problemId
    ? mockStore.problems.find((p) => p.id === payload.problemId)
    : null;
  const lang = payload.languageId
    ? mockStore.programmingLanguages.find((l) => l.id === payload.languageId)
    : null;

  const q = payload.content.trim();
  const qLower = q.toLowerCase();
  const langNote = lang ? ` (${lang.name})` : '';
  const problemNote = problem ? ` cho bài **${problem.code} — ${problem.title}**` : '';
  const codeLines = payload.codeSnapshot ? payload.codeSnapshot.trim().split('\n').length : 0;
  const hasNestedLoops =
    payload.codeSnapshot &&
    ((payload.codeSnapshot.match(/\bfor\b|\bwhile\b/g)?.length ?? 0) >= 2);

  // Gợi ý học tập bám sát nội dung khóa học hiện tại
  if (course && !lesson && !problem) {
    const chapters = mockStore.chapters
      .filter((ch) => ch.courseId === course.id)
      .sort((a, b) => a.orderIndex - b.orderIndex);
    const chapterList = chapters
      .slice(0, 4)
      .map((ch, i) => `${i + 1}. **${ch.title}**`)
      .join('\n');
    return {
      referencedLessonTitle: null,
      reply: `**Hướng dẫn học theo giáo trình khóa "${course.title}" (${course.level})**\n\nĐể học đúng chuẩn tài liệu trên CodeLearn, bạn nên đi lần lượt từng chương:\n${chapterList || '- Xem lần lượt các bài giảng và tài liệu đính kèm trong từng chương.'}\n\nMẹo: Đọc phần tóm tắt Markdown + tài liệu đính kèm sau mỗi video và đánh dấu hoàn thành trước khi qua bài kế tiếp.`,
    };
  }

  // Gợi ý lộ trình học chỉ dựa trên các khóa học đã xuất bản
  if (
    !lesson &&
    !problem &&
    (qLower.includes('lộ trình') ||
      qLower.includes('khóa') ||
      qLower.includes('bắt đầu') ||
      qLower.includes('sql') ||
      qLower.includes('thuật toán') ||
      qLower.includes('cơ bản'))
  ) {
    const published = mockStore.courses.filter((c) => c.isPublished && !c.deletedAt);
    const matched = qLower.includes('sql')
      ? published.filter((c) => c.title.toLowerCase().includes('sql') || c.title.toLowerCase().includes('dữ liệu'))
      : qLower.includes('thuật toán') || qLower.includes('cấu trúc')
        ? published.filter((c) => c.title.toLowerCase().includes('cấu trúc') || c.title.toLowerCase().includes('thuật toán'))
        : published;
    const list = (matched.length > 0 ? matched : published)
      .slice(0, 4)
      .map((c) => `- **${c.title}** (${c.level})`)
      .join('\n');
    return {
      referencedLessonTitle: null,
      reply: `**Đề xuất khóa học hiện có trên CodeLearn:**\n\n${list}\n\nBạn có thể mở mục **Khóa học** để xem chi tiết từng chương trước khi bấm đăng ký học.`,
    };
  }

  if (payload.mode === 'LessonQA' && lesson) {
    return {
      referencedLessonTitle: lesson.title,
      reply: `**Hỏi đáp theo bài học: ${lesson.title}**\n\nDựa trên nội dung bài giảng *"${lesson.title}"*, trọng tâm để trả lời *"${payload.content.trim()}"* là:\n- Xác định rõ dữ liệu đầu vào/đầu ra và điều kiện biên.\n- Áp dụng đúng cú pháp và kiểm tra từng bước với ví dụ nhỏ trước khi mở rộng.`,
    };
  }
  if (payload.mode === 'Hint') {
    return {
      referencedLessonTitle: lesson?.title ?? null,
      reply: `**Gợi ý hướng giải${problemNote}**\n\n1. Đọc kỹ ràng buộc kích thước đầu vào để chọn cấu trúc dữ liệu phù hợp.\n2. Xử lý các trường hợp biên như mảng rỗng, ` + '`n = 0`' + ` hoặc giá trị âm.\n3. Thử tự chạy tay với bộ test mẫu trước khi tối ưu vòng lặp.`,
    };
  }
  if (payload.mode === 'ExplainCode') {
    const codeInfo = codeLines > 0 ? ` (đã đọc ${codeLines} dòng code bạn đang viết)` : '';
    return {
      referencedLessonTitle: null,
      reply: `**Giải thích mã nguồn${langNote}**${codeInfo}\n\nĐoạn mã của bạn đang xử lý dữ liệu theo luồng tuần tự. Hãy chú ý kiểm tra kiểu dữ liệu trả về, điều kiện dừng vòng lặp và phạm vi chỉ số để tránh lỗi ngoài biên.`,
    };
  }
  if (payload.mode === 'DebugAssistant') {
    const codeInfo = codeLines > 0 ? `\n- Đã kiểm tra ${codeLines} dòng code hiện tại${langNote}.` : '';
    return {
      referencedLessonTitle: null,
      reply: `**Phân tích gỡ lỗi${langNote}${problemNote}**${codeInfo}\n- Kiểm tra truy cập chỉ số mảng hoặc cấu trúc rỗng.\n- Lưu ý tràn số nguyên khi cộng/nhân giá trị lớn (dùng 64-bit nếu cần).\n- Đối chiếu lại định dạng output (khoảng trắng, xuống dòng) với test mẫu.`,
    };
  }
  if (payload.mode === 'CodeReview') {
    const loopTip = hasNestedLoops
      ? '\n- **Độ phức tạp:** Phát hiện nhiều vòng lặp (`for`/`while`) — cân nhắc dùng HashMap/Dictionary hoặc Two Pointers để giảm từ $O(n^2)$ xuống $O(n)$.'
      : '\n- **Độ phức tạp:** Luồng xử lý gọn, kiểm tra thêm các edge case ở đầu hàm.';
    return {
      referencedLessonTitle: null,
      reply: `**Đánh giá & tối ưu mã nguồn${langNote}**${loopTip}\n- **Cấu trúc:** Tách rõ phần xử lý logic chính để dễ đọc và kiểm thử.\n- **Đặt tên:** Ưu tiên tên biến thể hiện rõ ý nghĩa bài toán.`,
    };
  }

  return {
    referencedLessonTitle: lesson?.title ?? null,
    reply: `**Trợ lý học tập CodeLearn${langNote}**\n\nTôi chỉ hỗ trợ các nội dung liên quan đến khóa học, bài giảng, bài tập lập trình và lộ trình học trên CodeLearn.\n\nVới câu hỏi *"${q}"*, bạn có thể mở trực tiếp khóa học hoặc bài tập liên quan để tôi phân tích sát nhất theo tài liệu và mã nguồn của bạn.`,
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

  async sendMessageStream(
    payload: SendAiMessagePayload,
    callbacks: { onChunk: (delta: string) => void; signal?: AbortSignal }
  ): Promise<{
    conversation: AiConversation;
    userMessage: AiMessage;
    assistantMessage: AiMessage;
    remainingHourlyQuota?: number;
  } | null> {
    const res = await this.sendMessage(payload);
    const text = res.assistantMessage.content;
    for (let i = 0; i < text.length; i += 6) {
      if (callbacks.signal?.aborted) return null;
      callbacks.onChunk(text.slice(i, i + 6));
      await simulateDelay(15);
    }
    return res;
  },

  async deleteConversation(conversationId: string): Promise<void> {
    await simulateDelay(100);
    const idx = mockStore.aiConversations.findIndex((c) => c.id === conversationId);
    if (idx !== -1) {
      mockStore.aiConversations.splice(idx, 1);
    }
    for (let i = mockStore.aiMessages.length - 1; i >= 0; i--) {
      if (mockStore.aiMessages[i].conversationId === conversationId) {
        mockStore.aiMessages.splice(i, 1);
      }
    }
  },
};
