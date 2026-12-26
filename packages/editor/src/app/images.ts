import type { EmailEditor } from "./schema"

export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"]
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024

export function imageProblem(file: File): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return "Use a PNG, JPEG, GIF or WebP image."
  if (file.size > IMAGE_MAX_BYTES) return "Use an image under 5 MB."
  return null
}

/** Uploads into an existing image block. Returns the problem to show, or null when it worked. */
export async function uploadInto(editor: EmailEditor, id: string, file: File, upload: (file: File) => Promise<string>): Promise<string | null> {
  const set = (props: { src?: string; status: "idle" | "uploading" | "failed" }) => {
    // The block may have been deleted while the upload ran.
    if (editor.getBlock(id)) editor.updateBlock(id, { type: "picture", props })
  }
  const problem = imageProblem(file)
  if (problem) return problem
  set({ status: "uploading" })
  try {
    set({ src: await upload(file), status: "idle" })
    return null
  } catch (error) {
    set({ status: "failed" })
    return error instanceof Error && error.message ? error.message : "The image was not uploaded."
  }
}

/** Adds pasted or dropped images after the cursor's block. False when there were none, so the default handling runs. */
export function insertImages(editor: EmailEditor, files: FileList | undefined | null, upload: (file: File) => Promise<string>): boolean {
  const images = [...(files ?? [])].filter((file) => file.type.startsWith("image/"))
  for (const file of images) {
    const [block] = editor.insertBlocks([{ type: "picture" }], editor.getTextCursorPosition().block, "after")
    if (!block) continue
    void uploadInto(editor, block.id, file, upload).then((problem) => {
      if (problem && editor.getBlock(block.id)) editor.updateBlock(block.id, { type: "picture", props: { status: "failed" } })
    })
  }
  return images.length > 0
}
