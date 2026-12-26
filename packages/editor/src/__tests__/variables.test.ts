import { describe, expect, it } from "vitest"
import { parseTokens, token } from "../variables"

describe("tokens", () => {
  it("reads name, fallback and position", () => {
    expect(parseTokens("Hi {{ contact.first_name | there }}!")).toEqual([{ name: "contact.first_name", fallback: "there", start: 3, end: 35 }])
  })
  it("reads a token without fallback", () => {
    expect(parseTokens("{{postal_address}}")).toEqual([{ name: "postal_address", start: 0, end: 18 }])
  })
  it("ignores things that are not tokens", () => {
    expect(parseTokens("{{}} {{ a b }} {x} {{Upper}}")).toEqual([])
  })
  it("writes a token that reads back the same", () => {
    expect(token("contact.first_name")).toBe("{{contact.first_name}}")
    expect(token("contact.first_name", "there")).toBe("{{contact.first_name|there}}")
  })
  it("drops characters that would break the token", () => {
    expect(token("a", " x}}|{y ")).toBe("{{a|xy}}")
  })
  it("treats an empty fallback as none", () => {
    expect(token("a", "  ")).toBe("{{a}}")
  })
})
