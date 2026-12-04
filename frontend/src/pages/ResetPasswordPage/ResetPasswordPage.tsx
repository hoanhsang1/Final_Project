import { Banner, Button, HStack, Text, TextInput, VStack } from '@astryxdesign/core';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AppLink } from '../../components/AppLink/AppLink';
import { AuthCard } from '../../components/AuthCard/AuthCard';
import { PasswordResetError, resetPassword } from '../../features/auth/authApi';
import { MIN_PASSWORD_LENGTH, validatePassword } from '../../features/auth/passwordPolicy';
import { useFormState } from '../../hooks/useFormState';

type ResetPasswordValues = {
  newPassword: string;
  confirmPassword: string;
};

/**
 * Màn Đặt lại mật khẩu `/dat-lai-mat-khau?token=…` — bước 2 của luồng.
 *
 * Token lấy từ query param vì email gửi ra một **liên kết** — dán link vào
 * trình duyệt hoặc F5 vẫn dùng được. Không có token → màn nhắc xin liên kết mới
 * thay vì hiện form vô nghĩa.
 *
 * Trạng thái: **loading** · **error** (`Banner` đỏ, kèm lối xin liên kết mới
 * khi token hết hạn) · **success** (`Banner` xanh) · nhánh thiếu token.
 * No-permission không áp dụng — màn công khai.
 *
 * BE đã có `POST /api/v1/auth/reset-password` (`D-33`): 204 khi thành công,
 * 400 khi token sai/hết hạn/đã dùng. Nhánh 404 vẫn hiện "chức năng chưa sẵn
 * sàng", KHÔNG giả thành công (`NFR-REL-001`).
 */
export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const [done, setDone] = useState(false);
  const [formError, setFormError] = useState<PasswordResetError | null>(null);

  const resetToken = (searchParams.get('token') ?? '').trim();

  const form = useFormState<ResetPasswordValues>(
    { newPassword: '', confirmPassword: '' },
    {
      newPassword: (value) => {
        if (!value) return 'Vui lòng nhập mật khẩu mới';
        // Cùng chính sách với đăng ký: 12 ký tự, tối đa 72 **byte** UTF-8.
        return validatePassword(value);
      },
      confirmPassword: (value, values) => {
        if (!value) return 'Vui lòng nhập lại mật khẩu';
        return value === values.newPassword ? undefined : 'Mật khẩu nhập lại không khớp';
      },
    },
  );

  const mutation = useMutation({
    mutationFn: (newPassword: string) => resetPassword(resetToken, newPassword),
    onSuccess: () => {
      setFormError(null);
      setDone(true);
    },
    onError: (error) => {
      setDone(false);
      setFormError(
        error instanceof PasswordResetError
          ? error
          : new PasswordResetError('unknown', 'Không đặt lại được mật khẩu. Vui lòng thử lại.'),
      );
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.validate()) return;
    mutation.mutate(form.values.newPassword);
  };

  if (!resetToken) {
    return (
      <AuthCard
        activeTab="login"
        title="Đặt lại mật khẩu"
        subtitle="Cần liên kết trong email để tiếp tục."
      >
        <VStack gap={4}>
          <Banner
            status="warning"
            title="Thiếu liên kết đặt lại mật khẩu"
            description="Liên kết trong email có thể đã bị cắt khi sao chép, hoặc bạn mở sai địa chỉ."
            collapsible={false}
          />
          <AppLink to="/quen-mat-khau" type="body" weight="medium">
            Yêu cầu liên kết mới
          </AppLink>
        </VStack>
      </AuthCard>
    );
  }

  if (done) {
    return (
      <AuthCard
        activeTab="login"
        title="Đặt lại mật khẩu thành công"
        subtitle="Mật khẩu mới đã được lưu."
      >
        <VStack gap={4}>
          <Banner
            status="success"
            role="status"
            title="Bạn có thể đăng nhập bằng mật khẩu mới"
            description="Vì lý do an toàn, các phiên đăng nhập cũ trên thiết bị khác sẽ hết hiệu lực."
            collapsible={false}
          />
          <AppLink to="/dang-nhap" type="body" weight="medium">
            Về trang đăng nhập
          </AppLink>
        </VStack>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      activeTab="login"
      title="Đặt mật khẩu mới"
      subtitle={`Mật khẩu cần ít nhất ${MIN_PASSWORD_LENGTH} ký tự. Không dùng lại mật khẩu cũ.`}
    >
      <VStack gap={4}>
        <form onSubmit={handleSubmit} noValidate>
          <VStack gap={4}>
            <TextInput
              type="password"
              label="Mật khẩu mới"
              value={form.values.newPassword}
              onChange={(value) => form.setValue('newPassword', value)}
              autoComplete="new-password"
              placeholder="Nhập mật khẩu mới"
              isDisabled={mutation.isPending}
              aria-required="true"
              status={
                form.errorOf('newPassword')
                  ? { type: 'error', message: form.errorOf('newPassword') }
                  : undefined
              }
            />

            <TextInput
              type="password"
              label="Nhập lại mật khẩu"
              value={form.values.confirmPassword}
              onChange={(value) => form.setValue('confirmPassword', value)}
              autoComplete="new-password"
              placeholder="Nhập lại mật khẩu mới"
              isDisabled={mutation.isPending}
              aria-required="true"
              status={
                form.errorOf('confirmPassword')
                  ? { type: 'error', message: form.errorOf('confirmPassword') }
                  : undefined
              }
            />

            {formError && (
              <Banner
                status="error"
                title={formError.message}
                collapsible={false}
                role="alert"
              />
            )}

            {/* Chỉ lỗi liên kết/token mới cần xin liên kết mới; mật khẩu trùng cũ
                hay sai chính sách thì sửa ngay trong form. */}
            {(formError?.kind === 'expired' || formError?.kind === 'unavailable') && (
              <HStack justify="center">
                <AppLink to="/quen-mat-khau" type="body" weight="medium">
                  Yêu cầu liên kết mới
                </AppLink>
              </HStack>
            )}

            <Button
              type="submit"
              variant="primary"
              label="Lưu mật khẩu mới"
              width="100%"
              isLoading={mutation.isPending}
            />
          </VStack>
        </form>

        <HStack justify="center" gap={1} wrap="wrap">
          <Text type="body" color="secondary">
            Không muốn đổi?
          </Text>
          <AppLink to="/dang-nhap" type="body" weight="medium">
            Về trang đăng nhập
          </AppLink>
        </HStack>
      </VStack>
    </AuthCard>
  );
}
