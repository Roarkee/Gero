// Where to send someone after they sign in: clients go to their portal.
export function homePathFor(user) {
  return user && user.is_client && !user.is_freelancer ? "/portal" : "/dashboard";
}

const GENERIC_ERROR = "Something went wrong. Please try again.";

// Turns an error from the auth store into messages for the form.
// Messages for the given `fields` go next to those inputs; the rest go in the
// banner above the form.
export function readApiError(error, fields = []) {
  const fieldErrors = {};
  if (!error) return { fieldErrors, message: GENERIC_ERROR };

  if (typeof error === "string") {
    if (error === "Network Error") {
      return { fieldErrors, message: "We couldn't reach Gero. Check your connection and try again." };
    }
    // An HTML error page or a stack trace isn't something to show a person.
    if (error.startsWith("<") || error.length > 200) return { fieldErrors, message: GENERIC_ERROR };
    return { fieldErrors, message: error };
  }

  const others = [];
  for (const [key, value] of Object.entries(error)) {
    const text = Array.isArray(value) ? value.join(" ") : String(value);
    const sentence = text.charAt(0).toUpperCase() + text.slice(1);
    if (fields.includes(key)) fieldErrors[key] = sentence;
    else others.push(sentence);
  }
  return { fieldErrors, message: others.join(" ") };
}
