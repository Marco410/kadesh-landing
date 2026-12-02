"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Tabs, Tab } from "@heroui/tabs";
import { HugeiconsIcon } from "@hugeicons/react";
import { EyeIcon, ViewOffIcon } from "@hugeicons/core-free-icons";
import { useLogin, useRegister } from "../../../components/auth/hooks";
import GoogleAuthSection from "kadesh/components/auth/GoogleAuthSection";
import AuthShell, { AUTH_LINK_CLASS } from "kadesh/components/auth/AuthShell";
import { Routes } from "kadesh/core/routes";

function LoginPageContent() {
  const searchParams = useSearchParams();
  const redirectPath = searchParams.get("redirect") || null;
  const initialTab = searchParams.get("tab") || "login";

  const [selectedTab, setSelectedTab] = useState(initialTab);
  const [successMessage, setSuccessMessage] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const {
    email: loginEmail,
    setEmail: setLoginEmail,
    password: loginPassword,
    setPassword: setLoginPassword,
    error: loginError,
    loading: loginLoading,
    handleSubmit: handleLogin,
  } = useLogin({ redirectTo: redirectPath });

  const {
    name: registerName,
    setName: setRegisterName,
    lastName: registerLastName,
    setLastName: setRegisterLastName,
    email: registerEmail,
    setEmail: setRegisterEmail,
    phone: registerPhone,
    setPhone: setRegisterPhone,
    password: registerPassword,
    setPassword: setRegisterPassword,
    confirmPassword: registerConfirmPassword,
    setConfirmPassword: setRegisterConfirmPassword,
    error: registerError,
    loading: registerLoading,
    handleSubmit: handleRegister,
  } = useRegister({
    redirectTo: redirectPath,
    onAutoLoginFailed: () => {
      setSelectedTab("login");
      setSuccessMessage(
        "Cuenta creada. Inicia sesión con tu correo y contraseña.",
      );
    },
  });

  return (
    <AuthShell>
            {/* Tabs */}
            <Tabs
              selectedKey={selectedTab}
              onSelectionChange={(key) => {
                setSelectedTab(key as string);
                setSuccessMessage("");
              }}
              className="w-full"
              classNames={{
                tabList:
                  "w-full bg-[#f5f5f5] dark:bg-[#2a2a2a] rounded-lg p-1 gap-1",
                tab: "flex-1 text-sm font-semibold rounded-md transition-all duration-200 data-[selected=true]:bg-orange-500 dark:data-[selected=true]:bg-orange-500 data-[selected=true]:text-white dark:data-[selected=true]:text-white data-[hover=true]:bg-[#e8e8e8] dark:data-[hover=true]:bg-[#353535] data-[selected=false]:text-[#616161] dark:data-[selected=false]:text-[#b0b0b0]",
                tabContent:
                  "data-[selected=true]:!text-white dark:data-[selected=true]:!text-white data-[selected=false]:text-[#616161] dark:data-[selected=false]:text-[#b0b0b0]",
                panel: "mt-6",
              }}
            >
              <Tab key="login" title="Iniciar sesión">
                <form
                  onSubmit={(e) => {
                    setSuccessMessage("");
                    handleLogin(e, loginEmail, loginPassword);
                  }}
                  className="space-y-5"
                >
                  {successMessage && (
                    <div className="p-4 rounded-xl bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-300 text-sm font-medium">
                      {successMessage}
                    </div>
                  )}
                  {loginError && (
                    <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm font-medium">
                      {loginError}
                    </div>
                  )}

                  <div className="space-y-2">
                    <label
                      htmlFor="login-email"
                      className="block text-sm font-medium text-[#212121] dark:text-[#ffffff]"
                    >
                      Correo electrónico <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      placeholder="tu@kadesh.com.mx"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      required
                      className="w-full px-4 py-3 rounded-xl border border-[#e0e0e0] dark:border-[#3a3a3a] bg-white dark:bg-[#121212] text-[#212121] dark:text-[#ffffff] placeholder:text-[#616161] dark:placeholder:text-[#b0b0b0] focus:outline-none focus:ring-2 focus:ring-orange-500 dark:focus:ring-orange-400 focus:border-transparent transition-all"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between gap-3">
                      <label
                        htmlFor="login-password"
                        className="block text-sm font-medium text-[#212121] dark:text-[#ffffff]"
                      >
                        Contraseña <span className="text-red-500">*</span>
                      </label>
                      <Link
                        href={Routes.auth.forgotPassword(loginEmail.trim() || undefined)}
                        className={`${AUTH_LINK_CLASS} text-sm py-1`}
                      >
                        ¿Olvidaste tu contraseña?
                      </Link>
                    </div>
                    <div className="relative">
                      <input
                        id="login-password"
                        type={showLoginPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        required
                        className="w-full px-4 py-3 pr-12 rounded-xl border border-[#e0e0e0] dark:border-[#3a3a3a] bg-white dark:bg-[#121212] text-[#212121] dark:text-[#ffffff] placeholder:text-[#616161] dark:placeholder:text-[#b0b0b0] focus:outline-none focus:ring-2 focus:ring-orange-500 dark:focus:ring-orange-400 focus:border-transparent transition-all"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowLoginPassword((prev) => !prev)
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#616161] dark:text-[#b0b0b0] hover:text-[#212121] dark:hover:text-[#ffffff] hover:bg-[#f0f0f0] dark:hover:bg-[#2a2a2a] transition-colors focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 dark:focus:ring-offset-[#1e1e1e]"
                        aria-label={
                          showLoginPassword
                            ? "Ocultar contraseña"
                            : "Mostrar contraseña"
                        }
                      >
                        <HugeiconsIcon
                          icon={showLoginPassword ? ViewOffIcon : EyeIcon}
                          className="size-5"
                        />
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loginLoading}
                    className="w-full bg-orange-500 hover:bg-orange-600 dark:bg-orange-500 dark:hover:bg-orange-600 text-white font-semibold text-base h-12 rounded-xl shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:bg-orange-500 dark:disabled:hover:bg-orange-500"
                  >
                    {loginLoading ? (
                      <>
                        <svg
                          className="animate-spin h-5 w-5 text-white"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          ></circle>
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
                        </svg>
                        <span>Iniciando sesión...</span>
                      </>
                    ) : (
                      "Iniciar sesión"
                    )}
                  </button>

                  <GoogleAuthSection redirectTo={redirectPath} />
                </form>
              </Tab>

              <Tab key="register" title="Registrarse">
                <form onSubmit={handleRegister} className="space-y-5">
                  {registerError && (
                    <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm font-medium">
                      {registerError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label
                        htmlFor="register-name"
                        className="block text-sm font-medium text-[#212121] dark:text-[#ffffff]"
                      >
                        Nombre <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="register-name"
                        type="text"
                        placeholder="Antonio"
                        value={registerName}
                        onChange={(e) => setRegisterName(e.target.value)}
                        required
                        className="w-full px-4 py-3 rounded-xl border border-[#e0e0e0] dark:border-[#3a3a3a] bg-white dark:bg-[#121212] text-[#212121] dark:text-[#ffffff] placeholder:text-[#616161] dark:placeholder:text-[#b0b0b0] focus:outline-none focus:ring-2 focus:ring-orange-500 dark:focus:ring-orange-400 focus:border-transparent transition-all"
                      />
                    </div>

                    <div className="space-y-2">
                      <label
                        htmlFor="register-lastname"
                        className="block text-sm font-medium text-[#212121] dark:text-[#ffffff]"
                      >
                        Apellido paterno <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="register-lastname"
                        type="text"
                        placeholder="Pérez"
                        value={registerLastName}
                        onChange={(e) => setRegisterLastName(e.target.value)}
                        required
                        className="w-full px-4 py-3 rounded-xl border border-[#e0e0e0] dark:border-[#3a3a3a] bg-white dark:bg-[#121212] text-[#212121] dark:text-[#ffffff] placeholder:text-[#616161] dark:placeholder:text-[#b0b0b0] focus:outline-none focus:ring-2 focus:ring-orange-500 dark:focus:ring-orange-400 focus:border-transparent transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="register-email"
                      className="block text-sm font-medium text-[#212121] dark:text-[#ffffff]"
                    >
                      Correo electrónico <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="register-email"
                      type="email"
                      placeholder="tu@kadesh.com.mx"
                      value={registerEmail}
                      onChange={(e) => setRegisterEmail(e.target.value)}
                      required
                      className="w-full px-4 py-3 rounded-xl border border-[#e0e0e0] dark:border-[#3a3a3a] bg-white dark:bg-[#121212] text-[#212121] dark:text-[#ffffff] placeholder:text-[#616161] dark:placeholder:text-[#b0b0b0] focus:outline-none focus:ring-2 focus:ring-orange-500 dark:focus:ring-orange-400 focus:border-transparent transition-all"
                    />
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="register-phone"
                      className="block text-sm font-medium text-[#212121] dark:text-[#ffffff]"
                    >
                      Teléfono
                    </label>
                    <input
                      id="register-phone"
                      type="tel"
                      placeholder="+52 55 1234 5678 (opcional)"
                      value={registerPhone}
                      onChange={(e) => setRegisterPhone(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-[#e0e0e0] dark:border-[#3a3a3a] bg-white dark:bg-[#121212] text-[#212121] dark:text-[#ffffff] placeholder:text-[#616161] dark:placeholder:text-[#b0b0b0] focus:outline-none focus:ring-2 focus:ring-orange-500 dark:focus:ring-orange-400 focus:border-transparent transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label
                        htmlFor="register-password"
                        className="block text-sm font-medium text-[#212121] dark:text-[#ffffff]"
                      >
                        Contraseña <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="register-password"
                        type="password"
                        placeholder="••••••••"
                        value={registerPassword}
                        onChange={(e) => setRegisterPassword(e.target.value)}
                        required
                        className="w-full px-4 py-3 rounded-xl border border-[#e0e0e0] dark:border-[#3a3a3a] bg-white dark:bg-[#121212] text-[#212121] dark:text-[#ffffff] placeholder:text-[#616161] dark:placeholder:text-[#b0b0b0] focus:outline-none focus:ring-2 focus:ring-orange-500 dark:focus:ring-orange-400 focus:border-transparent transition-all"
                      />
                    </div>

                    <div className="space-y-2">
                      <label
                        htmlFor="register-confirm-password"
                        className="block text-sm font-medium text-[#212121] dark:text-[#ffffff]"
                      >
                        Confirmar contraseña{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="register-confirm-password"
                        type="password"
                        placeholder="••••••••"
                        value={registerConfirmPassword}
                        onChange={(e) =>
                          setRegisterConfirmPassword(e.target.value)
                        }
                        required
                        className="w-full px-4 py-3 rounded-xl border border-[#e0e0e0] dark:border-[#3a3a3a] bg-white dark:bg-[#121212] text-[#212121] dark:text-[#ffffff] placeholder:text-[#616161] dark:placeholder:text-[#b0b0b0] focus:outline-none focus:ring-2 focus:ring-orange-500 dark:focus:ring-orange-400 focus:border-transparent transition-all"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={registerLoading}
                    className="w-full bg-orange-500 hover:bg-orange-600 dark:bg-orange-500 dark:hover:bg-orange-600 text-white font-semibold text-base h-12 rounded-xl shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:bg-orange-500 dark:disabled:hover:bg-orange-500"
                  >
                    {registerLoading ? (
                      <>
                        <svg
                          className="animate-spin h-5 w-5 text-white"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          ></circle>
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
                        </svg>
                        <span>Registrando...</span>
                      </>
                    ) : (
                      "Registrarse"
                    )}
                  </button>

                  <GoogleAuthSection redirectTo={redirectPath} />
                </form>
              </Tab>
            </Tabs>
    </AuthShell>
  );
}

function LoginPageFallback() {
  return (
    <div className="min-h-screen flex bg-[#f5f5f5] dark:bg-[#0a0a0a] relative items-center justify-center">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-orange-500" />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginPageFallback />}>
      <LoginPageContent />
    </Suspense>
  );
}
