/**
 * @file frontend/admin_page/pages/auth/AdminLoginPage.tsx
 * Chức năng: Giao diện đăng nhập hệ thống quản trị GPA Admin và biểu mẫu khởi tạo Super Admin lần đầu; cho phép để trống mật khẩu để đăng nhập trực tiếp.
 * Liên quan: frontend/admin_page/hooks/useAdminAuth.tsx, frontend/admin_page/server/adminRouter.ts (`/auth/setup`, `/auth/login`).
 * Vị trí: frontend/admin_page/pages/auth/AdminLoginPage.tsx
 */

import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { useAdminAuth } from '../../hooks/useAdminAuth';

/**
 * Chức năng: Component hiển thị form khởi tạo quản trị viên hoặc đăng nhập Admin (không bắt buộc nhập mật khẩu).
 * Liên quan: `AdminApp.tsx` (render khi chưa có `user`), `useAdminAuth` (`setupSuperAdmin`, `login`, `authStatus`).
 * Vị trí: frontend/admin_page/pages/auth/AdminLoginPage.tsx
 */
export const AdminLoginPage: React.FC<{
  onBackStorefront: () => void;
}> = ({ onBackStorefront }) => {
  // Chức năng: Lấy trạng thái hệ thống và các hàm xác thực từ AdminAuthContext.
  // Liên quan: frontend/admin_page/hooks/useAdminAuth.tsx.
  // Vị trí: frontend/admin_page/pages/auth/AdminLoginPage.tsx
  const { authStatus, setupSuperAdmin, login } = useAdminAuth();
  const isFirstRunSetup = Boolean(authStatus?.needsSetup);

  // Chức năng: Khai báo state cho biểu mẫu tạo Super Admin lần đầu và biểu mẫu đăng nhập.
  // Liên quan: `handleSetupSubmit`, `handleLoginSubmit` và các input bên dưới.
  // Vị trí: frontend/admin_page/pages/auth/AdminLoginPage.tsx
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Chức năng: Gửi yêu cầu khởi tạo Super Admin; chỉ kiểm tra độ dài và xác nhận mật khẩu nếu người dùng có nhập mật khẩu (có thể để trống).
  // Liên quan: `POST /api/admin/auth/setup` trong frontend/admin_page/server/adminRouter.ts.
  // Vị trí: frontend/admin_page/pages/auth/AdminLoginPage.tsx
  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmedPassword = password.trim();
    if (trimmedPassword.length > 0 && trimmedPassword.length < 8) {
      setError('Nếu đặt mật khẩu quản trị, cần tối thiểu 8 ký tự (hoặc để trống).');
      return;
    }
    if (trimmedPassword.length > 0 && password !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }
    setSubmitting(true);
    try {
      await setupSuperAdmin({ name, email, phone, password: trimmedPassword });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể thiết lập tài khoản.');
    } finally {
      setSubmitting(false);
    }
  };

  // Chức năng: Gửi yêu cầu đăng nhập Admin; cho phép để trống mật khẩu (và để trống tài khoản nếu muốn vào thẳng quản trị).
  // Liên quan: `POST /api/admin/auth/login` trong frontend/admin_page/server/adminRouter.ts.
  // Vị trí: frontend/admin_page/pages/auth/AdminLoginPage.tsx
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(identifier, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  // Chức năng: Render giao diện thẻ đăng nhập/khởi tạo GPA Admin theo tông màu Đỏ - Đen - Trắng.
  // Liên quan: `onBackStorefront` trong frontend/admin_page/AdminApp.tsx.
  // Vị trí: frontend/admin_page/pages/auth/AdminLoginPage.tsx
  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        {/* Chức năng: Nút quay về trang thương mại điện tử GPA Tools. */}
        {/* Liên quan: `navigateToStorefront` ở frontend/admin_page/hooks/useAdminNavigation.ts. */}
        {/* Vị trí: frontend/admin_page/pages/auth/AdminLoginPage.tsx */}
        <button
          type="button"
          onClick={onBackStorefront}
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#52525B] hover:text-[#DC2626] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Quay về website bán hàng GPA Tools</span>
        </button>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8 shadow-sm">
          {/* Chức năng: Phần đầu thẻ chứa logo chữ G và tiêu đề ngữ cảnh (Thiết lập lần đầu hoặc Đăng nhập). */}
          {/* Liên quan: `isFirstRunSetup`. */}
          {/* Vị trí: frontend/admin_page/pages/auth/AdminLoginPage.tsx */}
          <div className="flex items-center gap-3 border-b border-[#F4F4F5] pb-5">
            <img
              src="/assets/aistudio/Thi_t_k__ch_a_c__t_n_08ed3828.png"
              alt="Logo GPA Tools"
              width={1964}
              height={1964}
              className="h-14 w-14 shrink-0 object-contain"
            />
            <div>
              <h1 className="text-lg font-bold text-[#0A0A0A]">
                {isFirstRunSetup
                  ? 'Thiết lập Quản trị viên đầu tiên'
                  : 'Đăng nhập GPA Admin'}
              </h1>
              <p className="text-xs text-[#71717A]">
                Hệ thống quản trị vận hành GPA Tools & Equipment
              </p>
            </div>
          </div>

          {/* Chức năng: Hộp thông báo hướng dẫn khởi tạo lần đầu khi hệ thống chưa có Super Admin. */}
          {/* Liên quan: `isFirstRunSetup` và `authStatus` ở `useAdminAuth.tsx`. */}
          {/* Vị trí: frontend/admin_page/pages/auth/AdminLoginPage.tsx */}
          {isFirstRunSetup && (
            <div className="mt-4 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3.5 text-xs text-[#1E3A8A]">
              <div className="flex items-center gap-1.5 font-semibold">
                <ShieldCheck className="h-4 w-4 text-[#1D4ED8]" />
                <span>Khởi tạo lần đầu trên máy chủ</span>
              </div>
              <p className="mt-1 leading-relaxed">
                Hệ thống chưa có tài khoản Super Admin. Hãy tạo tài khoản đầu tiên bên dưới; bạn có
                thể đặt mật khẩu hoặc để trống để đăng nhập nhanh vào quản trị.
              </p>
            </div>
          )}

          {/* Chức năng: Hiển thị thông báo lỗi xác thực nếu có. */}
          {/* Liên quan: State `error`. */}
          {/* Vị trí: frontend/admin_page/pages/auth/AdminLoginPage.tsx */}
          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs font-medium text-[#B91C1C]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {isFirstRunSetup ? (
            /* Chức năng: Biểu mẫu thiết lập Super Admin lần đầu (mật khẩu là tùy chọn, có thể để trống). */
            /* Liên quan: `handleSetupSubmit` và `POST /api/admin/auth/setup`. */
            /* Vị trí: frontend/admin_page/pages/auth/AdminLoginPage.tsx */
            <form onSubmit={handleSetupSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="setup-name" className="mb-1.5 block text-xs font-medium text-[#0A0A0A]">
                  Họ tên quản trị viên *
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                  <input
                    id="setup-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ví dụ: Nguyễn Gia Phúc"
                    className="h-10 w-full rounded-lg border border-[#D4D4D8] pr-3 pl-9 text-sm focus:border-[#DC2626] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="setup-email" className="mb-1.5 block text-xs font-medium text-[#0A0A0A]">
                  Email đăng nhập *
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                  <input
                    id="setup-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@gpatools.vn"
                    className="h-10 w-full rounded-lg border border-[#D4D4D8] pr-3 pl-9 text-sm focus:border-[#DC2626] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="setup-phone" className="mb-1.5 block text-xs font-medium text-[#0A0A0A]">
                  Số điện thoại (tùy chọn)
                </label>
                <input
                  id="setup-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="090xxxxxxx"
                  className="h-10 w-full rounded-lg border border-[#D4D4D8] px-3 text-sm focus:border-[#DC2626] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="setup-pass" className="mb-1.5 block text-xs font-medium text-[#0A0A0A]">
                  Mật khẩu (có thể để trống)
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                  <input
                    id="setup-pass"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Để trống hoặc nhập tối thiểu 8 ký tự"
                    className="h-10 w-full rounded-lg border border-[#D4D4D8] pr-10 pl-9 text-sm focus:border-[#DC2626] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#71717A] hover:text-[#0A0A0A] cursor-pointer"
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {password.trim().length > 0 && (
                <div>
                  <label htmlFor="setup-confirm" className="mb-1.5 block text-xs font-medium text-[#0A0A0A]">
                    Xác nhận mật khẩu
                  </label>
                  <input
                    id="setup-confirm"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu"
                    className="h-10 w-full rounded-lg border border-[#D4D4D8] px-3 text-sm focus:border-[#DC2626] focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="h-11 w-full rounded-lg bg-[#DC2626] text-sm font-medium text-white hover:bg-[#B91C1C] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Đang thiết lập...' : 'Tạo Super Admin & Vào hệ thống'}
              </button>
            </form>
          ) : (
            /* Chức năng: Biểu mẫu đăng nhập Admin; cho phép để trống mật khẩu (và tài khoản) để vào trực tiếp. */
            /* Liên quan: `handleLoginSubmit` và `POST /api/admin/auth/login`. */
            /* Vị trí: frontend/admin_page/pages/auth/AdminLoginPage.tsx */
            <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="login-id" className="mb-1.5 block text-xs font-medium text-[#0A0A0A]">
                  Email hoặc Số điện thoại nhân viên (tùy chọn)
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                  <input
                    id="login-id"
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="admin@gpatools.vn (có thể để trống)"
                    className="h-10 w-full rounded-lg border border-[#D4D4D8] pr-3 pl-9 text-sm focus:border-[#DC2626] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-pass" className="mb-1.5 block text-xs font-medium text-[#0A0A0A]">
                  Mật khẩu (có thể để trống)
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                  <input
                    id="login-pass"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Để trống để đăng nhập không cần mật khẩu"
                    className="h-10 w-full rounded-lg border border-[#D4D4D8] pr-10 pl-9 text-sm focus:border-[#DC2626] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#71717A] hover:text-[#0A0A0A] cursor-pointer"
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="h-11 w-full rounded-lg bg-[#DC2626] text-sm font-medium text-white hover:bg-[#B91C1C] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Đang xác thực...' : 'Đăng nhập quản trị'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
