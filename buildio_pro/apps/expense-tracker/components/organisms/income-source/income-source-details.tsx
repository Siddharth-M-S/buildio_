"use client";

import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog";
import { Eye, Loader2 } from "lucide-react";
import * as React from "react";

import { AuditDateBlock } from "@/components/atoms/audit-date-block";
import { useIncomeSourceDetails } from "@/hooks";

interface IncomeSourceDetailsProps {
  sourceId: string;
}

export function IncomeSourceDetails({ sourceId }: IncomeSourceDetailsProps) {
  const { data: source, isLoading } = useIncomeSourceDetails(sourceId);

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex items-center justify-center h-32">
          <Loader2 className="animate-spin h-6 w-6 text-muted-foreground" />
        </div>
      );
    }

    if (!source) {
      return <p className="text-muted-foreground">Income source not found.</p>;
    }

    return (
      <div className="space-y-6">
        {/* Source Information */}
        <div className="pb-6 border-b">
          <div className="grid gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Source Name</p>
              <p className="text-base font-medium">{source.name}</p>
            </div>

            {source.description && (
              <div>
                <p className="text-sm text-muted-foreground">Description</p>
                <p className="text-base">{source.description}</p>
              </div>
            )}
          </div>
        </div>

        {/* Related Income Records */}
        {source.incomes && source.incomes.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold mb-4">
              Related Income ({source.incomes.length})
            </h3>
            <p className="text-sm text-muted-foreground">
              This source is used by {source.incomes.length} income{" "}
              {source.incomes.length === 1 ? "record" : "records"}.
            </p>
          </div>
        )}

        <AuditDateBlock
          createdAt={source.createdAt}
          updatedAt={source.updatedAt}
          deletedAt={source.deletedAt}
        />

        <div className="mb-10"></div>
      </div>
    );
  };

  return (
    <Dialog>
      <DialogTrigger disabled={!source}
        render={
          <Button variant="default" size="sm">
            <Eye className="h-4 w-4" />
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Income Source</DialogTitle>
          <DialogDescription>Detailed view</DialogDescription>
        </DialogHeader>

        {renderContent()}

        <DialogFooter>
          <DialogClose render={<Button variant="outline">Close</Button>} />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
