import { useEffect, useState, type FormEvent } from 'react';
import { CornerDownRight, MessageSquarePlus, ShieldCheck, Star } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { learningService, type CourseReviewsSummary } from '@/services';
import { useToast } from '@/shared/components/feedback/Toast';
import { Avatar } from '@/shared/components/ui/Avatar';
import { Button } from '@/shared/components/ui/Button';
import { cn } from '@/shared/utils/cn';
import { formatRelativeTime } from '@/shared/utils/format';

interface CourseReviewsSectionProps {
  courseId: string;
  isEnrolled: boolean;
}

export function CourseReviewsSection({ courseId, isEnrolled }: CourseReviewsSectionProps) {
  const { user, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState<CourseReviewsSummary>({
    averageRating: null,
    ratingCount: 0,
    myReview: null,
    reviews: [],
  });
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    learningService
      .getCourseReviews(courseId)
      .then((res) => {
        if (!active) return;
        setData(res);
        if (res.myReview) {
          setRating(res.myReview.rating);
          setComment(res.myReview.comment ?? '');
        }
      })
      .catch(() => {
        if (!active) return;
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [courseId, user?.id]);

  const handleOpenReviewForm = () => {
    if (!user) {
      openAuthModal({
        mode: 'login',
        message: 'Vui lòng đăng nhập để đánh giá khóa học.',
      });
      return;
    }
    if (!isEnrolled) {
      showToast('Bạn cần đăng ký khóa học trước khi gửi đánh giá.', 'info');
      return;
    }
    if (data.myReview) {
      setRating(data.myReview.rating);
      setComment(data.myReview.comment ?? '');
    } else {
      setRating(5);
      setComment('');
    }
    setFormOpen((prev) => !prev);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await learningService.upsertCourseReview(courseId, {
        rating,
        comment: comment.trim() || null,
      });
      const updated = await learningService.getCourseReviews(courseId);
      setData(updated);
      setFormOpen(false);
      showToast(
        data.myReview ? 'Đã cập nhật đánh giá của bạn.' : 'Cảm ơn bạn đã đánh giá khóa học!',
        'success'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Không thể gửi đánh giá lúc này.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const displayStar = hoveredStar ?? rating;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-[20px] font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
            Đánh giá khóa học
          </h2>
          <div className="flex items-center gap-2 text-[13.5px] text-[#64748B] dark:text-[#94A3B8]">
            <span className="inline-flex items-center gap-1 font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              <Star className="h-4 w-4 text-[#F59E0B] fill-[#F59E0B]" />
              {data.averageRating != null ? data.averageRating.toFixed(1) : 'Chưa có'}
            </span>
            <span>•</span>
            <span>{data.ratingCount} đánh giá</span>
          </div>
        </div>

        {user && isEnrolled && (
          <Button
            variant={formOpen ? 'outline' : 'primary'}
            size="sm"
            leftIcon={<MessageSquarePlus className="h-4 w-4" />}
            onClick={handleOpenReviewForm}
          >
            {data.myReview ? 'Chỉnh sửa đánh giá' : 'Đánh giá khóa học'}
          </Button>
        )}
      </div>

      {formOpen && user && isEnrolled && (
        <form
          onSubmit={handleSubmit}
          className="rounded-[12px] border border-[#DDD6FE] dark:border-[#4C3488] bg-[#FAF8FF] dark:bg-[#1D133A] p-5 space-y-4"
        >
          <div className="space-y-2">
            <label className="block text-[13.5px] font-semibold text-[#171329] dark:text-[#F8FAFC]">
              Mức độ hài lòng của bạn
            </label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoveredStar(star)}
                  onMouseLeave={() => setHoveredStar(null)}
                  aria-label={`${star} sao`}
                  className="p-1 rounded-md hover:scale-110 transition-transform"
                >
                  <Star
                    className={cn(
                      'h-6 w-6 transition-colors',
                      star <= displayStar
                        ? 'text-[#F59E0B] fill-[#F59E0B]'
                        : 'text-[#CBD5E1] dark:text-[#475569]'
                    )}
                  />
                </button>
              ))}
              <span className="ml-2 text-[13px] font-medium text-[#6D28D9] dark:text-[#C4B5FD]">
                {displayStar}/5 sao
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="course-review-comment"
              className="block text-[13.5px] font-semibold text-[#171329] dark:text-[#F8FAFC]"
            >
              Nhận xét (tùy chọn)
            </label>
            <textarea
              id="course-review-comment"
              rows={3}
              maxLength={1000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Chia sẻ cảm nhận của bạn về nội dung, bài giảng hoặc bài tập trong khóa học..."
              className="w-full rounded-[8px] border border-[#E5E1EF] dark:border-[#362666] bg-white dark:bg-[#140D2B] px-3.5 py-2.5 text-[13.5px] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#94A3B8] focus:border-[#6D28D9] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setFormOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" size="sm" loading={submitting}>
              {data.myReview ? 'Cập nhật đánh giá' : 'Gửi đánh giá'}
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="rounded-[12px] border border-[#E5E7EB] dark:border-[#362666] bg-white dark:bg-[#241747] p-6 text-center text-[13.5px] text-[#64748B]">
          Đang tải đánh giá...
        </div>
      ) : data.reviews.length === 0 ? (
        <div className="rounded-[12px] border border-dashed border-[#E5E1EF] dark:border-[#362666] bg-[#FAFAFC] dark:bg-[#1D133A]/50 p-6 text-center text-[13.5px] text-[#64748B] dark:text-[#94A3B8]">
          Chưa có đánh giá nào cho khóa học này. Hãy là người đầu tiên chia sẻ cảm nhận!
        </div>
      ) : (
        <div className="space-y-3">
          {data.reviews.map((rev) => (
            <div
              key={rev.id}
              className="rounded-[12px] border border-[#E5E7EB] dark:border-[#362666] bg-white dark:bg-[#241747] p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar name={rev.userFullName} src={rev.userAvatarUrl} size="sm" />
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                      {rev.userFullName}
                    </p>
                    <p className="text-[11.5px] text-[#64748B] dark:text-[#94A3B8]">
                      {formatRelativeTime(rev.updatedAt)}
                    </p>
                  </div>
                </div>

                <div className="inline-flex items-center gap-0.5 shrink-0">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={cn(
                        'h-3.5 w-3.5',
                        star <= rev.rating
                          ? 'text-[#F59E0B] fill-[#F59E0B]'
                          : 'text-[#E2E8F0] dark:text-[#362666]'
                      )}
                    />
                  ))}
                </div>
              </div>

              {rev.comment && (
                <p className="pl-10 text-[13.5px] text-[#334155] dark:text-[#CBD5E1] leading-relaxed whitespace-pre-line">
                  {rev.comment}
                </p>
              )}

              {rev.adminReply && (
                <div className="ml-6 sm:ml-10 pl-3.5 border-l-2 border-[#C4B5FD] dark:border-[#5B21B6]">
                  <div className="rounded-[8px] border border-[#EDE9FE] dark:border-[#362666] bg-[#FAF8FF] dark:bg-[#1D133A] p-3 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11.5px]">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#6D28D9] dark:text-[#C4B5FD]">
                        <CornerDownRight className="h-3.5 w-3.5 shrink-0" />
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                        <span>Phản hồi từ Quản trị viên</span>
                      </span>
                      {rev.adminRepliedAt && (
                        <span className="text-[#64748B] dark:text-[#94A3B8]">
                          {formatRelativeTime(rev.adminRepliedAt)}
                        </span>
                      )}
                    </div>
                    <p className="pl-5 text-[13px] text-[#334155] dark:text-[#CBD5E1] leading-relaxed whitespace-pre-line">
                      {rev.adminReply}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
