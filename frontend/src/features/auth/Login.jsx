import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowRight } from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { AuthHeading } from "./components/AuthLayout";
import { FormAlert, GoogleButton, OrDivider, PasswordField, SubmitButton, TextField } from "./components/AuthFields";
import { homePathFor, readApiError } from "./authHelpers";

export default function Login() {
  const navigate = useNavigate();
  const { login, googleLogin, isLoading } = useAuthStore();

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((errs) => ({ ...errs, [name]: "" }));
  };

  const goHome = () => {
    toast.success("Welcome back to Gero!");
    navigate(homePathFor(useAuthStore.getState().user));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    const missing = {};
    if (!form.email.trim()) missing.email = "Enter your email address";
    if (!form.password) missing.password = "Enter your password";
    if (Object.keys(missing).length) {
      setErrors(missing);
      return;
    }

    const result = await login(form.email.trim(), form.password);
    if (result.success) return goHome();

    const { fieldErrors, message } = readApiError(result.error, ["email", "password"]);
    setErrors(fieldErrors);
    setFormError(message);
  };

  const handleGoogle = async (credential) => {
    setFormError("");
    const result = await googleLogin(credential);
    if (result.success) return goHome();
    setFormError(readApiError(result.error).message || "Google sign-in failed. Please try again.");
  };

  return (
    <>
      <AuthHeading title="Welcome back" subtitle="Sign in to your Gero workspace." />
      <div className="mt-10">
        <GoogleButton
          text="signin_with"
          onCredential={handleGoogle}
          onError={() => setFormError("Google sign-in didn't finish. Please try again.")}
        />
        <OrDivider />

        <form noValidate onSubmit={handleSubmit} className="space-y-5">
          <FormAlert>{formError}</FormAlert>
          <TextField
            id="email"
            name="email"
            type="email"
            label="Email"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={handleChange}
            error={errors.email}
          />
          <PasswordField
            id="password"
            name="password"
            label="Password"
            autoComplete="current-password"
            placeholder="Your password"
            value={form.password}
            onChange={handleChange}
            error={errors.password}
          />
          <div className="pt-2">
            <SubmitButton loading={isLoading} loadingText="Signing in…">
              Sign in <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </SubmitButton>
          </div>
        </form>
      </div>
    </>
  );
}
