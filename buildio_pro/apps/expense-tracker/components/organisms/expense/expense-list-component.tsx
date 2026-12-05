"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@workspace/ui/components/chart";
import { formatCurrency } from "@workspace/ui/lib/currency.utils";
import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Pie,
  PieChart,
  Sector,
  XAxis,
  YAxis,
} from "recharts";

import { useTRPC } from "@/lib/trpc-client";

import { ExpenseListTable } from ".";
import { ExpenseFormComponent } from "./expense-form-component";

export function ExpenseListComponent() {
  const trpc = useTRPC();

  const { data: analyticsData } = useQuery(
    trpc.expense.getAnalytics.queryOptions(),
  );

  const COLORS = [
    "#0088FE",
    "#00C49F",
    "#FFBB28",
    "#FF8042",
    "#8884d8",
    "#82ca9d",
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <ExpenseFormComponent mode="create" />
      </div>

      {/* Analytics Section */}
      {analyticsData && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          {/* Summary Cards */}
          <div className="col-span-7 grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Spending
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatCurrency(analyticsData.totalSpending)}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Recurring Expenses
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatCurrency(analyticsData.totalRecurring)}
                </div>
                <p className="text-xs text-muted-foreground">
                  Total recurring costs
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Top Category
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {analyticsData.categoryBreakdown[0]?.name || "N/A"}
                </div>
                <p className="text-xs text-muted-foreground">
                  {formatCurrency(
                    analyticsData.categoryBreakdown[0]?.amount || 0,
                  )}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Monthly Breakdown Chart */}
          <Card className="col-span-4">
            <CardHeader>
              <CardTitle>Monthly Spending</CardTitle>
              <CardDescription>Expense breakdown by month</CardDescription>
            </CardHeader>
            <CardContent className="pl-2">
              <ChartContainer
                config={{
                  amount: {
                    label: "Spending",
                    color: "hsl(var(--chart-1))",
                  },
                }}
                className="h-[300px]"
              >
                <BarChart data={analyticsData.monthlyBreakdown}>
                  <CartesianGrid vertical={false} />
                  <XAxis
                    dataKey="month"
                    tickLine={false}
                    tickMargin={10}
                    axisLine={false}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `${value}`}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar
                    dataKey="amount"
                    fill="var(--color-amount)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          {/* Category Breakdown Chart */}
          <Card className="col-span-3">
            <CardHeader>
              <CardTitle>Spending by Category</CardTitle>
              <CardDescription>Distribution of expenses</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer
                config={Object.fromEntries(
                  analyticsData.categoryBreakdown
                    .slice(0, 6)
                    .map((item, index) => [
                      item.name,
                      {
                        label: item.name,
                        color: COLORS[index % COLORS.length],
                      },
                    ]),
                )}
                className="h-[300px]"
              >
                <PieChart>
                  <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                  <Pie
                    data={analyticsData.categoryBreakdown}
                    dataKey="amount"
                    nameKey="name"
                    innerRadius={60}
                    strokeWidth={5}
                    shape={(props) => (
                      <Sector {...props} fill={COLORS[props.index % COLORS.length]} />
                    )}
                  />
                  <ChartLegend content={<ChartLegendContent />} />
                </PieChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </div>
      )}

      <ExpenseListTable />
    </div>
  );
}
