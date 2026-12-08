const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FULL_NAME_REGEX = /^\p{L}+(?:[ '\-]\p{L}+)*$/u;
const OTP_REGEX = /^\d{6}$/;
const PHONE_FORMATTING_REGEX = /[\s().-]+/g;
const VIETNAMESE_PHONE_REGEX = /^(0\d{9}|\+84\d{9})$/;
const PASSWORD_UPPER_REGEX = /\p{Lu}/u;
const PASSWORD_LOWER_REGEX = /\p{Ll}/u;
const PASSWORD_DIGIT_REGEX = /\p{Nd}/u;
const ALLOWED_AVATAR_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export function validateEmail(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return 'Vui lòng nhập địa chỉ email.';
  if (trimmed.length > 254) return 'Email không được vượt quá 254 ký tự.';
  if (/\s/.test(trimmed)) return 'Email không được chứa khoảng trắng.';
  if (!EMAIL_REGEX.test(trimmed)) return 'Định dạng email không hợp lệ.';

  const atIndex = trimmed.indexOf('@');
  const localPart = trimmed.slice(0, atIndex);
  const domainPart = trimmed.slice(atIndex + 1);
  if (localPart.length > 64) return 'Phần tên email trước @ không được vượt quá 64 ký tự.';
  if (domainPart.startsWith('.') || domainPart.endsWith('.')) return 'Định dạng email không hợp lệ.';

  return undefined;
}

export function validateFullName(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return 'Vui lòng nhập họ và tên.';
  if (trimmed.length < 2) return 'Họ và tên phải có ít nhất 2 ký tự.';
  if (trimmed.length > 100) return 'Họ và tên không được vượt quá 100 ký tự.';
  if (!FULL_NAME_REGEX.test(trimmed)) {
    return "Họ và tên chỉ được chứa chữ cái, khoảng trắng, dấu gạch nối (-) hoặc dấu nháy đơn (').";
  }
  return undefined;
}

export interface PasswordRuleCheck {
  id: string;
  label: string;
  passed: boolean;
}

export function getPasswordRuleChecks(value: string): PasswordRuleCheck[] {
  return [
    {
      id: 'length',
      label: 'Từ 8 đến 128 ký tự',
      passed: value.length >= 8 && value.length <= 128,
    },
    {
      id: 'upper',
      label: 'Ít nhất 1 chữ in hoa (A-Z)',
      passed: PASSWORD_UPPER_REGEX.test(value),
    },
    {
      id: 'lower',
      label: 'Ít nhất 1 chữ in thường (a-z)',
      passed: PASSWORD_LOWER_REGEX.test(value),
    },
    {
      id: 'digit',
      label: 'Ít nhất 1 chữ số (0-9)',
      passed: PASSWORD_DIGIT_REGEX.test(value),
    },
    {
      id: 'noSpace',
      label: 'Không chứa khoảng trắng',
      passed: value.length > 0 && !/\s/.test(value),
    },
  ];
}

export function validatePassword(value: string, label = 'Mật khẩu'): string | undefined {
  if (!value) return `Vui lòng nhập ${label.toLowerCase()}.`;
  if (value.length < 8) return `${label} phải có ít nhất 8 ký tự.`;
  if (value.length > 128) return `${label} không được vượt quá 128 ký tự.`;
  if (/\s/.test(value)) return `${label} không được chứa khoảng trắng.`;
  if (
    !PASSWORD_UPPER_REGEX.test(value) ||
    !PASSWORD_LOWER_REGEX.test(value) ||
    !PASSWORD_DIGIT_REGEX.test(value)
  ) {
    return `${label} phải có ít nhất 1 chữ hoa, 1 chữ thường và 1 chữ số.`;
  }
  return undefined;
}

export function validateLoginPassword(value: string): string | undefined {
  if (!value) return 'Vui lòng nhập mật khẩu.';
  if (value.length > 128) return 'Mật khẩu không được vượt quá 128 ký tự.';
  return undefined;
}

export function validateConfirmPassword(password: string, confirmPassword: string): string | undefined {
  if (!confirmPassword) return 'Vui lòng xác nhận mật khẩu.';
  if (confirmPassword !== password) return 'Mật khẩu xác nhận không khớp.';
  return undefined;
}

export function validateOtp(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return 'Vui lòng nhập mã OTP.';
  if (!OTP_REGEX.test(trimmed)) return 'Mã OTP phải gồm đúng 6 chữ số.';
  return undefined;
}

export function normalizePhoneNumber(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const stripped = trimmed.replace(PHONE_FORMATTING_REGEX, '');
  if (trimmed.length > 30 || !VIETNAMESE_PHONE_REGEX.test(stripped)) {
    return trimmed;
  }
  return stripped.startsWith('+84') ? `0${stripped.slice(3)}` : stripped;
}

export function validatePhoneNumber(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const stripped = trimmed.replace(PHONE_FORMATTING_REGEX, '');
  if (trimmed.length > 30 || !VIETNAMESE_PHONE_REGEX.test(stripped)) {
    return 'Số điện thoại không hợp lệ (ví dụ: 0987654321 hoặc +84987654321).';
  }
  return undefined;
}

export function validateDateOfBirth(value: string): string | undefined {
  if (!value) return undefined;
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return 'Ngày sinh không hợp lệ.';

  const minDate = new Date('1900-01-01T00:00:00');
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  if (parsed < minDate || parsed > today) {
    return 'Ngày sinh phải nằm trong khoảng từ 01/01/1900 đến hôm nay.';
  }
  return undefined;
}

export function validateAvatarFile(file: File): string | undefined {
  const name = file.name.toLowerCase();
  const hasValidExt = ALLOWED_AVATAR_EXTENSIONS.some((ext) => name.endsWith(ext));
  if (!hasValidExt) {
    return 'Chỉ hỗ trợ định dạng ảnh .jpg, .jpeg, .png hoặc .webp.';
  }
  if (file.size <= 0 || file.size > MAX_AVATAR_BYTES) {
    return 'Dung lượng ảnh đại diện phải nhỏ hơn hoặc bằng 2MB.';
  }
  return undefined;
}
