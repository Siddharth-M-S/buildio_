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
import { useDeleteIncomeSource } from "@/hooks";

export function IncomeSourceDeleteDialog({ sourceId }: { sourceId: string }) {
  const deleteMutation = useDeleteIncomeSource();

  return (
    <AlertDialog>
      <AlertDialogTrigger render={<DeleteBtn iconOnly />} />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete the
            income source from our servers.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>

          <AlertDialogAction
            render={
              <Button
                onClick={() => deleteMutation.mutate({ sourceId })}
                disabled={deleteMutation.isPending}
                variant="destructive"
              >
                Confirm
              </Button>
            }
          />
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
