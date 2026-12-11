// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { File, Folder, Tree } from "./file-tree"

afterEach(cleanup)

describe("FileTree", () => {
  it("expands and collapses folders and renders file links and types", () => {
    render(
      <Tree>
        <Folder name="app" defaultOpen>
          <File name="main.tsx" type="edge-function" href="/main" />
        </Folder>
        <Folder name="lib">
          <File name="util.ts" />
        </Folder>
      </Tree>
    )

    expect(screen.getByRole("link", { name: /main\.tsx/ })).toHaveAttribute("href", "/main")
    expect(screen.getByText("edge-function")).toBeInTheDocument()
    expect(screen.queryByText("util.ts")).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "lib" }))
    expect(screen.getByText("util.ts")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "app" }))
    expect(screen.queryByText("main.tsx")).not.toBeInTheDocument()
  })
})
