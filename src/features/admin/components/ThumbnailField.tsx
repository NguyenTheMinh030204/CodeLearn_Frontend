import { useRef, useState, type ChangeEvent } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { adminService } from '@/services';
import { Button } from '@/shared/components/ui/Button';
import { FormField } from '@/shared/components/ui/FormField';
import { cn } from '@/shared/utils/cn';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_THUMBNAIL_BYTES = 2 * 1024 * 1024;

export interface ThumbnailFieldProps {
  id: string;
  label?: string;
  value: string;
  onChange: (nextUrl: string) => void;
  aspect?: 'square' | 'landscape';
}

export function ThumbnailField({
  id,
  label = 'Ảnh đại diện',
  value,
  onChange,
  aspect = 'landscape',
}: ThumbnailFieldProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError('');
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setUploadError('Chỉ hỗ trợ ảnh định dạng .jpg, .jpeg, .png hoặc .webp.');
      return;
    }
    if (file.size > MAX_THUMBNAIL_BYTES) {
      setUploadError('Dung lượng ảnh tối đa 2MB.');
      return;
    }

    setUploading(true);
    try {
      const uploadedUrl = await adminService.uploadThumbnail(file);
      onChange(uploadedUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Tải ảnh lên thất bại.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <FormField label={label} htmlFor={id} error={uploadError || undefined}>
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-3">
          <div
            className={cn(
              'overflow-hidden rounded-[8px] border border-[#E5E1EF] bg-[#F8FAFC] flex items-center justify-center shrink-0',
              aspect === 'square' ? 'h-16 w-16' : 'h-16 w-28'
            )}
          >
            {value ? (
              <img src={value} alt="Xem trước ảnh" className="h-full w-full object-cover" />
            ) : (
              <span className="text-[11px] font-mono text-[#94A3B8]">Chưa có ảnh</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              id={id}
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => void handleFileChange(e)}
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={uploading}
              leftIcon={<ImagePlus className="h-4 w-4" />}
              onClick={() => fileInputRef.current?.click()}
            >
              Tải ảnh từ máy
            </Button>
            {value && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-[#D45656]"
                disabled={uploading}
                leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                onClick={() => {
                  setUploadError('');
                  onChange('');
                }}
              >
                Xóa ảnh
              </Button>
            )}
          </div>
        </div>

        <p className="text-[11.5px] text-[#64748B]">
          Hỗ trợ tải ảnh từ máy định dạng .jpg, .jpeg, .png, .webp (tối đa 2MB).
        </p>
      </div>
    </FormField>
  );
}
