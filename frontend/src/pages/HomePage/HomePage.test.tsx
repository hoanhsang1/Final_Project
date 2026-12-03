import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import { beforeEach } from 'vitest';
import { routes } from '../../router';
import { useAuthStore } from '../../stores/authStore';

beforeEach(() => {
  localStorage.clear();
  useAuthStore.setState({
    userId: null,
    username: null,
    role: null,
    backendRoles: [],
    permissions: [],
    isAuthenticated: false,
    mustChangePassword: false,
  });
});

function renderAt(path: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}

describe('HomePage', () => {
  it('chưa đăng nhập thì về trang đăng nhập', () => {
    const router = renderAt('/trang-chu');
    expect(router.state.location.pathname).toBe('/dang-nhap');
  });

  it('đã đăng nhập nhưng chưa có quyền thì thấy lời giải thích và nút đăng xuất', () => {
    useAuthStore.setState({
      isAuthenticated: true,
      backendRoles: ['TEACHER'],
      permissions: [],
      role: 'teacher',
    });
    renderAt('/trang-chu');

    expect(screen.getByText('Tài khoản chưa được gán quyền')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Đăng xuất' })).toBeInTheDocument();
  });

  it('quản trị hệ thống vào thẳng khu vực quản trị', () => {
    useAuthStore.setState({
      isAuthenticated: true,
      backendRoles: ['SUPER_ADMIN'],
      permissions: [],
      role: 'platform-admin',
    });
    const router = renderAt('/trang-chu');
    expect(router.state.location.pathname).toBe('/quan-tri');
  });
});
