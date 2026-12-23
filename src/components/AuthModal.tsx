import { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, MailCheck, RefreshCw, ShieldCheck, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  completePasswordReset,
  formatFirebaseAuthError,
  refreshCurrentUser,
  registerWithEmail,
  resendVerificationEmail,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
} from '../firebase';

interface AuthModalProps {
  open: boolean;
  initialMode?: 'login' | 'register' | 'reset';
  resetCode?: string | null;
  resetEmail?: string | null;
  currentUser: User | null;
  onClose: () => void;
  onVerifiedSuccess: (user: User) => Promise<void> | void;
  onPasswordResetDone?: () => void;
  onOpenLegal?: (target: 'PRIVACY' | 'TERMS') => void;
}

const CAPTCHA_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateCaptchaCode(length = 5): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += CAPTCHA_ALPHABET[bytes[i] % CAPTCHA_ALPHABET.length];
  }
  return out;
}

export function AuthModal({
  open,
  initialMode = 'login',
  resetCode = null,
  resetEmail = null,
  currentUser,
  onClose,
  onVerifiedSuccess,
  onPasswordResetDone,
  onOpenLegal,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'verify' | 'reset'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Anti-bot CAPTCHA + honeypot + timing guard
  const [captchaCode, setCaptchaCode] = useState(() => generateCaptchaCode(5));
  const [captchaInput, setCaptchaInput] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const openedAtRef = useRef<number>(Date.now());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  const regenerateCaptcha = useCallback(() => {
    setCaptchaCode(generateCaptchaCode(5));
    setCaptchaInput('');
  }, []);

  useEffect(() => {
    if (!open) return;
    openedAtRef.current = Date.now();
    setError(null);
    setInfo(null);
    if (initialMode === 'reset' && resetCode) {
      setMode('reset');
      setPassword('');
      setConfirmPassword('');
    } else if (currentUser && !currentUser.emailVerified) {
      setMode('verify');
    } else {
      setMode(initialMode === 'reset' ? 'login' : initialMode);
    }
    regenerateCaptcha();
  }, [currentUser, initialMode, open, regenerateCaptcha, resetCode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, open]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const id = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendCooldown]);

  // Draw distorted CAPTCHA on canvas
  useEffect(() => {
    if (!open || mode !== 'register') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Warm linen backdrop
    ctx.fillStyle = '#EFEAE0';
    ctx.fillRect(0, 0, w, h);

    // Noise curves in pastel moss/clay
    const lineColors = ['rgba(93, 115, 87, 0.32)', 'rgba(166, 117, 93, 0.32)', 'rgba(110, 101, 91, 0.25)'];
    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = lineColors[i % lineColors.length];
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(Math.random() * 20, Math.random() * h);
      ctx.bezierCurveTo(
        w * 0.33,
        Math.random() * h,
        w * 0.66,
        Math.random() * h,
        w - Math.random() * 20,
        Math.random() * h,
      );
      ctx.stroke();
    }

    // Subtle dots
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(93, 115, 87, 0.28)' : 'rgba(166, 117, 93, 0.28)';
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rotated characters
    const chars = captchaCode.split('');
    const slotW = (w - 28) / chars.length;
    const charColors = ['#2E2A25', '#465941', '#8E614B', '#2E2A25', '#5D7357'];
    chars.forEach((ch, idx) => {
      ctx.save();
      const x = 18 + idx * slotW + slotW / 2 + (Math.random() * 4 - 2);
      const y = h / 2 + (Math.random() * 6 - 3);
      const angle = (Math.random() - 0.5) * 0.42;
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.font = 'bold 24px "JetBrains Mono", monospace';
      ctx.fillStyle = charColors[idx % charColors.length];
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    });
  }, [captchaCode, mode, open]);

  if (!open) return null;

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      const user = await signInWithGoogle();
      await onVerifiedSuccess(user);
      onClose();
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!email.trim() || !password) {
      setError('Add meg az e-mail-címedet és a jelszavadat.');
      return;
    }

    setBusy(true);
    try {
      const user = await signInWithEmail(email, password);
      if (!user.emailVerified) {
        setMode('verify');
        setInfo('A fiókod még nincs megerősítve. Kattints a megerősítő e-mailben lévő linkre.');
      } else {
        await onVerifiedSuccess(user);
        onClose();
      }
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (honeypot.trim().length > 0 || Date.now() - openedAtRef.current < 1800) {
      setError('Automatikus beküldés gyanúja miatt a regisztráció megállt. Kérjük, próbáld újra.');
      regenerateCaptcha();
      return;
    }

    const cleanName = displayName.trim();
    if (cleanName.length < 2 || cleanName.length > 80) {
      setError('A megjelenő név 2 és 80 karakter között legyen.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Kérjük, adj meg egy érvényes e-mail-címet.');
      return;
    }

    if (password.length < 6) {
      setError('A jelszó legalább 6 karakter hosszú legyen.');
      return;
    }

    if (password !== confirmPassword) {
      setError('A két jelszó nem egyezik.');
      return;
    }

    if (captchaInput.trim().toUpperCase() !== captchaCode) {
      setError('A biztonsági kód nem egyezik. Próbáld újra az új kóddal.');
      regenerateCaptcha();
      return;
    }

    setBusy(true);
    try {
      await registerWithEmail(email, password, cleanName);
      setMode('verify');
      setResendCooldown(60);
      setInfo(
        'Megerősítő e-mailt küldtünk! Kattints a levélben lévő linkre, majd ellenőrizd itt az állapotot.',
      );
    } catch (err) {
      setError(formatFirebaseAuthError(err));
      regenerateCaptcha();
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async () => {
    setError(null);
    setInfo(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Először írd be az e-mail-címedet a jelszó-visszaállításhoz.');
      return;
    }
    setBusy(true);
    try {
      await sendPasswordReset(email);
      setInfo('Jelszó-visszaállító e-mailt küldtünk a megadott címre.');
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCheckVerification = async () => {
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      const refreshed = await refreshCurrentUser();
      if (refreshed && refreshed.emailVerified) {
        await onVerifiedSuccess(refreshed);
        onClose();
      } else {
        setError(
          'Az e-mail-cím még nem igazolt. Kattints a kapott levélben lévő megerősítő linkre, majd próbáld újra.',
        );
      }
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!currentUser || resendCooldown > 0) return;
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await resendVerificationEmail(currentUser);
      setResendCooldown(60);
      setInfo('Új megerősítő levelet küldtünk. Nézd meg a Beérkezett és a Spam mappát is.');
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCompletePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!resetCode) {
      setError('A jelszó-visszaállító kód hiányzik vagy lejárt.');
      return;
    }
    if (password.length < 6) {
      setError('Az új jelszó legalább 6 karakter hosszú legyen.');
      return;
    }
    if (password !== confirmPassword) {
      setError('A két jelszó nem egyezik.');
      return;
    }
    setBusy(true);
    try {
      await completePasswordReset(resetCode, password);
      if (resetEmail) setEmail(resetEmail);
      setPassword('');
      setConfirmPassword('');
      setMode('login');
      setInfo('A jelszavad sikeresen megváltozott! Most már beléphetsz az új jelszóval.');
      onPasswordResetDone?.();
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2E2A25]/45 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl shadow-lg p-5 sm:p-7 space-y-5 max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="auth-modal-title" className="font-display text-2xl font-semibold text-[#2E2A25]">
              {mode === 'verify'
                ? 'E-mail-cím megerősítése'
                : mode === 'reset'
                  ? 'Új jelszó beállítása'
                  : mode === 'register'
                    ? 'Fiók létrehozása'
                    : 'Bejelentkezés a Betűligetbe'}
            </h2>
            <p className="text-xs text-[#6E655B] mt-1">
              {mode === 'verify'
                ? 'A toplista és a napi sorozat csak megerősített e-mail-címmel menthető.'
                : mode === 'reset'
                  ? resetEmail
                    ? `Adj meg új jelszót a(z) ${resetEmail} fiókhoz.`
                    : 'Adj meg egy új jelszót a fiókodhoz.'
                  : 'Szinkronizáld a napi sorozatodat és kerülj fel a közös toplistára.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Ablak bezárása"
            className="p-1.5 text-[#6E655B] hover:text-[#2E2A25] rounded-lg hover:bg-[#EFEAE0] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="bg-[#F3E9E2] border border-[#A6755D]/40 text-[#2E2A25] text-xs px-3.5 py-2.5 rounded-lg leading-relaxed">
            {error}
          </div>
        )}

        {info && (
          <div className="bg-[#E8EDE5] border border-[#5D7357]/35 text-[#2E2A25] text-xs px-3.5 py-2.5 rounded-lg leading-relaxed">
            {info}
          </div>
        )}

        {mode === 'verify' ? (
          <div className="space-y-4">
            <div className="bg-[#F7F4EE] border border-[#DDD4C6] rounded-lg p-4 flex items-start gap-3">
              <MailCheck className="w-5 h-5 text-[#5D7357] shrink-0 mt-0.5" />
              <div className="text-xs text-[#6E655B] space-y-1 leading-relaxed">
                <p>
                  Megerősítő linket küldtünk erre a címre:{' '}
                  <strong className="text-[#2E2A25]">{currentUser?.email || email}</strong>
                </p>
                <p>
                  Kattints a levélben lévő hivatkozásra. Ha utána visszatérsz erre az oldalra, a
                  fiókod automatikusan aktiválódik — vagy nyomd meg az alábbi gombot.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleCheckVerification()}
                className="w-full py-2.5 px-4 text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {busy ? 'Ellenőrzés...' : 'Megerősítettem, tovább a játékhoz'}
              </button>

              <button
                type="button"
                disabled={busy || resendCooldown > 0}
                onClick={() => void handleResendVerification()}
                className="w-full py-2.5 px-4 text-xs font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg hover:bg-[#E7E0D3] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {resendCooldown > 0
                  ? `Újraküldés elérhető: ${resendCooldown} mp`
                  : 'Megerősítő e-mail újraküldése'}
              </button>
            </div>
          </div>
        ) : mode === 'reset' ? (
          <form onSubmit={(e) => void handleCompletePasswordReset(e)} className="space-y-3.5">
            <div className="space-y-1">
              <label htmlFor="auth-reset-pass" className="block text-xs font-medium text-[#2E2A25]">
                Új jelszó (min. 6 karakter)
              </label>
              <input
                id="auth-reset-pass"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EE] border border-[#DDD4C6] rounded-lg text-[#2E2A25] focus:outline-none focus:border-[#5D7357]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="auth-reset-pass2" className="block text-xs font-medium text-[#2E2A25]">
                Új jelszó megerősítése
              </label>
              <input
                id="auth-reset-pass2"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EE] border border-[#DDD4C6] rounded-lg text-[#2E2A25] focus:outline-none focus:border-[#5D7357]"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 px-4 text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {busy ? 'Mentés...' : 'Új jelszó mentése'}
            </button>
          </form>
        ) : (
          <>
            {/* Google Sign-In */}
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleGoogleSignIn()}
              className="w-full py-2.5 px-4 text-sm font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg hover:bg-[#E7E0D3] disabled:opacity-50 transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <span className="font-semibold text-[#5D7357]">G</span>
              Folytatás Google-fiókkal
            </button>

            <div className="flex items-center gap-3 text-xs text-[#6E655B]">
              <div className="h-px flex-1 bg-[#EFEAE0]" />
              <span>vagy e-mail-címmel</span>
              <div className="h-px flex-1 bg-[#EFEAE0]" />
            </div>

            {/* Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-[#EFEAE0] rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setInfo(null);
                }}
                className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-xs'
                    : 'text-[#6E655B] hover:text-[#2E2A25]'
                }`}
              >
                Bejelentkezés
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                  setInfo(null);
                  openedAtRef.current = Date.now();
                  regenerateCaptcha();
                }}
                className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-xs'
                    : 'text-[#6E655B] hover:text-[#2E2A25]'
                }`}
              >
                Regisztráció
              </button>
            </div>

            {mode === 'login' ? (
              <form onSubmit={(e) => void handleLoginSubmit(e)} className="space-y-3.5">
                <div className="space-y-1">
                  <label htmlFor="auth-login-email" className="block text-xs font-medium text-[#2E2A25]">
                    E-mail-cím
                  </label>
                  <input
                    id="auth-login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nev@pelda.hu"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EE] border border-[#DDD4C6] rounded-lg text-[#2E2A25] focus:outline-none focus:border-[#5D7357]"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label htmlFor="auth-login-pass" className="block text-xs font-medium text-[#2E2A25]">
                      Jelszó
                    </label>
                    <button
                      type="button"
                      onClick={() => void handleForgotPassword()}
                      className="text-xs text-[#5D7357] hover:underline cursor-pointer"
                    >
                      Elfelejtett jelszó?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="auth-login-pass"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 pr-10 text-sm bg-[#F7F4EE] border border-[#DDD4C6] rounded-lg text-[#2E2A25] focus:outline-none focus:border-[#5D7357]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label={showPassword ? 'Jelszó elrejtése' : 'Jelszó megjelenítése'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6E655B] hover:text-[#2E2A25] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {busy ? 'Belépés...' : 'Bejelentkezés'}
                </button>
              </form>
            ) : (
              <form onSubmit={(e) => void handleRegisterSubmit(e)} className="space-y-3.5">
                {/* Bot honeypot (hidden from human users) */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="auth-website-field">Weboldal</label>
                  <input
                    id="auth-website-field"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="auth-reg-name" className="block text-xs font-medium text-[#2E2A25]">
                    Megjelenő név (a toplistán ez látszik)
                  </label>
                  <input
                    id="auth-reg-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    autoComplete="nickname"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Pl. Erdei Vándor"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EE] border border-[#DDD4C6] rounded-lg text-[#2E2A25] focus:outline-none focus:border-[#5D7357]"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="auth-reg-email" className="block text-xs font-medium text-[#2E2A25]">
                    E-mail-cím
                  </label>
                  <input
                    id="auth-reg-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nev@pelda.hu"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EE] border border-[#DDD4C6] rounded-lg text-[#2E2A25] focus:outline-none focus:border-[#5D7357]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="auth-reg-pass" className="block text-xs font-medium text-[#2E2A25]">
                      Jelszó (min. 6 kar.)
                    </label>
                    <input
                      id="auth-reg-pass"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EE] border border-[#DDD4C6] rounded-lg text-[#2E2A25] focus:outline-none focus:border-[#5D7357]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="auth-reg-pass2" className="block text-xs font-medium text-[#2E2A25]">
                      Jelszó újra
                    </label>
                    <input
                      id="auth-reg-pass2"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EE] border border-[#DDD4C6] rounded-lg text-[#2E2A25] focus:outline-none focus:border-[#5D7357]"
                    />
                  </div>
                </div>

                {/* Visual Canvas CAPTCHA */}
                <div className="bg-[#F7F4EE] border border-[#DDD4C6] rounded-lg p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2E2A25]">
                      <ShieldCheck className="w-4 h-4 text-[#5D7357]" />
                      Robot elleni ellenőrzés
                    </span>
                    <button
                      type="button"
                      onClick={regenerateCaptcha}
                      className="inline-flex items-center gap-1 text-xs text-[#6E655B] hover:text-[#2E2A25] cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Új kód
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <canvas
                      ref={canvasRef}
                      width={168}
                      height={48}
                      className="rounded-md border border-[#DDD4C6] shrink-0 select-none"
                      aria-label="Biztonsági ellenőrző kód képe"
                    />
                    <input
                      type="text"
                      required
                      maxLength={5}
                      autoComplete="off"
                      value={captchaInput}
                      onChange={(e) => setCaptchaInput(e.target.value.toUpperCase())}
                      placeholder="5 karakter"
                      className="flex-1 min-w-0 px-3 py-2.5 text-sm font-mono uppercase tracking-widest bg-[#FCFBF8] border border-[#DDD4C6] rounded-lg text-[#2E2A25] focus:outline-none focus:border-[#5D7357]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {busy ? 'Regisztráció...' : 'Regisztráció és megerősítő e-mail küldése'}
                </button>
              </form>
            )}
          </>
        )}

        {onOpenLegal && (
          <p className="text-[11px] text-[#6E655B] text-center leading-relaxed pt-1 border-t border-[#EFEAE0]">
            A belépéssel vagy regisztrációval elfogadod a{' '}
            <button
              type="button"
              onClick={() => onOpenLegal('TERMS')}
              className="underline underline-offset-2 hover:text-[#2E2A25] cursor-pointer"
            >
              Felhasználási feltételeket
            </button>{' '}
            és az{' '}
            <button
              type="button"
              onClick={() => onOpenLegal('PRIVACY')}
              className="underline underline-offset-2 hover:text-[#2E2A25] cursor-pointer"
            >
              Adatvédelmi tájékoztatót
            </button>
            .
          </p>
        )}
      </div>
    </div>
  );
}
