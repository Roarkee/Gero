import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowRight } from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { AuthHeading } from "./components/AuthLayout";
import { FormAlert, GoogleButton, OrDivider, PasswordField, SubmitButton, TextField } from "./components/AuthFields";
import { homePathFor, readApiError } from "./authHelpers";

const FIELDS = ["first_name", "last_name", "email", "password"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

export default function Register() {
  const navigate = useNavigate();
  const { register, login, googleLogin } = useAuthStore();

  const [form, setForm] = useState({ first_name: "", last_name: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  // Covers both the sign-up call and the sign-in that follows it.
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((errs) => ({ ...errs, [name]: "" }));
  };

  const validate = () => {
    const found = {};
    if (!form.first_name.trim()) found.first_name = "Enter your first name";
    if (!form.last_name.trim()) found.last_name = "Enter your last name";
    if (!form.email.trim()) found.email = "Enter your email address";
    else if (!EMAIL_PATTERN.test(form.email.trim())) found.email = "Enter a valid email address, like you@example.com";
    if (form.password.length < MIN_PASSWORD) found.password = `Use at least ${MIN_PASSWORD} characters`;
    setErrors(found);
    return Object.keys(found).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!validate()) return;

    setSubmitting(true);
    const email = form.email.trim();
    const created = await register({
      email,
      password: form.password,
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
    });

    if (!created.success) {
      setSubmitting(false);
      const { fieldErrors, message } = readApiError(created.error, FIELDS);
      setErrors(fieldErrors);
      setFormError(message);
      return;
    }

    // Sign the new account in straight away instead of sending them to sign in.
    const signedIn = await login(email, form.password);
    setSubmitting(false);
    if (signedIn.success) {
      toast.success("Welcome to Gero!");
      navigate(homePathFor(useAuthStore.getState().user));
    } else {
      toast.success("Your account is ready. Please sign in.");
      navigate("/login");
    }
  };

  const handleGoogle = async (credential) => {
    setFormError("");
    const result = await googleLogin(credential);
    if (result.success) {
      toast.success("Welcome to Gero!");
      navigate(homePathFor(useAuthStore.getState().user));
    } else {
      setFormError(readApiError(result.error).message || "Google sign-up failed. Please try again.");
    }
  };

  return (
    <>
      <AuthHeading title="Create your account" subtitle="Free to start. No card needed." />
      <div className="mt-10">
        <GoogleButton
          text="signup_with"
          onCredential={handleGoogle}
          onError={() => setFormError("Google sign-up didn't finish. Please try again.")}
        />
        <OrDivider />

        <form noValidate onSubmit={handleSubmit} className="space-y-5">
          <FormAlert>{formError}</FormAlert>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4">
            <TextField
              id="first_name"
              name="first_name"
              label="First name"
              autoComplete="given-name"
              value={form.first_name}
              onChange={handleChange}
              error={errors.first_name}
            />
            <TextField
              id="last_name"
              name="last_name"
              label="Last name"
              autoComplete="family-name"
              value={form.last_name}
              onChange={handleChange}
              error={errors.last_name}
            />
          </div>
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
            autoComplete="new-password"
            value={form.password}
            onChange={handleChange}
            error={errors.password}
            requirement={{ text: `At least ${MIN_PASSWORD} characters`, met: form.password.length >= MIN_PASSWORD }}
          />
          <div className="pt-2">
            <SubmitButton loading={submitting} loadingText="Creating your account…">
              Create account <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </SubmitButton>
          </div>
        </form>
      </div>
    </>
  );
}
