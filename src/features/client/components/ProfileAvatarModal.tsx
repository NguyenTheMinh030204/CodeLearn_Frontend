import type { ChangeEvent, RefObject } from 'react';
import { ImagePlus, Info, RotateCcw } from 'lucide-react';
import { Avatar } from '@/shared/components/ui/Avatar';
import { Button } from '@/shared/components/ui/Button';
import { Modal } from '@/shared/components/ui/Modal';

export interface ProfileAvatarModalProps {
  open: boolean;
  fullName: string;
  avatarUrl: string | null;
  previewUrl: string | null;
  selectedFile: File | null;
  avatarError: string;
  uploading: boolean;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onClose: () => void;
  onFileChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onUpload: () => void;
  onRemove: () => void;
}

export function ProfileAvatarModal({
  open,
  fullName,
  avatarUrl,
  previewUrl,
  selectedFile,
  avatarError,
  uploading,
  fileInputRef,
  onClose,
  onFileChange,
  onUpload,
  onRemove,
}: ProfileAvatarModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="Cập nhật ảnh đại diện" size="md">
      <div className="space-y-5">
        <div className="flex flex-col items-center gap-3">
          <div className="h-28 w-28 rounded-full overflow-hidden border border-[#E8E7EF] dark:border-[#334155] bg-[#F8F8FC] dark:bg-[#0F172A] flex items-center justify-center">
            {previewUrl || avatarUrl ? (
              <img
                src={previewUrl ?? avatarUrl ?? ''}
                alt="Xem trước ảnh đại diện"
                className="h-full w-full object-cover"
              />
            ) : (
              <Avatar name={fullName} src={null} size="lg" className="h-full w-full text-[28px]" />
            )}
          </div>
          <p className="text-[12.5px] text-[#777789] dark:text-[#94A3B8]">
            {selectedFile
              ? `Đã chọn: ${selectedFile.name} (${(selectedFile.size / 1024).toFixed(0)} KB)`
              : 'Ảnh đại diện hiện tại'}
          </p>
        </div>

        <div className="p-3.5 rounded-[8px] border border-[#E5E1EF] dark:border-[#362666] bg-[#F8F6FE] dark:bg-[#2E1065]/30 text-[12.5px] text-[#4C1D95] dark:text-[#D8B4FE] space-y-1">
          <div className="flex items-center gap-1.5 font-semibold">
            <Info className="h-4 w-4 text-[#6D28D9] dark:text-[#A855F7] shrink-0" />
            <span>Quy định ảnh đại diện</span>
          </div>
          <ul className="list-disc pl-5 space-y-0.5">
            <li>
              Định dạng hợp lệ: <strong>.jpg, .jpeg, .png, .webp</strong>.
            </li>
            <li>
              Dung lượng tối đa: <strong>2MB</strong>.
            </li>
            <li>Khuyến nghị ảnh vuông (tỷ lệ 1:1) để hiển thị rõ nét nhất.</li>
          </ul>
        </div>

        {avatarError && (
          <div
            role="alert"
            className="p-3 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] text-[13px] text-[#DC4545]"
          >
            {avatarError}
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={onFileChange}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E8E7EF] dark:border-[#1E293B]">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={uploading}
              leftIcon={<ImagePlus className="h-4 w-4" />}
              onClick={() => fileInputRef.current?.click()}
            >
              Chọn ảnh từ máy tính
            </Button>
            {avatarUrl && !selectedFile && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={uploading}
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                onClick={onRemove}
              >
                Xóa ảnh
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={onClose}>
              Hủy
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!selectedFile}
              loading={uploading}
              onClick={onUpload}
            >
              Lưu ảnh
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
