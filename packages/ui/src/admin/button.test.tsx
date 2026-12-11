// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Button, ButtonLink, CustomButton } from "./button"

afterEach(cleanup)

describe("admin Button", () => {
  it("maps Geist variants, sizes, prefix/suffix, and loading focusability", () => {
    const onClick = vi.fn()
    render(
      <>
        <Button variant="secondary" size="small" prefix={<span>P</span>} suffix={<span>S</span>}>
          Save
        </Button>
        <Button loading onClick={onClick}>
          Deploying
        </Button>
      </>
    )
    const save = screen.getByRole("button", { name: "Save" })
    expect(save).toHaveAttribute("data-variant", "outline")
    expect(save).toHaveAttribute("data-size", "sm")
    expect(save).toHaveClass("transition-none")

    const deploying = screen.getByRole("button", { name: "Deploying" })
    expect(deploying).toHaveAttribute("aria-busy", "true")
    expect(deploying).not.toBeDisabled()
    fireEvent.click(deploying)
    expect(onClick).not.toHaveBeenCalled()
  })

  it("marks warning with the warning colour and an icon", () => {
    render(<Button variant="warning">Pause</Button>)
    const pause = screen.getByRole("button", { name: "Pause" })
    expect(pause).toHaveClass("bg-(--warning,var(--foreground))", "text-background")
    expect(pause).not.toHaveClass("bg-background")
    expect(pause.querySelector("svg")).not.toBeNull()
  })

  it("renders ButtonLink and CustomButton", () => {
    render(
      <>
        <ButtonLink href="/docs">Docs</ButtonLink>
        <CustomButton width={160}>Upgrade</CustomButton>
      </>
    )
    expect(screen.getByRole("link", { name: "Docs" })).toHaveAttribute("href", "/docs")
    expect(screen.getByRole("button", { name: "Upgrade" })).toHaveStyle({ width: "160px" })
  })
})
