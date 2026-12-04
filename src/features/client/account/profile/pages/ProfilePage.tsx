import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Check, ImagePlus, KeyRound, RotateCcw, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { analyticsService, authService } from '@/services';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { useToast } from '@/shared/components/feedback/Toast';
import { Avatar } from '@/shared/components/ui/Avatar';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { Select } from '@/shared/components/ui/Select';
import { Textarea } from '@/shared/components/ui/Textarea';
import type { UserGender } from '@/shared/types/user.types';
import { cn } from '@/shared/utils/cn';
import { formatDate } from '@/shared/utils/format';

function createSvgAvatar(bg: string, ring: string, fg: string, label: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="20" fill="${bg}"/><rect x="6" y="6" width="108" height="108" rx="16" fill="none" stroke="${ring}" stroke-width="2"/><text x="60" y="69" text-anchor="middle" font-family="Inter,ui-sans-serif,system-ui,sans-serif" font-size="34" font-weight="700" letter-spacing="-1" fill="${fg}">${label}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const PRESET_AVATARS = [
  { id: 'av-1', label: 'Slate', url: createSvgAvatar('#0F172A', '#334155', '#F8FAFC', 'DEV') },
  { id: 'av-2', label: 'Cobalt', url: createSvgAvatar('#1E3A8A', '#3B82F6', '#EFF6FF', 'C#') },
  { id: 'av-3', label: 'Teal', url: createSvgAvatar('#134E4A', '#14B8A6', '#F0FDFA', 'JS') },
  { id: 'av-4', label: 'Emerald', url: createSvgAvatar('#14532D', '#22C55E', '#F0FDF4', 'SQL') },
  { id: 'av-5', label: 'Violet', url: createSvgAvatar('#3B0764', '#8B5CF6', '#F5F3FF', 'DSA') },
  { id: 'av-6', label: 'Graphite', url: createSvgAvatar('#1F2937', '#4B5563', '#E5E7EB', 'API') },
  { id: 'av-7', label: 'Amber', url: createSvgAvatar('#451A03', '#D97706', '#FEF3C7', 'GIT') },
  { id: 'av-8', label: 'Indigo', url: createSvgAvatar('#1E1B4B', '#6366F1', '#E0E7FF', 'PY') },
];

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber ?? '');
  const [gender, setGender] = useState<UserGender | ''>(user?.gender ?? '');
  const [dateOfBirth, setDateOfBirth] = useState(user?.dateOfBirth ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatarUrl ?? null);
  const [saving, setSaving] = useState(false);

  const [stats, setStats] = useState<{
    totalPoints: number;
    solvedCount: number;
    lessonsCompleted: number;
  } | null>(null);

  useEffect(() => {
    if (!user) return;
    setAvatarUrl(user.avatarUrl ?? null);
    analyticsService.getAchievements(user.id).then((res) => {
      setStats({
        totalPoints: res.totalPoints,
        solvedCount: res.solvedCount,
        lessonsCompleted: res.lessonsCompleted,
      });
    });
  }, [user?.id]);

  if (!user) return null;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Vui lòng chọn tệp hình ảnh hợp lệ (PNG, JPG, WebP, GIF).', 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast('Dung lượng ảnh tối đa là 2MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
        showToast('Đã tải ảnh xem trước. Nhấn "Lưu thay đổi" để áp dụng.', 'info');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      showToast('Họ và tên không được để trống.', 'error');
      return;
    }
    setSaving(true);
    try {
      const updated = await authService.updateProfile(user.id, {
        fullName,
        phoneNumber: phoneNumber || null,
        gender: gender || null,
        dateOfBirth: dateOfBirth || null,
        bio: bio || null,
        avatarUrl,
      });
      refreshUser(updated);
      showToast('Cập nhật hồ sơ thành công.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cập nhật thất bại.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hồ sơ cá nhân"
        description="Quản lý thông tin tài khoản, ảnh đại diện và theo dõi thống kê học tập của bạn."
        actions={
          <Link to={ROUTES.CLIENT.CHANGE_PASSWORD}>
            <Button variant="outline" size="sm" leftIcon={<KeyRound className="h-4 w-4" />}>
              Đổi mật khẩu
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <Card padding="lg" className="space-y-5">
          <div className="flex items-center gap-3.5">
            <Avatar name={user.fullName} src={avatarUrl} size="lg" />
            <div className="min-w-0">
              <h2 className="text-[16px] font-semibold text-[#17243A] truncate">{user.fullName}</h2>
              <p className="text-[13px] text-[#637189] truncate">{user.email}</p>
              <Badge tone="brand" className="mt-1.5">
                {user.role}
              </Badge>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E3E9F2] space-y-2.5 text-[13px]">
            <div className="flex justify-between">
              <span className="text-[#637189]">Ngày tham gia</span>
              <span className="font-medium text-[#17243A]">{formatDate(user.createdAt)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#637189]">Điểm tích lũy</span>
              <span className="font-semibold text-[#16834A]">{stats?.totalPoints ?? 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#637189]">Bài tập đã giải</span>
              <span className="font-medium text-[#17243A]">{stats?.solvedCount ?? 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#637189]">Bài học hoàn thành</span>
              <span className="font-medium text-[#17243A]">{stats?.lessonsCompleted ?? 0}</span>
            </div>
          </div>
        </Card>

        <Card padding="lg" className="lg:col-span-2 space-y-6">
          {/* Avatar Picker Section */}
          <div className="p-4 rounded-[10px] border border-[#E3E9F2] bg-[#F7F9FC] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-[15px] font-semibold text-[#123B75]">Ảnh đại diện</h3>
                <p className="text-[12.5px] text-[#637189]">
                  Tải ảnh từ máy tính (PNG/JPG/WebP, tối đa 2MB) hoặc chọn mẫu có sẵn bên dưới.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  leftIcon={<ImagePlus className="h-4 w-4" />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Tải ảnh từ máy tính
                </Button>
                {avatarUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                    onClick={() => setAvatarUrl(null)}
                  >
                    Mặc định
                  </Button>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#475569]">
                <Sparkles className="h-3.5 w-3.5 text-[#1769D2]" />
                <span>Hoặc chọn ảnh đại diện có sẵn:</span>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
                {PRESET_AVATARS.map((preset) => {
                  const selected = avatarUrl === preset.url;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      title={preset.label}
                      aria-label={`Chọn ảnh đại diện ${preset.label}`}
                      onClick={() => setAvatarUrl(preset.url)}
                      className={cn(
                        'relative rounded-[12px] p-1 border transition-all bg-white hover:border-[#1769D2]',
                        selected
                          ? 'border-[#1769D2] ring-2 ring-[#1769D2]/30'
                          : 'border-[#E3E9F2]'
                      )}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        className="w-full aspect-square rounded-[8px] object-cover"
                      />
                      {selected && (
                        <span className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-[#1769D2] text-white flex items-center justify-center shadow-xs">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Profile Info Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <h3 className="text-[16px] font-semibold text-[#123B75]">Cập nhật thông tin</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Họ và tên" htmlFor="prof-name" required>
                <Input
                  id="prof-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </FormField>
              <FormField label="Số điện thoại" htmlFor="prof-phone">
                <Input
                  id="prof-phone"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="0912345678"
                />
              </FormField>
              <FormField label="Giới tính" htmlFor="prof-gender">
                <Select
                  id="prof-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as UserGender | '')}
                  placeholder="Chọn giới tính"
                  options={[
                    { value: 'Male', label: 'Nam' },
                    { value: 'Female', label: 'Nữ' },
                    { value: 'Other', label: 'Khác' },
                  ]}
                />
              </FormField>
              <FormField label="Ngày sinh" htmlFor="prof-dob">
                <Input
                  id="prof-dob"
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                />
              </FormField>
            </div>
            <FormField label="Giới thiệu ngắn" htmlFor="prof-bio">
              <Textarea
                id="prof-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Mục tiêu học tập hoặc lĩnh vực quan tâm..."
              />
            </FormField>
            <div className="flex justify-end">
              <Button type="submit" loading={saving}>
                Lưu thay đổi
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
