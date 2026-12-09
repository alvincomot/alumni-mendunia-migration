import { createContext, lazy, Suspense, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import * as Dialog from "@radix-ui/react-dialog";
import { Building2, ChevronLeft, LoaderCircle } from "lucide-react";
import { api, errorMessage, type School, type User } from "./lib/api";
import { authDestination, canAccess } from "./lib/auth-policy";
import { AuthRequestPage, TokenRedeemPage } from "./pages/auth-mail";
import { DataSkeleton, PasswordInput } from "./components/ui";
import { DashboardIcon, type DashboardIconName } from "./components/dashboard-icon";

const DashboardPage = lazy(() => import("./pages/dashboard").then((module) => ({ default: module.DashboardPage })));
const RecordsPage = lazy(() => import("./pages/records").then((module) => ({ default: module.RecordsPage })));
const RecordDetail = lazy(() => import("./pages/records").then((module) => ({ default: module.RecordDetail })));
const AlumniRegistrationPage = lazy(() => import("./pages/alumni-form").then((module) => ({ default: module.AlumniRegistrationPage })));
const StudentRegistrationPage = lazy(() => import("./pages/student-form").then((module) => ({ default: module.StudentRegistrationPage })));
const SchoolsPage = lazy(() => import("./pages/schools").then((module) => ({ default: module.SchoolsPage })));
const ReportsPage = lazy(() => import("./pages/reports").then((module) => ({ default: module.ReportsPage })));
const UsersPage = lazy(() => import("./pages/users").then((module) => ({ default: module.UsersPage })));
const MonitoringPage = lazy(() => import("./pages/monitoring").then((module) => ({ default: module.MonitoringPage })));

type AuthState = { user: User | null; loading: boolean; refresh: () => Promise<User | null>; clear: () => void };
const AuthContext = createContext<AuthState | null>(null);
function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("AuthProvider missing");
  return value;
}

