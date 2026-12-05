"use client";

import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog";
import { Progress } from "@workspace/ui/components/progress";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs";
import { cn } from "@workspace/ui/lib/utils";
import { format } from "date-fns";
import { Eye, Loader, X } from "lucide-react";

import { useGetEventById, useRemoveLinkedExpense } from "@/hooks";

import { EventExpenseLinkForm, EventSpendingHistoryChart } from ".";

interface EventDetailsProps {
  eventId: string;
}

export function EventDetails({ eventId }: EventDetailsProps) {
  const { data: event } = useGetEventById(eventId);

  if (!event) {
    return <Loader className="size-5 animate-spin" />;
  }

  const progress =
    event.estimatedBudget > 0
      ? (event.totalSpent / event.estimatedBudget) * 100
      : 0;

  const badgeVariant = "outline";
  const badgeLabel = event.status?.label || "Status";

  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button variant="default" size="sm">
            <Eye className="h-4 w-4" />
          </Button>
        }
      />
      <DialogContent className="w-full min-w-6xl">
        <DialogTitle>{event.name}</DialogTitle>
        <DialogDescription>
          {event.description ?? "No description"}
        </DialogDescription>

        <Tabs defaultValue="details" className="w-full">
          <div className="flex justify-between">
            <TabsList>
              <TabsTrigger value="details">Account</TabsTrigger>
              <TabsTrigger value="graph">Graph</TabsTrigger>
            </TabsList>

            <EventExpenseLinkForm eventId={eventId} />
          </div>

          <TabsContent className="min-h-[400px] p-2" value="details">
            <div>
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Spent</p>
                    <p className="text-2xl font-bold">
                      {event.totalSpent.toFixed(2)}
                    </p>
                  </div>

                  {event.estimatedBudget > 0 && (
                    <>
                      <div>
                        <p className="text-sm text-muted-foreground">
                          Estimated Budget
                        </p>
                        <p className="text-2xl font-bold">
                          {event.estimatedBudget.toFixed(2)}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">
                          Remaining
                        </p>
                        <p
                          className={cn(`text-2xl font-bold`, {
                            "text-destructive": event.remaining < 0,
                            "text-green-600": event.remaining >= 0,
                          })}
                        >
                          {event.remaining.toFixed(2)}
                        </p>
                      </div>
                    </>
                  )}
                </div>

                {event.estimatedBudget > 0 && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="font-medium">
                        {progress.toFixed(1)}%
                      </span>
                    </div>
                    <Progress value={Math.min(progress, 100)} />
                  </div>
                )}

                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Start Date:</span>
                  <span>
                    {event.startDate
                      ? format(new Date(event.startDate), "MMM dd, yyyy")
                      : "Not set"}
                  </span>
                </div>

                {event.endDate && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">End Date:</span>
                    <span>
                      {format(new Date(event.endDate), "MMM dd, yyyy")}
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <Badge variant={badgeVariant}>{badgeLabel}</Badge>
                </div>
              </div>

              <div className="mt-3">
                <h2 className="text-lg font-semibold mb-1">Linked Expenses</h2>
                {!event.expenses ||
                (Array.isArray(event.expenses) &&
                  event.expenses.length === 0) ? (
                  <div className="flex flex-col items-center justify-center py-8">
                    <p className="mb-2 text-sm text-muted-foreground">
                      No expenses linked to this event yet
                    </p>
                    <EventExpenseLinkForm eventId={eventId} />
                  </div>
                ) : (
                  <div className="space-y-2">
                    {event.expenses.map((ee) => (
                      <ExpenseCard
                        key={ee.id}
                        categoryName={
                          ee.expense.category?.name || "Uncategorized"
                        }
                        expenseName={ee.expense.name}
                        expenseAmount={ee.expense.transaction?.amount}
                        eventId={eventId}
                        expenseId={ee.expense.id}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent className="min-h-[400px]" value="graph">
            <EventSpendingHistoryChart eventId={eventId} />
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <DialogClose render={<Button variant="outline">Close</Button>} />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const ExpenseCard = ({
  categoryName,
  expenseName,
  expenseAmount,
  eventId,
  expenseId,
}: {
  categoryName: string;
  expenseName: string;
  expenseAmount: string | number | null | undefined;
  eventId: string;
  expenseId: string;
}) => {
  const removeExpenseMutation = useRemoveLinkedExpense();

  return (
    <div className="flex items-center justify-between rounded-md border p-3">
      <div className="flex-1">
        <p className="font-medium">{categoryName}</p>
        <p className="text-sm text-muted-foreground">{expenseName}</p>
      </div>
      <div className="flex items-center gap-6">
        <p className="font-semibold">{Number(expenseAmount).toFixed(2)}</p>
        <Button
          variant="destructive"
          size="icon-sm"
          onClick={() =>
            removeExpenseMutation.mutate({
              eventId,
              expenseId,
            })
          }
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};
