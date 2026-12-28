import { ClipboardEvent, KeyboardEvent, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Headset,
  KeyRound,
  Lock,
  ShieldCheck,
  UserCheck,
  UserCog,
  Wrench,
} from 'lucide-react';
import { useSession } from '../../context/SessionContext';
import { getDemoHints, requestAccessRecovery } from '../../api/auth';
import { getDefaultPathForRole } from '../../config/navigation';
import { ApiError, PendingMfaChallenge } from '../../types';
import { Button, ErrorState, FormField, TextInput } from '../../components/ui';

const credentialsSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Ingresa tu correo institucional.')
    .email('Escribe un correo electrónico válido.'),
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres.'),
});

const mfaSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Ingresa el código numérico de 6 dígitos.'),
});

const recoverySchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Ingresa tu correo institucional.')
    .email('Escribe un correo electrónico válido.'),
});

type CredentialsValues = z.infer<typeof credentialsSchema>;
type MfaValues = z.infer<typeof mfaSchema>;
type RecoveryValues = z.infer<typeof recoverySchema>;

type AuthStep = 'credentials' | 'mfa' | 'recovery';

const ACCOUNT_ICONS = [UserCog, Headset, ShieldCheck, Wrench] as const;

export function LoginPage() {
  const { startSignIn, verifyMfaCode, cancelPendingChallenge } = useSession();
  const navigate = useNavigate();

  const [step, setStep] = useState<AuthStep>('credentials');
  const [challenge, setChallenge] = useState<PendingMfaChallenge | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [submitError, setSubmitError] = useState<{ message: string; supportCode: string } | null>(null);
  const [recoveryResult, setRecoveryResult] = useState<{ message: string; supportCode: string } | null>(null);
  const [showDemoHint, setShowDemoHint] = useState(false);
  const [selectedDemoEmail, setSelectedDemoEmail] = useState<string>('');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  const hints = getDemoHints();

  const credForm = useForm<CredentialsValues>({
    resolver: zodResolver(credentialsSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onSubmit',
  });

  const mfaForm = useForm<MfaValues>({
    resolver: zodResolver(mfaSchema),
    defaultValues: { code: '' },
    mode: 'onSubmit',
  });

  const recoveryForm = useForm<RecoveryValues>({
    resolver: zodResolver(recoverySchema),
    defaultValues: { email: '' },
    mode: 'onSubmit',
  });

  const syncOtp = (nextDigits: string[]) => {
    setOtpDigits(nextDigits);
    mfaForm.setValue('code', nextDigits.join(''), {
      shouldValidate: mfaForm.formState.isSubmitted,
    });
  };

  const handleOtpChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, '');
    if (!cleaned) {
      const next = [...otpDigits];
      next[index] = '';
      syncOtp(next);
      return;
    }

    if (cleaned.length > 1) {
      const next = [...otpDigits];
      cleaned
        .slice(0, 6 - index)
        .split('')
        .forEach((char, offset) => {
          next[index + offset] = char;
        });
      syncOtp(next);
      const targetIndex = Math.min(index + cleaned.length, 5);
      otpRefs.current[targetIndex]?.focus();
      return;
    }

    const next = [...otpDigits];
    next[index] = cleaned;
    syncOtp(next);
    if (index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (otpDigits[index]) {
        const next = [...otpDigits];
        next[index] = '';
        syncOtp(next);
      } else if (index > 0) {
        const next = [...otpDigits];
        next[index - 1] = '';
        syncOtp(next);
        otpRefs.current[index - 1]?.focus();
      }
      e.preventDefault();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ['', '', '', '', '', ''];
    pasted.split('').forEach((char, idx) => {
      next[idx] = char;
    });
    syncOtp(next);
    const focusIdx = Math.min(pasted.length, 5);
    otpRefs.current[focusIdx]?.focus();
  };

  const handleCredentialsSubmit = async (values: CredentialsValues) => {
    setSubmitError(null);
    try {
      const nextChallenge = await startSignIn(values);
      setChallenge(nextChallenge);
      setOtpDigits(['', '', '', '', '', '']);
      mfaForm.reset({ code: '' });
      setStep('mfa');
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError({ message: err.message, supportCode: err.supportCode });
      } else {
        setSubmitError({
          message: 'No pudimos verificar tus credenciales. Revisa los datos e inténtalo de nuevo.',
          supportCode: 'SUP-GEN-001',
        });
      }
    }
  };

  const handleMfaSubmit = async (values: MfaValues) => {
    if (!challenge) return;
    setSubmitError(null);
    try {
      const session = await verifyMfaCode(challenge.challengeId, values.code);
      navigate(getDefaultPathForRole(session.user.role), { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError({ message: err.message, supportCode: err.supportCode });
      } else {
        setSubmitError({
          message: 'El código ingresado no es válido. Inténtalo de nuevo.',
          supportCode: 'SUP-MFA-001',
        });
      }
    }
  };

  const handleRecoverySubmit = async (values: RecoveryValues) => {
    setSubmitError(null);
    setRecoveryResult(null);
    try {
      const res = await requestAccessRecovery(values.email);
      setRecoveryResult(res);
      recoveryForm.reset();
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError({ message: err.message, supportCode: err.supportCode });
      } else {
        setSubmitError({
          message: 'No fue posible procesar la solicitud. Inténtalo de nuevo más tarde.',
          supportCode: 'SUP-REC-001',
        });
      }
    }
  };

  const backToCredentials = () => {
    cancelPendingChallenge();
    setChallenge(null);
    setOtpDigits(['', '', '', '', '', '']);
    setSubmitError(null);
    setRecoveryResult(null);
    setStep('credentials');
  };

  const fillAccount = (email: string) => {
    setSelectedDemoEmail(email);
    credForm.setValue('email', email, { shouldValidate: true });
    credForm.setValue('password', hints.password, { shouldValidate: true });
    setSubmitError(null);
  };

  const selectedAccount = hints.accounts.find((a) => a.email === selectedDemoEmail) ?? null;

  const headerMeta =
    step === 'credentials'
      ? {
          title: 'Iniciar sesión',
          subtitle: 'Ingresa con tus credenciales institucionales para continuar.',
          Icon: Lock,
        }
      : step === 'mfa'
        ? {
            title: 'Verificación MFA',
            subtitle: 'Confirma el código de seguridad para completar el acceso.',
            Icon: ShieldCheck,
          }
        : {
            title: 'Recuperar acceso',
            subtitle: 'Si el correo corresponde a una cuenta activa, enviaremos instrucciones.',
            Icon: KeyRound,
          };

  const HeaderIcon = headerMeta.Icon;

  return (
    <div className="flex-1 min-h-0 bg-canvas flex flex-col">
      {/* Encabezado institucional azul corporativo */}
      <header className="shrink-0 h-[56px] lg:h-[60px] bg-accent text-white border-b-[3px] border-accent-cyan shadow-[0_2px_10px_rgba(0,56,111,0.16)] px-3.5 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="rounded-lg bg-white px-2 py-1 shadow-xs shrink-0">
            <img
              src="/assets/aistudio/logo_88feb6da.jpg"
              alt="Clínica del Country y Clínica La Colina"
              className="h-6 sm:h-7 w-auto max-w-[130px] sm:max-w-[165px] object-contain"
            />
          </div>
          <img src="/logo-proyectd.svg" alt="" className="h-8 w-8 shrink-0 rounded-lg bg-white p-0.5" />
          <div className="leading-none min-w-0">
            <span className="font-display text-sm sm:text-base font-bold tracking-tight text-white block truncate">
              ProyecTD
            </span>
            <span className="hidden sm:block text-[11px] font-medium text-accent-sky tracking-wide mt-0.5 truncate">
              Transformación Digital · Control Documental
            </span>
          </div>
        </div>
        <span className="hidden md:inline text-xs font-medium text-accent-sky shrink-0">
          Acceso institucional
        </span>
      </header>

      {/* Tarjeta principal centrada sin recortar el borde superior en pantallas bajas */}
      <main className="flex-1 min-h-0 overflow-y-auto app-scroll flex flex-col items-center px-4 py-4 sm:py-6">
        <div className="w-full max-w-[440px] my-auto animate-surface-enter">
          <div className="rounded-2xl border border-accent-line bg-surface shadow-[var(--shadow-card)] overflow-hidden">
            {/* Logo institucional de la empresa + nombre del aplicativo */}
            <div className="px-5 py-3 bg-surface border-b border-line flex items-center justify-between gap-3">
              <img
                src="/assets/aistudio/logo_88feb6da.jpg"
                alt="Clínica del Country y Clínica La Colina"
                className="h-8 sm:h-9 w-auto max-w-[215px] object-contain"
              />
              <div className="text-right leading-tight shrink-0">
                <span className="font-display text-sm font-bold text-accent block">
                  ProyecTD
                </span>
                <span className="text-[11px] text-ink-muted block">Transformación Digital</span>
              </div>
            </div>

            {/* Cabecera de la etapa actual */}
            <div className="px-5 py-3.5 border-b border-line flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-ink">
                  {headerMeta.title}
                </h1>
                <p className="mt-0.5 text-xs sm:text-sm text-ink-secondary leading-relaxed">
                  {headerMeta.subtitle}
                </p>
              </div>
              <div
                aria-hidden="true"
                className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg bg-accent-tint border border-accent-line/70 text-accent"
              >
                <HeaderIcon className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
              </div>
            </div>

            {/* Cuerpo del formulario */}
            <div className="px-5 py-4 sm:px-6 sm:py-5">
              {step === 'credentials' && (
                <>
                  {submitError && (
                    <ErrorState
                      compact
                      message={submitError.message}
                      supportCode={submitError.supportCode}
                      className="mb-4"
                    />
                  )}

                  <form
                    onSubmit={credForm.handleSubmit(handleCredentialsSubmit)}
                    noValidate
                    className="space-y-4"
                  >
                    <FormField
                      label="Correo institucional"
                      htmlFor="login-email"
                      required
                      error={credForm.formState.errors.email?.message}
                    >
                      <TextInput
                        id="login-email"
                        type="email"
                        autoComplete="username"
                        placeholder="nombre@ejemplo.test"
                        hasError={Boolean(credForm.formState.errors.email)}
                        aria-describedby={
                          credForm.formState.errors.email ? 'login-email-error' : undefined
                        }
                        {...credForm.register('email')}
                      />
                    </FormField>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="login-password"
                          className="text-sm font-medium text-ink"
                        >
                          Contraseña
                          <span className="text-err ml-0.5" aria-hidden="true">
                            *
                          </span>
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setSubmitError(null);
                            setRecoveryResult(null);
                            setStep('recovery');
                          }}
                          className="text-xs font-medium text-accent hover:underline min-h-[32px] inline-flex items-center cursor-pointer"
                        >
                          ¿Olvidaste tu contraseña?
                        </button>
                      </div>

                      <div className="relative">
                        <TextInput
                          id="login-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          placeholder="Mínimo 8 caracteres"
                          hasError={Boolean(credForm.formState.errors.password)}
                          aria-describedby={
                            credForm.formState.errors.password
                              ? 'login-password-error'
                              : undefined
                          }
                          className="pr-11"
                          {...credForm.register('password')}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                          aria-pressed={showPassword}
                          className="absolute right-0 top-0 h-full min-w-[44px] sm:min-w-[38px] inline-flex items-center justify-center rounded-r-lg text-ink-muted hover:text-ink cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>

                      {credForm.formState.errors.password && (
                        <p id="login-password-error" role="alert" className="text-xs text-err">
                          {credForm.formState.errors.password.message}
                        </p>
                      )}
                    </div>

                    <Button
                      type="submit"
                      className="w-full min-h-[44px]"
                      loading={credForm.formState.isSubmitting}
                    >
                      {credForm.formState.isSubmitting ? 'Verificando…' : 'Continuar'}
                    </Button>
                  </form>

                  {/* Selector compacto de cuentas demo bajo demanda */}
                  <div className="mt-5 pt-4 border-t border-line">
                    <button
                      type="button"
                      onClick={() => setShowDemoHint((prev) => !prev)}
                      aria-expanded={showDemoHint}
                      className="w-full flex items-center justify-between gap-2 text-xs font-medium text-ink-secondary hover:text-accent min-h-[36px] cursor-pointer transition-colors"
                    >
                      <span>Cuentas de demostración</span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-150 ${showDemoHint ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                    </button>

                    {showDemoHint && (
                      <div className="mt-3 space-y-2.5 animate-surface-enter">
                        <div className="grid grid-cols-2 gap-2">
                          {hints.accounts.map((acc, idx) => {
                            const Icon = ACCOUNT_ICONS[idx % ACCOUNT_ICONS.length];
                            const selected = selectedDemoEmail === acc.email;
                            return (
                              <button
                                key={acc.email}
                                type="button"
                                onClick={() => fillAccount(acc.email)}
                                className={[
                                  'min-h-[44px] px-3 py-2 rounded-lg border text-left flex items-center gap-2 transition-colors cursor-pointer',
                                  selected
                                    ? 'border-accent bg-accent-tint/55 text-accent font-semibold'
                                    : 'border-line bg-surface text-ink hover:border-accent-line hover:bg-subtle/60',
                                ].join(' ')}
                              >
                                <Icon className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                                <span className="text-xs truncate">{acc.roleLabel.split(' ')[0]}</span>
                              </button>
                            );
                          })}
                        </div>

                        {selectedAccount && (
                          <div className="rounded-lg border border-line bg-subtle/50 px-3 py-2.5 flex items-center gap-2.5">
                            <UserCheck className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
                            <div className="min-w-0 text-xs">
                              <p className="font-semibold text-ink truncate">
                                {selectedAccount.name}
                              </p>
                              <p className="text-accent truncate">{selectedAccount.roleLabel}</p>
                            </div>
                          </div>
                        )}

                        <p className="text-[11px] text-ink-muted">
                          Contraseña:{' '}
                          <code className="font-mono font-medium text-ink">{hints.password}</code>
                          {' · '}
                          MFA: <code className="font-mono font-medium text-ink">{hints.mfaCode}</code>
                        </p>
                      </div>
                    )}
                  </div>
                </>
              )}

              {step === 'mfa' && challenge && (
                <>
                  {/* Resumen de cuenta + indicador Paso 2 de 2 */}
                  <div className="rounded-lg border border-line bg-subtle/45 px-3.5 py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink truncate font-mono">
                        {challenge.maskedEmail}
                      </p>
                      <p className="text-[11px] text-ink-secondary mt-0.5">
                        Aplicación autenticadora
                      </p>
                    </div>
                    <span className="rounded-md bg-accent-tint border border-accent-line px-2.5 py-1 text-[11px] font-semibold text-accent whitespace-nowrap shrink-0">
                      Paso 2 de 2
                    </span>
                  </div>

                  {submitError && (
                    <ErrorState
                      compact
                      message={submitError.message}
                      supportCode={submitError.supportCode}
                      className="mt-4"
                    />
                  )}

                  <form
                    onSubmit={mfaForm.handleSubmit(handleMfaSubmit)}
                    noValidate
                    className="mt-5 space-y-5"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="mfa-digit-0"
                          className="text-sm font-medium text-ink"
                        >
                          Código de 6 dígitos
                        </label>
                        <span className="text-xs font-medium text-accent">
                          Demo: <code className="font-mono">{hints.mfaCode}</code>
                        </span>
                      </div>

                      <div className="grid grid-cols-6 gap-2" role="group" aria-label="Código de verificación de 6 dígitos">
                        {otpDigits.map((digit, index) => (
                          <input
                            key={index}
                            id={`mfa-digit-${index}`}
                            ref={(el) => {
                              otpRefs.current[index] = el;
                            }}
                            type="text"
                            inputMode="numeric"
                            autoComplete={index === 0 ? 'one-time-code' : 'off'}
                            maxLength={1}
                            autoFocus={index === 0}
                            value={digit}
                            onChange={(e) => handleOtpChange(index, e.target.value)}
                            onKeyDown={(e) => handleOtpKeyDown(index, e)}
                            onPaste={handleOtpPaste}
                            aria-label={`Dígito ${index + 1} de 6`}
                            aria-invalid={Boolean(mfaForm.formState.errors.code)}
                            className={[
                              'h-12 w-full rounded-lg border bg-surface text-center font-mono text-lg font-semibold text-ink tabular-nums',
                              'transition-colors duration-150 focus:outline-none',
                              mfaForm.formState.errors.code
                                ? 'border-err focus:border-err focus:ring-2 focus:ring-err/20'
                                : 'border-line-strong focus:border-accent focus:ring-2 focus:ring-accent/20',
                            ].join(' ')}
                          />
                        ))}
                      </div>

                      {mfaForm.formState.errors.code ? (
                        <p role="alert" className="text-xs text-err">
                          {mfaForm.formState.errors.code.message}
                        </p>
                      ) : (
                        <p className="text-xs text-ink-secondary">
                          Ingresa el código temporal generado por tu aplicación autenticadora.
                        </p>
                      )}
                    </div>

                    <Button
                      type="submit"
                      className="w-full min-h-[44px]"
                      loading={mfaForm.formState.isSubmitting}
                    >
                      <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        {mfaForm.formState.isSubmitting ? 'Validando…' : 'Verificar e ingresar'}
                      </span>
                    </Button>
                  </form>

                  <div className="mt-4 text-center">
                    <button
                      type="button"
                      onClick={backToCredentials}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline min-h-[44px] sm:min-h-[32px] px-2 cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Volver a iniciar sesión</span>
                    </button>
                  </div>
                </>
              )}

              {step === 'recovery' && (
                <>
                  {submitError && (
                    <ErrorState
                      compact
                      message={submitError.message}
                      supportCode={submitError.supportCode}
                      className="mb-4"
                    />
                  )}

                  {recoveryResult && (
                    <div
                      role="status"
                      className="mb-4 rounded-lg border border-ok-line bg-ok-surface px-3.5 py-3 text-sm text-ok"
                    >
                      <div className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <div>
                          <p className="font-medium">{recoveryResult.message}</p>
                          <p className="mt-1 text-xs text-ink-secondary">
                            Referencia:{' '}
                            <code className="font-mono tabular-nums text-ink">
                              {recoveryResult.supportCode}
                            </code>
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <form
                    onSubmit={recoveryForm.handleSubmit(handleRecoverySubmit)}
                    noValidate
                    className="space-y-4"
                  >
                    <FormField
                      label="Correo institucional"
                      htmlFor="recovery-email"
                      required
                      error={recoveryForm.formState.errors.email?.message}
                    >
                      <TextInput
                        id="recovery-email"
                        type="email"
                        autoComplete="email"
                        placeholder="nombre@ejemplo.test"
                        hasError={Boolean(recoveryForm.formState.errors.email)}
                        aria-describedby={
                          recoveryForm.formState.errors.email ? 'recovery-email-error' : undefined
                        }
                        {...recoveryForm.register('email')}
                      />
                    </FormField>

                    <Button
                      type="submit"
                      className="w-full min-h-[44px]"
                      loading={recoveryForm.formState.isSubmitting}
                    >
                      {recoveryForm.formState.isSubmitting ? 'Enviando…' : 'Solicitar instrucciones'}
                    </Button>
                  </form>

                  <div className="mt-4 text-center">
                    <button
                      type="button"
                      onClick={backToCredentials}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline min-h-[44px] sm:min-h-[32px] px-2 cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Volver a iniciar sesión</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
