// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { renderToString } from "react-dom/server"
import { afterEach, describe, expect, it } from "vitest"
import { lazyClient } from "./lazy-client"

const Hello = ({ name }: { name: string }) => <p>hello {name}</p>

afterEach(cleanup)

describe("lazyClient", () => {
  it("loads a module with a default export and shows loading first", async () => {
    const D = lazyClient(async () => ({ default: Hello }), { loading: () => <p>loading</p> })
    render(<D name="ann" />)
    expect(screen.getByText("loading")).toBeInTheDocument()
    expect(await screen.findByText("hello ann")).toBeInTheDocument()
  })

  it("loads a loader that returns the component itself", async () => {
    const D = lazyClient(async () => Hello)
    render(<D name="bo" />)
    expect(await screen.findByText("hello bo")).toBeInTheDocument()
  })

  it("with ssr false renders loading on the server pass, then the component after mount", async () => {
    const D = lazyClient(async () => ({ default: Hello }), { ssr: false, loading: () => <p>loading</p> })
    expect(renderToString(<D name="cy" />)).toContain("loading")
    render(<D name="cy" />)
    expect(await screen.findByText("hello cy")).toBeInTheDocument()
  })
})
