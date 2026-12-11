// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  ShowMore,
  Table,
  TableBody,
  TableCell,
  TableCol,
  TableColgroup,
  TableFooter,
  TableHead,
  TableHeader,
  TableRoot,
  TableRow,
} from "./table"

afterEach(cleanup)

describe("admin Table", () => {
  it("renders TableRoot, colgroup, striped/interactive TableBody, TableFooter, and ShowMore", () => {
    const onShowMore = vi.fn()
    const { container } = render(
      <>
        <TableRoot>
          <Table>
            <TableColgroup>
              <TableCol className="w-1/2" />
              <TableCol className="w-1/2" />
            </TableColgroup>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Charge</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody interactive striped>
              <TableRow>
                <TableCell>Brake Pads</TableCell>
                <TableCell numeric>$5,000.00</TableCell>
              </TableRow>
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell>Total</TableCell>
                <TableCell numeric>$5,000.00</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </TableRoot>
        <ShowMore expanded={false} noBorder onClick={onShowMore} />
      </>
    )
    expect(container.querySelector('[data-slot="table-root"]')).toBeInTheDocument()
    expect(container.querySelector("colgroup")).toBeInTheDocument()
    const tbody = container.querySelector('[data-slot="table-body"]')!
    expect(tbody).toHaveAttribute("data-striped", "true")
    expect(tbody).toHaveAttribute("data-interactive", "true")
    expect(container.querySelector('[data-slot="table-footer"]')).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Show More" }))
    expect(onShowMore).toHaveBeenCalledTimes(1)
  })
})
