import type { Meta, StoryObj } from "@storybook/react"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "./table"

const meta: Meta<typeof Table> = {
  title: "Components/Table",
  component: Table,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
  },
}

export default meta

type Story = StoryObj<typeof Table>

const sampleRows = [
  { id: 1, name: "Alanine", formula: "C3H7NO2", mass: "89.09 g/mol" },
  { id: 2, name: "Aspartic acid", formula: "C4H7NO4", mass: "133.10 g/mol" },
  { id: 3, name: "Glutamine", formula: "C5H10N2O3", mass: "146.15 g/mol" },
]

export const Default: Story = {
  render: (args) => (
    <Table {...args}>
      <TableCaption>Example amino acid properties.</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead className="w-20">#</TableHead>
          <TableHead>Name</TableHead>
          <TableHead>Formula</TableHead>
          <TableHead>Molar Mass</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sampleRows.map((row) => (
          <TableRow key={row.id}>
            <TableCell>{row.id}</TableCell>
            <TableCell>{row.name}</TableCell>
            <TableCell>{row.formula}</TableCell>
            <TableCell>{row.mass}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={4} className="text-right font-medium">
            3 records
          </TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  ),
}