function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  async function refresh() {
    try {
      const { data } = await api.get<{ user: User }>("/api/auth/me");
      setUser(data.user);
      return data.user;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    let active = true;
    api
      .get<{ user: User }>("/api/auth/me")
      .then(({ data }) => {
        if (active) setUser(data.user);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  return <AuthContext.Provider value={{ user, loading, refresh, clear: () => setUser(null) }}>{children}</AuthContext.Provider>;
}
function LoadingScreen() {
  return (
    <main className="loading-screen" role="status" aria-busy="true">
      <LoaderCircle className="spin" aria-hidden="true" /> Memeriksa sesi Anda...
    </main>
  );
}
function PageLoading() {
  return <DataSkeleton kind="table" label="Memuat halaman..." />;
}
function Protected() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/auth/login" replace state={{ from: location.pathname }} />;
  return user.must_change_password ? <Navigate to="/auth/update-password" replace /> : <Outlet />;
}

type Mode = "school" | "dinas";
function LoginPage() {
  const { user, loading, refresh } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("school");
  const [npsn, setNpsn] = useState("");
  const [school, setSchool] = useState<School | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const busy = useRef(false);
  const passwordRef = useRef<HTMLInputElement>(null);
  const npsnRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (school?.status === "ACTIVE") passwordRef.current?.focus();
  }, [school]);
  if (loading) return <LoadingScreen />;
  if (user) return <Navigate to={authDestination(user)} replace />;
  function switchMode(next: Mode) {
    if (pending) return;
    setMode(next);
    setError("");
    setPassword("");
    setSchool(null);
    setEmail("");
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    if (mode === "school" && !school && !/^\d{8}$/.test(npsn)) {
      setError("NPSN harus terdiri dari 8 digit.");
      npsnRef.current?.focus();
      return;
    }
    busy.current = true;
    setPending(true);
    setError("");
    try {
      await api.get("/sanctum/csrf-cookie");
      if (mode === "school" && !school) {
        const result = await api.post<{ school: School }>("/api/auth/schools/resolve", { npsn });
        setSchool(result.data.school);
      } else {
        const identity = mode === "school" ? school?.npsn : email.trim();
        if (!identity || !password) {
          setError("Identitas dan kata sandi wajib diisi.");
          return;
        }
        const result = await api.post<{ success: boolean; redirectTo: string }>("/api/auth/login", { mode, identity, password });
        const sessionUser = await refresh();
        if (!sessionUser) {
          setError("Login diterima, tetapi sesi belum dapat diverifikasi. Coba masuk kembali.");
          return;
        }
        navigate(result.data.redirectTo === "/auth/update-password" ? "/auth/update-password" : "/dashboard", { replace: true });
      }
    } catch (cause) {
      setError(errorMessage(cause, mode === "school" && !school ? "Sekolah tidak ditemukan." : "Identitas atau kata sandi tidak valid."));
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  const schoolDescription = !school
    ? "Masukkan NPSN untuk masuk atau mengaktifkan akun sekolah."
    : school.status === "ACTIVE"
      ? "Masukkan kata sandi akun sekolah untuk melanjutkan."
      : school.status === "SUSPENDED"
        ? "Akun sekolah ini sedang dinonaktifkan."
        : "Akun sekolah belum aktif. Lanjutkan aktivasi melalui email sekolah.";
  const pendingLabel = mode === "school" && !school ? "Memeriksa NPSN..." : "Masuk...";
  return (
    <main className="login-layout">
      <section className="login-hero" aria-labelledby="product-statement">
        <div className="login-statement relative z-10 my-auto max-w-xl">
          <h1 id="product-statement" className="login-hero-title text-8xl font-extrabold">
            <span className="block text-8xl">Alumni</span>
            <span className="block text-8xl">SMK</span>
            <span className="block text-8xl">Mendunia</span>
          </h1>
        </div>
        <small>&copy; 2026 Dinas Pendidikan Provinsi DKI Jakarta. All Rights Reserved.</small>
      </section>
      <section className="login-panel">
        <div className="login-card">
          <p className="eyebrow">PORTAL RESMI BIDANG SMK</p>
          <h1>Masuk ke sistem</h1>
          <p className="supporting">{mode === "school" ? schoolDescription : "Gunakan akun yang telah dibuat oleh Dinas."}</p>
          <fieldset className="mode-tabs">
            <legend className="sr-only">Jenis akun</legend>
            <button
              type="button"
              aria-pressed={mode === "school"}
              className={mode === "school" ? "selected" : ""}
              onClick={() => switchMode("school")}
              disabled={pending}>
              Sekolah
            </button>
            <button
              type="button"
              aria-pressed={mode === "dinas"}
              className={mode === "dinas" ? "selected" : ""}
              onClick={() => switchMode("dinas")}
              disabled={pending}>
              Dinas
            </button>
          </fieldset>
          <form onSubmit={submit} aria-busy={pending} noValidate>
            {mode === "school" && !school && (
              <div className="field">
                <label htmlFor="school-npsn">NPSN</label>
                <input
                  ref={npsnRef}
                  id="school-npsn"
                  inputMode="numeric"
                  autoComplete="username"
                  maxLength={8}
                  value={npsn}
                  disabled={pending}
                  aria-invalid={Boolean(error) || undefined}
                  aria-describedby={error ? "login-error" : undefined}
                  onChange={(event) => {
                    setNpsn(event.target.value.replace(/\D/g, "").slice(0, 8));
                    setError("");
                  }}
                  placeholder="Masukkan 8 digit NPSN"
                />
              </div>
            )}
            {mode === "school" && school && (
              <>
                <button
                  type="button"
                  className="back-button"
                  onClick={() => {
                    setSchool(null);
                    setPassword("");
                    setError("");
                    requestAnimationFrame(() => npsnRef.current?.focus());
                  }}
                  disabled={pending}>
                  <ChevronLeft size={17} /> Kembali
                </button>
                <div className="school-identity">
                  <Building2 size={22} aria-hidden="true" />
                  <div>
                    <strong>{school.name}</strong>
                    <small>NPSN: {school.npsn}</small>
                  </div>
                </div>
              </>
            )}
            {mode === "dinas" && (
              <div className="field">
                <label htmlFor="dinas-email">Email</label>
                <input
                  id="dinas-email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError("");
                  }}
                  disabled={pending}
                  aria-invalid={Boolean(error) || undefined}
                  aria-describedby={error ? "login-error" : undefined}
                  placeholder="nama@instansi.com"
                />
              </div>
            )}
            {(mode === "dinas" || school?.status === "ACTIVE") && (
              <div className="field">
                <label htmlFor="login-password">Kata sandi</label>
                <PasswordInput
                  id="login-password"
                  value={password}
                  onChange={(value) => {
                    setPassword(value);
                    setError("");
                  }}
                  disabled={pending}
                  inputRef={passwordRef}
                  autoComplete="current-password"
                  required
                  invalid={Boolean(error)}
                  describedBy={error ? "login-error" : undefined}
                />
              </div>
            )}
            {mode === "school" && school?.status === "ACTIVE" && (
              <Link className="auth-help-link" to={`/auth/school-recovery?npsn=${encodeURIComponent(school.npsn)}`}>
                Lupa kata sandi?
              </Link>
            )}
            {mode === "dinas" && (
              <Link className="auth-help-link" to="/auth/dinas-recovery">
                Lupa kata sandi?
              </Link>
            )}
            {school && school.status !== "ACTIVE" && (
              <p className="account-state" role="status">
                {school.status === "SUSPENDED"
                  ? "Hubungi Dinas Pendidikan untuk bantuan akses."
                  : "Akun sekolah belum aktif. Minta tautan aktivasi melalui email sekolah."}
              </p>
            )}
            {school && (school.status === "UNCLAIMED" || school.status === "PENDING_ACTIVATION") && (
              <Link className="auth-help-link" to={`/auth/school-activation?npsn=${encodeURIComponent(school.npsn)}`}>
                Kirim tautan aktivasi
              </Link>
            )}
            {error && (
              <p className="form-error" id="login-error" role="alert">
                {error}
              </p>
            )}
            {(!school || mode === "dinas" || school.status === "ACTIVE") && (
              <button className="primary-button full-width" type="submit" disabled={pending}>
                {pending && <LoaderCircle className="spin" size={17} aria-hidden="true" />}
                <span>{pending ? pendingLabel : mode === "school" && !school ? "Lanjutkan" : "Masuk"}</span>
              </button>
            )}
          </form>
        </div>
      </section>
    </main>
  );
}
function UpdatePasswordPage() {
  const { user, loading, refresh, clear } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmationRef = useRef<HTMLInputElement>(null);
  if (new URLSearchParams(location.search).has("flow") || new URLSearchParams(location.search).has("token") || location.hash)
    return <TokenRedeemPage />;
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/auth/login" replace />;
  if (!user.must_change_password) return <Navigate to="/dashboard" replace />;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (password.length < 8 || password.length > 128) {
      setError("Kata sandi baru harus 8 sampai 128 karakter.");
      passwordRef.current?.focus();
      return;
    }
    if (password !== confirmation) {
      setError("Konfirmasi kata sandi harus sama dengan kata sandi baru.");
      confirmationRef.current?.focus();
      return;
    }
    setPending(true);
    setError("");
    try {
      await api.post("/api/auth/update-password", { password, password_confirmation: confirmation });
      const updatedUser = await refresh();
      if (!updatedUser || updatedUser.must_change_password) {
        setError("Sesi belum mencerminkan kata sandi baru. Muat ulang halaman sebelum melanjutkan.");
        return;
      }
      navigate("/dashboard", { replace: true });
    } catch (cause) {
      setError(errorMessage(cause, "Kata sandi belum dapat diperbarui."));
      passwordRef.current?.focus();
    } finally {
      setPending(false);
    }
  }
  async function logout() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      await api.post("/api/auth/logout");
      clear();
      navigate("/auth/login", { replace: true });
    } catch (cause) {
      setError(errorMessage(cause, "Gagal keluar. Coba kembali."));
    } finally {
      setPending(false);
    }
  }
  return (
    <main className="password-page">
      <section className="login-card">
        <div className="auth-brand-compact">
          <img src="/images/smk-bisa-hebat.webp" alt="SMK Bisa Hebat" width="92" height="60" />
          <span>Alumni Mendunia</span>
        </div>
        <p className="eyebrow">KEAMANAN AKUN</p>
        <h1>Buat kata sandi baru</h1>
        <p className="supporting">Perbarui kata sandi sebelum melanjutkan ke dashboard.</p>
        <form onSubmit={submit} aria-busy={pending}>
          <div className="field">
            <label htmlFor="new-password">Kata sandi baru</label>
            <PasswordInput
              id="new-password"
              value={password}
              onChange={(value) => {
                setPassword(value);
                setError("");
              }}
              disabled={pending}
              autoComplete="new-password"
              inputRef={passwordRef}
              minLength={8}
              maxLength={128}
              required
              invalid={Boolean(error)}
              describedBy={error ? "update-password-error" : "new-password-hint"}
            />
            <p className="field-hint" id="new-password-hint">
              Gunakan 8 sampai 128 karakter.
            </p>
          </div>
          <div className="field">
            <label htmlFor="confirm-password">Konfirmasi kata sandi</label>
            <PasswordInput
              id="confirm-password"
              value={confirmation}
              onChange={(value) => {
                setConfirmation(value);
                setError("");
              }}
              disabled={pending}
              autoComplete="new-password"
              inputRef={confirmationRef}
              minLength={8}
              maxLength={128}
              required
              invalid={Boolean(error)}
              describedBy={error ? "update-password-error" : undefined}
            />
          </div>
          {error && (
            <p className="form-error" id="update-password-error" role="alert">
              {error}
            </p>
          )}
          <button className="primary-button full-width" type="submit" disabled={pending}>
            {pending && <LoaderCircle className="spin" size={17} aria-hidden="true" />}
            <span>{pending ? "Menyimpan kata sandi..." : "Simpan kata sandi"}</span>
          </button>
        </form>
        <button className="back-button password-exit" type="button" onClick={() => void logout()} disabled={pending}>
          Keluar dari akun
        </button>
      </section>
    </main>
  );
}

