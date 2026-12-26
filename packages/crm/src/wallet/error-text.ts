import { userErrorText } from "@foundry/ui/admin/error-text";

export const errorText = (err: unknown): string => userErrorText(err, "Couldn't save. Try again.");
