import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Calendar, CheckCircle2, ExternalLink, KeyRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { env } from '@/config/env';
import { ProfileAvatarModal } from '@/features/client/components/ProfileAvatarModal';
import {
  ProfileOverviewCard,
  type ProfileLearningStats,
} from '@/features/client/components/ProfileOverviewCard';
import { analyticsService, authService } from '@/services';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { useToast } from '@/shared/components/feedback/Toast';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Button } from '@/shared/components/ui/Button';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { Select } from '@/shared/components/ui/Select';
import { Textarea } from '@/shared/components/ui/Textarea';
import type { UserGender } from '@/shared/types/user.types';
import {
  validateAvatarFile,
  validateDateOfBirth,
  validateFullName,
  validatePhoneNumber,
} from '@/shared/utils/validation';

function isoToVnDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return '';
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function vnDateToIso(vn: string): string | null {
  const trimmed = vn.trim();
  if (!trimmed) return '';
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return `${match[3]}-${match[2]}-${match[1]}`;
}

export function ProfilePage({ embedded = false }: { embedded?: boolean } = {}) {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const datePickerRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber ?? '');
  const [gender, setGender] = useState<UserGender | ''>(user?.gender ?? '');
  const [dateOfBirth, setDateOfBirth] = useState(user?.dateOfBirth ?? '');
  const [dobInput, setDobInput] = useState(isoToVnDate(user?.dateOfBirth));
  const [bio, setBio] = useState(user?.bio ?? '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatarUrl ?? null);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  // Avatar modal state
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [stats, setStats] = useState<ProfileLearningStats | null>(null);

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

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  if (!user) return null;

  const initialDobDisplay = isoToVnDate(user.dateOfBirth);
  const hasChanges =
    fullName.trim() !== (user.fullName ?? '').trim() ||
    (phoneNumber.trim() || null) !== (user.phoneNumber ?? null) ||
    (gender || null) !== (user.gender ?? null) ||
    dobInput.trim() !== initialDobDisplay ||
    (bio.trim() || null) !== (user.bio ?? null);

  const markTouched = (field: string) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  const getDobValidationError = (rawDob: string): string | undefined => {
    const trimmed = rawDob.trim();
    if (!trimmed) return undefined;
    const parsedIso = vnDateToIso(trimmed);
    if (parsedIso === null) {
      return 'Ngày sinh không đúng định dạng dd/MM/yyyy.';
    }
    return validateDateOfBirth(parsedIso);
  };

  const isNameDirty = fullName.trim() !== (user.fullName ?? '').trim();
  const isPhoneDirty = (phoneNumber.trim() || null) !== (user.phoneNumber ?? null);
  const isDobDirty = dobInput.trim() !== initialDobDisplay;

  const liveFullNameError =
    isNameDirty || touched.fullName || fieldErrors.fullName
      ? validateFullName(fullName)
      : undefined;
  const liveFullNameValid = isNameDirty && fullName.trim().length > 0 && !validateFullName(fullName);

  const phoneTrimmed = phoneNumber.trim();
  const livePhoneError =
    isPhoneDirty || touched.phoneNumber || fieldErrors.phoneNumber
      ? validatePhoneNumber(phoneNumber)
      : undefined;
  const livePhoneValid = isPhoneDirty && phoneTrimmed.length > 0 && !validatePhoneNumber(phoneNumber);

  const dobTrimmed = dobInput.trim();
  const shouldCheckDob =
    (isDobDirty && dobTrimmed.length === 10) ||
    Boolean(touched.dateOfBirth) ||
    Boolean(fieldErrors.dateOfBirth);
  const liveDobError = shouldCheckDob ? getDobValidationError(dobInput) : undefined;
  const liveDobValid = isDobDirty && dobTrimmed.length === 10 && !getDobValidationError(dobInput);

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleResetForm = () => {
    setFullName(user.fullName ?? '');
    setPhoneNumber(user.phoneNumber ?? '');
    setGender(user.gender ?? '');
    setDateOfBirth(user.dateOfBirth ?? '');
    setDobInput(isoToVnDate(user.dateOfBirth));
    setBio(user.bio ?? '');
    setFieldErrors({});
    setTouched({});
  };

  const handleDobTextChange = (raw: string) => {
    setDobInput(raw);
    clearFieldError('dateOfBirth');
    const converted = vnDateToIso(raw);
    if (converted !== null) {
      setDateOfBirth(converted);
    }
  };

  const handleNativeDateChange = (iso: string) => {
    setDateOfBirth(iso);
    setDobInput(isoToVnDate(iso));
    clearFieldError('dateOfBirth');
  };

  const openNativeDatePicker = () => {
    const picker = datePickerRef.current;
    if (!picker) return;
    if (typeof picker.showPicker === 'function') {
      picker.showPicker();
    } else {
      picker.focus();
      picker.click();
    }
  };

  const openAvatarModal = () => {
    setAvatarError('');
    setSelectedFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    setAvatarModalOpen(true);
  };

  const closeAvatarModal = () => {
    if (uploadingAvatar) return;
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    setSelectedFile(null);
    setAvatarError('');
    setAvatarModalOpen(false);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const fileErr = validateAvatarFile(file);
    if (fileErr) {
      setAvatarError(fileErr);
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setAvatarError('');
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleUploadAvatar = async () => {
    if (!selectedFile) return;
    setUploadingAvatar(true);
    setAvatarError('');
    try {
      const uploadedUrl = await authService.uploadAvatar(selectedFile);
      setAvatarUrl(uploadedUrl);
      if (!env.useMock) {
        refreshUser({ ...user, avatarUrl: uploadedUrl });
      }
      showToast('Cập nhật ảnh đại diện thành công.', 'success');
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
      setSelectedFile(null);
      setAvatarModalOpen(false);
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'Tải ảnh đại diện thất bại.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setUploadingAvatar(true);
    setAvatarError('');
    try {
      const updated = await authService.updateProfile(user.id, {
        fullName: user.fullName,
        phoneNumber: user.phoneNumber,
        gender: user.gender,
        dateOfBirth: user.dateOfBirth,
        bio: user.bio,
        avatarUrl: '',
      });
      setAvatarUrl(updated.avatarUrl);
      refreshUser(updated);
      showToast('Đã xóa ảnh đại diện.', 'success');
      closeAvatarModal();
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'Không thể xóa ảnh đại diện.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!hasChanges) return;

    setTouched({ fullName: true, phoneNumber: true, dateOfBirth: true });
    const errors: Record<string, string> = {};
    const nameErr = validateFullName(fullName);
    const phoneErr = validatePhoneNumber(phoneNumber);
    if (nameErr) errors.fullName = nameErr;
    if (phoneErr) errors.phoneNumber = phoneErr;

    const parsedIsoDob = vnDateToIso(dobInput);
    if (parsedIsoDob === null) {
      errors.dateOfBirth = 'Ngày sinh không đúng định dạng dd/MM/yyyy.';
    } else {
      const dobErr = validateDateOfBirth(parsedIsoDob);
      if (dobErr) errors.dateOfBirth = dobErr;
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const finalDob = parsedIsoDob || null;

    setSaving(true);
    try {
      const updated = await authService.updateProfile(user.id, {
        fullName,
        phoneNumber: phoneNumber || null,
        gender: gender || null,
        dateOfBirth: finalDob,
        bio: bio || null,
        avatarUrl,
      });
      refreshUser(updated);
      setFullName(updated.fullName);
      setPhoneNumber(updated.phoneNumber ?? '');
      setGender(updated.gender ?? '');
      setDateOfBirth(updated.dateOfBirth ?? '');
      setDobInput(isoToVnDate(updated.dateOfBirth));
      setBio(updated.bio ?? '');
      setTouched({});
      showToast('Cập nhật hồ sơ thành công.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Cập nhật thất bại.';
      const errorCode = (err as { errorCode?: string } | null)?.errorCode;
      if (errorCode === 'PHONE_NUMBER_ALREADY_EXISTS' || msg.toLowerCase().includes('số điện thoại')) {
        setFieldErrors((prev) => ({ ...prev, phoneNumber: msg }));
      }
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {!embedded && (
        <Breadcrumb
          items={[
            { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
            { label: 'Hồ sơ cá nhân' },
          ]}
        />
      )}

      <PageHeader
        title="Hồ sơ cá nhân"
        description="Quản lý thông tin tài khoản và theo dõi quá trình học tập của bạn."
        className="border-[#E8E7EF] dark:border-[#1E293B]"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link to={ROUTES.PUBLIC_PROFILE(user.id)}>
              <Button variant="outline" size="sm" leftIcon={<ExternalLink className="h-4 w-4" />}>
                Hồ sơ công khai
              </Button>
            </Link>
            <Link to={ROUTES.CLIENT.CHANGE_PASSWORD}>
              <Button variant="outline" size="sm" leftIcon={<KeyRound className="h-4 w-4" />}>
                Đổi mật khẩu
              </Button>
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-[316px_minmax(0,1fr)] gap-6 items-start">
        <ProfileOverviewCard
          user={user}
          avatarUrl={avatarUrl}
          stats={stats}
          onEditAvatar={openAvatarModal}
        />

        <section className="rounded-[10px] border border-[#E8E7EF] dark:border-[#1E293B] bg-white dark:bg-[#111827] shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <form onSubmit={handleSubmit} noValidate>
            {/* Section A: Personal Information */}
            <div className="p-6 space-y-5">
              <div>
                <h2 className="text-[16px] font-semibold text-[#202033] dark:text-[#F1F5F9]">
                  Thông tin cá nhân
                </h2>
                <p className="mt-1 text-[13px] text-[#777789] dark:text-[#94A3B8]">
                  Cập nhật thông tin cơ bản của tài khoản.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-4">
                <FormField
                  label="Họ và tên"
                  htmlFor="prof-name"
                  required
                  error={liveFullNameError}
                  success={liveFullNameValid ? 'Họ và tên hợp lệ' : undefined}
                >
                  <Input
                    id="prof-name"
                    placeholder="Nguyễn Văn A"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      clearFieldError('fullName');
                    }}
                    onBlur={() => markTouched('fullName')}
                    error={Boolean(liveFullNameError)}
                    rightAddon={
                      liveFullNameValid ? (
                        <CheckCircle2 className="h-4 w-4 text-[#16A34A] dark:text-[#4ADE80]" />
                      ) : undefined
                    }
                  />
                </FormField>

                <FormField
                  label="Số điện thoại"
                  htmlFor="prof-phone"
                  error={livePhoneError}
                  success={livePhoneValid ? 'Số điện thoại hợp lệ' : undefined}
                >
                  <Input
                    id="prof-phone"
                    type="tel"
                    placeholder="0987 654 321 hoặc +84987654321"
                    value={phoneNumber}
                    onChange={(e) => {
                      setPhoneNumber(e.target.value);
                      clearFieldError('phoneNumber');
                    }}
                    onBlur={() => markTouched('phoneNumber')}
                    error={Boolean(livePhoneError)}
                    rightAddon={
                      livePhoneValid ? (
                        <CheckCircle2 className="h-4 w-4 text-[#16A34A] dark:text-[#4ADE80]" />
                      ) : undefined
                    }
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

                <FormField
                  label="Ngày sinh"
                  htmlFor="prof-dob"
                  error={liveDobError}
                  success={liveDobValid ? 'Ngày sinh hợp lệ' : undefined}
                >
                  <div className="relative">
                    <Input
                      id="prof-dob"
                      placeholder="dd/MM/yyyy"
                      value={dobInput}
                      onChange={(e) => handleDobTextChange(e.target.value)}
                      onBlur={() => markTouched('dateOfBirth')}
                      error={Boolean(liveDobError)}
                      rightAddon={
                        <button
                          type="button"
                          onClick={openNativeDatePicker}
                          aria-label="Chọn ngày sinh"
                          title="Chọn ngày sinh"
                          className="text-[#777789] hover:text-[#6D28D9] dark:text-[#94A3B8] dark:hover:text-[#A855F7] transition-colors cursor-pointer"
                        >
                          <Calendar className="h-4 w-4" />
                        </button>
                      }
                    />
                    <input
                      ref={datePickerRef}
                      type="date"
                      tabIndex={-1}
                      aria-hidden="true"
                      min="1900-01-01"
                      max={new Date().toISOString().slice(0, 10)}
                      value={dateOfBirth}
                      onChange={(e) => handleNativeDateChange(e.target.value)}
                      className="sr-only"
                    />
                  </div>
                </FormField>
              </div>
            </div>

            {/* Section B: Bio */}
            <div className="p-6 border-t border-[#E8E7EF] dark:border-[#1E293B] space-y-4">
              <div>
                <h2 className="text-[16px] font-semibold text-[#202033] dark:text-[#F1F5F9]">
                  Giới thiệu bản thân
                </h2>
                <p className="mt-1 text-[13px] text-[#777789] dark:text-[#94A3B8]">
                  Chia sẻ mục tiêu học tập và lĩnh vực lập trình bạn quan tâm.
                </p>
              </div>

              <FormField label="Mô tả ngắn" htmlFor="prof-bio">
                <Textarea
                  id="prof-bio"
                  rows={4}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Ví dụ: Mình đang tập trung học cấu trúc dữ liệu, thuật toán và phát triển web với ASP.NET Core & React..."
                />
              </FormField>
            </div>

            {/* Section C: Save action */}
            <div className="px-6 py-4 border-t border-[#E8E7EF] dark:border-[#1E293B] bg-[#FAFAFD] dark:bg-[#0F172A]/50 rounded-b-[10px] flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="text-[12.5px] text-[#777789] dark:text-[#94A3B8]">
                {hasChanges ? 'Bạn có thay đổi chưa được lưu.' : 'Mọi thông tin đã được cập nhật.'}
              </p>

              <div className="flex items-center justify-end gap-2.5 w-full sm:w-auto">
                {hasChanges && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="md"
                    disabled={saving}
                    onClick={handleResetForm}
                  >
                    Đặt lại
                  </Button>
                )}
                <Button
                  type="submit"
                  size="md"
                  loading={saving}
                  disabled={!hasChanges || saving}
                  className="w-full sm:w-auto"
                >
                  Lưu thay đổi
                </Button>
              </div>
            </div>
          </form>
        </section>
      </div>

      <ProfileAvatarModal
        open={avatarModalOpen}
        fullName={user.fullName}
        avatarUrl={avatarUrl}
        previewUrl={previewUrl}
        selectedFile={selectedFile}
        avatarError={avatarError}
        uploading={uploadingAvatar}
        fileInputRef={fileInputRef}
        onClose={closeAvatarModal}
        onFileChange={handleFileChange}
        onUpload={handleUploadAvatar}
        onRemove={handleRemoveAvatar}
      />
    </div>
  );
}