const items: ReadonlyArray<{ path: string; label: string; icon: DashboardIconName }> = [
  { path: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { path: "/dashboard/alumni", label: "Data Alumni", icon: "alumni" },
  { path: "/dashboard/murid-aktif", label: "Data Murid Aktif", icon: "book" },
  { path: "/dashboard/schools", label: "Manajemen Sekolah", icon: "building" },
  { path: "/dashboard/users", label: "Manajemen Pengguna", icon: "users" },
  { path: "/dashboard/reports", label: "Laporan", icon: "chart" },
  { path: "/dashboard/monitoring", label: "Monitoring Sistem", icon: "activity" },
];
function DashboardShell() {
  const { user, clear } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [globalSearch, setGlobalSearch] = useState("");
  const trackedPath = useRef("");
  const mainContentRef = useRef<HTMLElement>(null);
  const previousPath = useRef(location.pathname);
  useEffect(() => {
    if (!user || !canAccess(user.role, location.pathname)) return;
    const visit = `${user.id}:${location.pathname}`;
    if (trackedPath.current === visit) return;
    trackedPath.current = visit;
    void api.post("/api/monitoring/pageview", { path: location.pathname }).catch(() => {
      // Telemetri bersifat non-blocking dan tidak boleh menghambat navigasi utama.
    });
  }, [user, location.pathname]);
  useEffect(() => {
    if (previousPath.current === location.pathname) return;
    previousPath.current = location.pathname;
    requestAnimationFrame(() => mainContentRef.current?.focus());
  }, [location.pathname]);
  if (!user) return null;
  const allowed = items.filter((item) => canAccess(user.role, item.path));
  const navigation = (closeAfterNavigation = false) => (
    <>
      <Link to="/dashboard" className="brand" onClick={() => closeAfterNavigation && setMenuOpen(false)} aria-label="Buka Dashboard">
        <img src="/images/smk-bisa-hebat.webp" alt="SMK Bisa Hebat" width="400" height="262" />
        <span>Alumni Mendunia</span>
      </Link>
      <nav>
        {allowed.map((item) => {
          const active = location.pathname === item.path || (item.path !== "/dashboard" && location.pathname.startsWith(item.path + "/"));
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-link ${active ? "active" : ""}`}
              aria-current={active ? "page" : undefined}
              onClick={() => closeAfterNavigation && setMenuOpen(false)}>
              <DashboardIcon name={item.icon} />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <p className="sidebar-footer">
        Dinas Pendidikan
        <br />
        Provinsi DKI Jakarta
      </p>
    </>
  );
  async function logout() {
    if (signingOut) return;
    setSigningOut(true);
    setLogoutError("");
    try {
      await api.post("/api/auth/logout");
      clear();
      navigate("/auth/login", { replace: true });
    } catch (cause) {
      setLogoutError(errorMessage(cause, "Gagal keluar. Coba kembali."));
    } finally {
      setSigningOut(false);
    }
  }
  function searchAlumni(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = globalSearch.trim();
    navigate(query ? `/dashboard/alumni?q=${encodeURIComponent(query)}` : "/dashboard/alumni");
  }
  return (
    <div className="dashboard-layout">
      <a className="skip-link" href="#main-content">
        Lewati ke konten
      </a>
      <aside className="sidebar desktop-sidebar" aria-label="Navigasi utama">
        {navigation()}
      </aside>
      <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
        <div className="dashboard-body">
          <header className="topbar">
            <Dialog.Trigger asChild>
              <button className="icon-button mobile-menu" aria-label="Buka navigasi">
                <DashboardIcon name="menu" />
              </button>
            </Dialog.Trigger>
            <span className="mobile-menu-spacer" aria-hidden="true" />
            <form className="search-box" role="search" onSubmit={searchAlumni}>
              <DashboardIcon name="search" />
              <label className="sr-only" htmlFor="global-alumni-search">
                Cari data alumni
              </label>
              <input
                id="global-alumni-search"
                type="search"
                value={globalSearch}
                onChange={(event) => setGlobalSearch(event.target.value)}
                maxLength={150}
                placeholder="Cari data alumni..."
              />
              <button className="sr-only" type="submit">
                Cari alumni
              </button>
            </form>
            <div className="topbar-account">
              <span className="avatar" aria-hidden="true">
                {user.full_name
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((part) => part[0]?.toUpperCase())
                  .join("")}
              </span>
              <div>
                <strong>{user.full_name}</strong>
                <small>
                  {user.school_name ||
                    (user.role === "admin_dinas" ? "Admin Dinas" : user.role === "viewer_dinas" ? "Viewer Dinas" : "Petugas Sekolah")}
                </small>
              </div>
            </div>
            <button className="outline-button topbar-logout" onClick={() => void logout()} disabled={signingOut}>
              <span>{signingOut ? "Keluar..." : "Keluar"}</span>
            </button>
          </header>
          {logoutError && (
            <p role="alert" className="shell-error">
              {logoutError}
            </p>
          )}
          <main ref={mainContentRef} id="main-content" tabIndex={-1}>
            <div className="page-content">
              <Suspense fallback={<PageLoading />}>
                <Outlet context={user} />
              </Suspense>
            </div>
          </main>
        </div>
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content className="mobile-nav">
            <Dialog.Title className="sr-only">Navigasi utama</Dialog.Title>
            <Dialog.Description className="sr-only">Pilih halaman Alumni Mendunia.</Dialog.Description>
            <Dialog.Close asChild>
              <button className="icon-button mobile-nav-close" aria-label="Tutup navigasi">
                <DashboardIcon name="close" />
              </button>
            </Dialog.Close>
            {navigation(true)}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/auth/login" element={<LoginPage />} />
          <Route path="/auth/school-activation" element={<AuthRequestPage kind="school-activation" />} />
          <Route path="/auth/school-recovery" element={<AuthRequestPage kind="school-recovery" />} />
          <Route path="/auth/dinas-recovery" element={<AuthRequestPage kind="dinas-recovery" />} />
          <Route path="/auth/update-password" element={<UpdatePasswordPage />} />
          <Route element={<Protected />}>
            <Route path="/dashboard" element={<DashboardShell />}>
              <Route index element={<DashboardPage />} />
              <Route path="alumni" element={<RecordsPage kind="alumni" />} />
              <Route path="alumni/new" element={<AlumniRegistrationPage />} />
              <Route path="alumni/:id" element={<RecordDetail kind="alumni" />} />
              <Route path="murid-aktif" element={<RecordsPage kind="students" />} />
              <Route path="murid-aktif/new" element={<StudentRegistrationPage />} />
              <Route path="murid-aktif/:id" element={<RecordDetail kind="students" />} />
              <Route path="schools" element={<SchoolsPage />} />
              <Route path="users" element={<UsersPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="monitoring" element={<MonitoringPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
