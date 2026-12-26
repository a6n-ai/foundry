import { describe, expect, it } from "vitest"
import { createErrorText, userErrorText } from "./error-text"

const { errorText, reasonText } = createErrorText({ stale: "Changed by someone else, reload" }, "Try again")

describe("createErrorText", () => {
  it("maps a known code", () => {
    expect(reasonText("stale")).toBe("Changed by someone else, reload")
    expect(errorText(new Error("stale"))).toBe("Changed by someone else, reload")
  })

  it("unknown code and non-errors get the fallback", () => {
    expect(reasonText("nope")).toBe("Try again")
    expect(errorText(new Error("500 raw"))).toBe("Try again")
    expect(errorText("x")).toBe("Try again")
  })

  it("null code is null", () => {
    expect(reasonText(null)).toBeNull()
  })
})

describe("userErrorText", () => {
  const named = (message: string, props: object) => Object.assign(new Error(message), props)

  it("shows a message written for the user", () => {
    expect(userErrorText(named("Project is locked.", { name: "ValidationError" }))).toBe("Project is locked.")
    expect(userErrorText(named("Already invited.", { status: 409 }), "Could not send.")).toBe("Already invited.")
  })

  it("hides anything else behind the fallback", () => {
    expect(userErrorText(new Error("duplicate key value violates unique constraint"), "Could not send.")).toBe("Could not send.")
    expect(userErrorText(named("connect ECONNREFUSED", { status: 500 }))).toBe("Something went wrong. Try again.")
    expect(userErrorText("boom")).toBe("Something went wrong. Try again.")
    expect(userErrorText(named("", { status: 400 }))).toBe("Something went wrong. Try again.")
  })
})
