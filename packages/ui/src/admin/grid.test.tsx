// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Grid, GridCell, GridCross, GridPage, GridSystem } from "./grid"

afterEach(cleanup)

describe("Grid", () => {
  it("renders grid cells, solid guide occlusion, decorative crosses, and aria-hidden guides", () => {
    const { container } = render(
      <GridPage>
        <GridSystem dashedGuides guideWidth={1} unstable_useContainer>
          <Grid columns={{ sm: 1, md: 2, lg: 3 }} rows={{ sm: 6, md: 3, lg: 2 }}>
            <GridCross column={1} row={1} />
            <GridCell column="1/3" row="1" solid>
              1 + 2
            </GridCell>
            <GridCell>3</GridCell>
          </Grid>
        </GridSystem>
      </GridPage>
    )

    expect(screen.getByText("1 + 2")).toHaveAttribute("data-solid", "true")
    expect(screen.getByText("3")).toBeInTheDocument()
    expect(container.querySelector("[data-slot='grid-cross']")).toHaveAttribute("aria-hidden", "true")
    expect(container.querySelector("[data-slot='grid'] > [aria-hidden='true']")).toBeInTheDocument()
  })
})
