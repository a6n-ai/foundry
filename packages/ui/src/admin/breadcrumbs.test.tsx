// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Breadcrumb, BreadcrumbItem } from "./breadcrumbs"

afterEach(cleanup)

describe("admin Breadcrumbs", () => {
  it("renders separators, active page, disabled item, and link items", () => {
    render(
      <Breadcrumb type="text">
        <BreadcrumbItem href="/home">Home</BreadcrumbItem>
        <BreadcrumbItem active>Dashboard</BreadcrumbItem>
        <BreadcrumbItem disabled>Overview</BreadcrumbItem>
      </Breadcrumb>
    )
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/home")
    expect(screen.getByText("Dashboard")).toHaveAttribute("aria-current", "page")
    expect(screen.getByText("Overview")).toHaveAttribute("aria-disabled", "true")
    expect(document.querySelectorAll('[data-slot="breadcrumb-separator"]')).toHaveLength(2)
  })
})
