import {
  Banner,
  Button,
  Card,
  Heading,
  HStack,
  Text,
  TextInput,
  VStack,
} from '@astryxdesign/core';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import loginIllustration from '../../assets/auth/login-illustration.png';
import { AppLink } from '../../components/AppLink/AppLink';
import { AuthCard } from '../../components/AuthCard/AuthCard';
import { AuthSwitch } from '../../components/AuthCard/AuthSwitch';
import { login } from '../../features/auth/authApi';
import { landingPathFor } from '../../features/auth/landing';
import { ApiError } from '../../features/platform/errorCodes';
import { useAuthStore } from '../../stores/authStore';
import { useFormState } from '../../hooks/useFormState';

type LoginFormValues = {
  username: string;
  password: string;
};

/**
 * Màn đăng nhập `/dang-nhap`.
 *
 * Trạng thái: **idle** (form trống) · **loading** (nút Đăng nhập) ·
 * **error** (`Banner status="error"`, `role="alert"`) · **success** (điều
 * hướng theo vai trò). Không có empty/no-permission — màn công khai.
 *
 * `NFR-REL-001`: lỗi/timeout chỉ hiện banner đỏ và **giữ nguyên** URL; không
 * bao giờ đi tiếp như đăng nhập thành công.
 */
export default function LoginPage() {
  const navigate = useNavigate();
  // `?het-phien=1` do `SessionWatcher` gắn khi refresh token thất bại.
  const [searchParams] = useSearchParams();
  const sessionExpired = searchParams.get('het-phien') === '1';
  const setSession = useAuthStore((s) => s.setSession);
  const requirePasswordChange = useAuthStore((s) => s.requirePasswordChange);

  /** Lỗi từ backend / lỗi mạng, hiển thị inline trong form. */
  const [formError, setFormError] = useState<string | null>(null);
  /** Thông báo khi đăng nhập OK nhưng vai trò chưa có trang tương ứng. */
  const [notice, setNotice] = useState<string | null>(null);

  const form = useFormState<LoginFormValues>(
    { username: '', password: '' },
    {
      username: (value) => (value.trim() ? undefined : 'Vui lòng nhập tên đăng nhập'),
      password: (value) => (value ? undefined : 'Vui lòng nhập mật khẩu'),
    },
  );

  const loginMutation = useMutation({
    mutationFn: login,
    onSuccess: (res) => {
      setFormError(null);
      setSession(res);

      // Đọc phiên MỚI NHẤT từ store (setSession đã cập nhật xong).
      const state = useAuthStore.getState();
      // Cờ nằm ở claim JWT, KHÔNG nằm trong LoginResponse (giữ nguyên 4 field).
      // Bật cờ rồi dừng — SessionWatcher mount modal cưỡng chế; không điều hướng.
      if (state.mustChangePassword) {
        requirePasswordChange();
        return;
      }
      const to = landingPathFor({
        backendRoles: state.backendRoles,
        permissions: state.permissions,
        role: state.role,
      });
      if (to) {
        navigate(to);
        return;
      }
      setNotice(
        'Đăng nhập thành công, nhưng vai trò của bạn chưa có màn hình ở giai đoạn này. Vui lòng thử lại sau.',
      );
    },
    onError: (error: Error) => {
      // NFR-REL-001: lỗi thì hiển thị rõ, KHÔNG điều hướng, KHÔNG hiện thành công.
      const apiError = error instanceof ApiError ? error : null;
      // Chỉ nhận code DẠNG CHUỖI — backend cũng hay trả số (vd 1006) nhưng số đó
      // KHÔNG phải mã FE dùng, không được mở nhầm modal bắt đổi mật khẩu.
      if (apiError?.code === 'PASSWORD_CHANGE_REQUIRED') {
        setFormError(null);
        requirePasswordChange();
        return;
      }
      if (apiError?.code === 'LOGIN_RATE_LIMITED' || apiError?.status === 429) {
        setFormError('Bạn đã đăng nhập quá nhiều lần. Vui lòng đợi vài phút rồi thử lại.');
        return;
      }
      setFormError(error.message);
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.validate()) return;
    setNotice(null);
    // Backend không có trường "remember" — chỉ gửi 2 field contract yêu cầu.
    loginMutation.mutate({
      username: form.values.username.trim(),
      password: form.values.password,
    });
  };

  const hero = (
    <div className="mems-auth__hero">
      <img
        src={loginIllustration}
        alt=""
        aria-hidden="true"
        className="mems-auth__hero-image"
      />
      <div>
        <Text type="large" weight="semibold" color="inherit" display="block">
          MEMS
        </Text>
        {/* Câu thường thay cho "EDUCATION MANAGEMENT" in hoa + letter-spacing:
            chữ hoa toàn bộ ở 12px đọc chậm hơn và là dấu hiệu landing page. */}
        <Text
          type="supporting"
          color="inherit"
          display="block"
          className="mems-auth__on-brand-muted"
          style={{ marginTop: 'var(--spacing-1)' }}
        >
          Hệ thống quản lý giáo dục theo module
        </Text>
      </div>

      {/* Panel có đúng một câu nói việc người dùng cần làm; khoảng trắng làm
          phần phân cấp thay cho khối "01 / 02 / 03" lợi ích chung chung. */}
      <div>
        <Heading
          level={2}
          type="display-3"
          color="inherit"
          style={{ margin: 0, marginBottom: 'var(--spacing-3)', maxWidth: '16ch' }}
        >
          Quản trị nhà trường trên một hệ thống.
        </Heading>
        <Text
          type="body"
          color="inherit"
          display="block"
          className="mems-auth__on-brand-muted"
          style={{ maxWidth: '30ch' }}
        >
          Đăng nhập bằng tài khoản do quản trị viên tổ chức cấp.
        </Text>
      </div>

      <Text type="supporting" color="inherit" className="mems-auth__on-brand-muted">
        © 2026 MEMS
      </Text>
    </div>
  );

  return (
    <AuthCard variant="split" activeTab="login" title="" subtitle="" hero={hero} rightMaxWidth={1014}>
      <VStack gap={3} className="mems-auth__card">
        <HStack gap={1} align="center">
          <Text type="supporting" color="secondary">
            Tài khoản
          </Text>
          <Text type="supporting" color="secondary">
            /
          </Text>
          <Text type="supporting" weight="medium">
            Đăng nhập
          </Text>
        </HStack>

        <Card padding={6}>
          <VStack gap={4}>
            <div>
              <HStack gap={3} align="center" style={{ marginBottom: 'var(--spacing-2)' }}>
                <div className="mems-auth__mark" aria-hidden="true">
                  M
                </div>
                <Heading level={1}>Đăng nhập</Heading>
              </HStack>
              <Text type="body" color="secondary">
                Chào mừng bạn quay lại hệ thống MEMS
              </Text>
            </div>

            <AuthSwitch current="login" />

            {sessionExpired && (
              <Banner
                status="warning"
                title="Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
                collapsible={false}
                role="status"
              />
            )}

            {formError && (
              <Banner
                status="error"
                title={formError}
                collapsible={false}
                role="alert"
                isDismissable
                onDismiss={() => setFormError(null)}
              />
            )}
            {notice && (
              <Banner
                status="warning"
                title={notice}
                collapsible={false}
                role="status"
                isDismissable
                onDismiss={() => setNotice(null)}
              />
            )}

            <form onSubmit={handleSubmit} noValidate>
              <VStack gap={4}>
                {/* Spec Figma ghi nhãn "Email"; BE/contract + tests hiện dùng
                    username/Tên đăng nhập — giữ contract. */}
                <TextInput
                  label="Tên đăng nhập"
                  value={form.values.username}
                  onChange={(value) => form.setValue('username', value)}
                  autoComplete="username"
                  placeholder="Ví dụ: nguyen.van.a"
                  size="lg"
                  aria-required="true"
                  status={
                    form.errorOf('username')
                      ? { type: 'error', message: form.errorOf('username') }
                      : undefined
                  }
                />

                <TextInput
                  type="password"
                  label="Mật khẩu"
                  value={form.values.password}
                  onChange={(value) => form.setValue('password', value)}
                  autoComplete="current-password"
                  placeholder="Nhập mật khẩu"
                  size="lg"
                  aria-required="true"
                  status={
                    form.errorOf('password')
                      ? { type: 'error', message: form.errorOf('password') }
                      : undefined
                  }
                />

                <HStack justify="end" align="center" gap={2} wrap="wrap">
                  <AppLink to="/quen-mat-khau" type="body" weight="medium">
                    Quên mật khẩu?
                  </AppLink>
                </HStack>

                <Button
                  type="submit"
                  variant="primary"
                  label="Đăng nhập"
                  width="100%"
                  size="lg"
                  isLoading={loginMutation.isPending}
                />
              </VStack>
            </form>

            <Text type="supporting" color="secondary" style={{ textAlign: 'center' }}>
              Không chia sẻ mật khẩu với bất kỳ ai.
            </Text>
          </VStack>
        </Card>

        <HStack justify="center" align="center" gap={1} wrap="wrap">
          <Text type="body" color="secondary">
            Chưa có tài khoản?
          </Text>
          {/* Không đặt `label` (→ `aria-label`): tên của liên kết phải là chữ
              người dùng nhìn thấy ("Đăng ký ngay"), nếu không sẽ phạm 2.5.3
              Label in Name và điều khiển bằng giọng nói cũng trượt. */}
          <AppLink to="/dang-ky" type="body" weight="medium">
            Đăng ký ngay
          </AppLink>
        </HStack>

        <Card variant="muted" padding={3}>
          <Text type="body" weight="medium" display="block">
            Cần hỗ trợ đăng nhập?
          </Text>
          <Text type="body" color="secondary" style={{ marginTop: 'var(--spacing-1)' }}>
            Liên hệ quản trị viên tổ chức để được trợ giúp.
          </Text>
        </Card>

        {/* Không còn lối "xem thử theo vai trò": người dùng thật đăng nhập bằng
            tài khoản của mình. Giữ nguyên route `/xem-thu/:role` cho ảnh chụp và
            kiểm thử nội bộ, nhưng không mời người dùng vào đó nữa. */}
        <Text type="supporting" color="secondary" style={{ textAlign: 'center' }}>
          © MEMS · Hệ thống Quản lý Giáo dục theo Module
        </Text>
      </VStack>
    </AuthCard>
  );
}
