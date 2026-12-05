import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@workspace/ui/components/alert-dialog";
import { Button } from "@workspace/ui/components/button";
import React from "react";

import { DeleteBtn } from "@/components/atoms/delete-btn";
import { useDeleteExpense } from "@/hooks";

export const ExpenseDeleteDialog = ({ expenseId }: { expenseId: string }) => {
  const deleteMutation = useDeleteExpense();

  const handleDelete = () => deleteMutation.mutate({ expenseId });

  return (
    <AlertDialog>
      <AlertDialogTrigger render={<DeleteBtn iconOnly />} />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Income Record</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete your
            income record from our servers.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            render={
              <Button variant={"destructive"} onClick={handleDelete}>
                Confirm
              </Button>
            }
          />
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
