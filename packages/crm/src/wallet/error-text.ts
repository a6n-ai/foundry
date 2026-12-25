import { createErrorText } from "@foundry/ui/admin/error-text";

// No server copy is mapped: the app's save callbacks can throw anything, so the raw text never reaches the user.
export const { errorText } = createErrorText({}, "Couldn't save. Try again.");
