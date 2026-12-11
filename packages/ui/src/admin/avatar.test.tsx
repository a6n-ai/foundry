// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Avatar, AvatarGroup, AvatarWithIcon, GitHubAvatar } from "./avatar"

afterEach(cleanup)

describe("admin Avatar", () => {
  it("renders numeric size and letter fallback with screen-reader prefix", () => {
    render(<Avatar letter="sl" placeholder size={32} />)
    const avatar = screen.getByLabelText("Avatar with initials: SL")
    expect(avatar).toHaveTextContent("SL")
    expect(avatar).toHaveStyle({ width: "32px", height: "32px" })
  })

  it("limits AvatarGroup members and shows overflow count", () => {
    render(
      <AvatarGroup
        limit={2}
        members={[{ username: "a" }, { username: "b" }, { username: "c" }, { username: "d" }]}
        size={32}
      />
    )
    expect(screen.getByText("+2")).toBeInTheDocument()
  })

  it("renders GitHubAvatar and AvatarWithIcon", () => {
    render(
      <>
        <GitHubAvatar size={32} username="rauchg" />
        <AvatarWithIcon icon={<svg data-testid="ic" />} size={32} iconBackground aria-label="Status" />
      </>
    )
    expect(screen.getByTitle("github: rauchg")).toHaveAttribute("data-provider", "github")
    expect(screen.getByTestId("ic")).toBeInTheDocument()
  })
})
