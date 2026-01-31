"use client"

import { Pie, PieChart } from "recharts"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  ChartConfig
} from "@/components/ui/chart"
import { reportsByCategory } from "@/lib/data"

const chartConfig = {
  reports: {
    label: "Reports",
  },
  potholes: {
    label: "Potholes",
    color: "hsl(var(--chart-1))",
  },
  graffiti: {
    label: "Graffiti",
    color: "hsl(var(--chart-2))",
  },
  streetlights: {
    label: "Streetlights",
    color: "hsl(var(--chart-3))",
  },
  trash: {
    label: "Trash",
    color: "hsl(var(--chart-4))",
  },
} satisfies ChartConfig

export function ReportsByCategoryChart() {
  return (
    <ChartContainer
      config={chartConfig}
      className="mx-auto aspect-square max-h-[250px]"
    >
      <PieChart>
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent hideLabel />}
        />
        <Pie
          data={reportsByCategory}
          dataKey="value"
          nameKey="category"
          innerRadius={60}
          strokeWidth={5}
        />
        <ChartLegend
          content={<ChartLegendContent nameKey="category" />}
          className="-translate-y-2 flex-wrap gap-2 [&>*]:basis-1/4 [&>*]:justify-center"
        />
      </PieChart>
    </ChartContainer>
  )
}
