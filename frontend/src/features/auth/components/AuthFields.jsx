// Form pieces shared by the sign-in and sign-up pages.
import { useEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import { Check, CircleAlert, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { GoogleLogin } from "@react-oauth/google";
import { pillClass } from "../../../components/brand";
import { useResolvedTheme } from "../../../store/themeStore";

const inputBase =
  "block h-12 w-full rounded-xl border bg-night-950/80 px-4 text-[15px] text-night-50 placeholder:text-night-400/60 transition-colors focus:outline-none focus:ring-4";
const inputOk = "border-night-600 hover:border-night-500 focus:border-accent focus:ring-accent/15";
const inputBad = "border-rose-500/70 focus:border-rose-400 focus:ring-rose-500/15";

function Label({ htmlFor, children }) {
  return (
    <label htmlFor={htmlFor} className="block text-[13px] font-medium text-night-300">
      {children}
    </label>
  );
}

function FieldError({ id, children }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-2 text-[13px] text-rose-400">
      {children}
    </p>
  );
}

export function TextField({ id, label, error, className, ...inputProps }) {
  const errorId = `${id}-error`;
  return (
    <div className={className}>
      <Label htmlFor={id}>{label}</Label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={clsx(inputBase, error ? inputBad : inputOk, "mt-2")}
        {...inputProps}
      />
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}

// Password input with a show/hide button. `requirement` ({ text, met }) shows a
// live hint under the field until there's an error to show instead.
export function PasswordField({ id, label, error, requirement, className, ...inputProps }) {
  const [visible, setVisible] = useState(false);
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = error ? errorId : requirement ? hintId : undefined;

  return (
    <div className={className}>
      <Label htmlFor={id}>{label}</Label>
      <div className="relative mt-2">
        <input
          id={id}
          type={visible ? "text" : "password"}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={clsx(inputBase, error ? inputBad : inputOk, "pr-12")}
          {...inputProps}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-night-400 transition-colors hover:text-night-50 focus-visible:text-night-50 focus-visible:outline-none"
        >
          {visible ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
        </button>
      </div>
      {error ? (
        <FieldError id={errorId}>{error}</FieldError>
      ) : (
        requirement && (
          <p
            id={hintId}
            className={clsx(
              "mt-2 flex items-center gap-1.5 text-[13px] transition-colors",
              requirement.met ? "text-emerald-400" : "text-night-400",
            )}
          >
            <Check className={clsx("h-3.5 w-3.5", !requirement.met && "opacity-40")} strokeWidth={3} aria-hidden="true" />
            {requirement.text}
          </p>
        )
      )}
    </div>
  );
}

export function FormAlert({ children }) {
  if (!children) return null;
  return (
    <div
      role="alert"
      className="flex gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-[14px] leading-[1.5] text-rose-200"
    >
      <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

export function OrDivider() {
  return (
    <div className="my-7 flex items-center gap-4 text-[13px] text-night-400">
      <span className="h-px flex-1 bg-night-600" />
      or continue with email
      <span className="h-px flex-1 bg-night-600" />
    </div>
  );
}

export function SubmitButton({ loading, loadingText, children }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className={pillClass("primary", "md", "w-full disabled:cursor-wait disabled:opacity-80")}
    >
      {loading ? (
        <>
          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
          {loadingText}
        </>
      ) : (
        children
      )}
    </button>
  );
}

// Google's button is an iframe that needs a pixel width (200–400). Measure the
// space it has so it fits on phones too; Google redraws it when the width changes.
export function GoogleButton({ text = "signin_with", onCredential, onError }) {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  // Google draws its own button: the outlined one reads better on a light page.
  const theme = useResolvedTheme();

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry.contentRect.width);
      setWidth((prev) => (Math.abs(prev - next) > 8 ? next : prev));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="flex min-h-[44px] w-full justify-center">
      {width > 0 && (
        <GoogleLogin
          onSuccess={(res) => onCredential(res.credential)}
          onError={onError}
          theme={theme === "light" ? "outline" : "filled_black"}
          shape="pill"
          size="large"
          text={text}
          width={String(Math.min(400, Math.max(200, width)))}
        />
      )}
    </div>
  );
}
