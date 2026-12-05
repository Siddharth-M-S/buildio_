"use client";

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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip";
import { Power } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const clearLocalStorage = (): void => {
  localStorage.clear();
};

const performReset = (): void => {
  clearLocalStorage();
  window.location.href = "/";
};

export function LogoutBtn() {
  const [exiting, setExiting] = useState(false);

  const resetBtn = () => {
    setExiting(true);
    toast.success("Account reset successful");
    window.setTimeout(() => {
      performReset();
    }, 550);
  };

  const buttonClassName = exiting
    ? "cursor-pointer animate-out fade-out slide-out-to-top-32 duration-500 ease-spring"
    : "cursor-pointer animate-in fade-in slide-in-from-top-32 duration-700 ease-spring";
  const buttonStyle = exiting
    ? undefined
    : { animationDelay: "400ms", animationFillMode: "backwards" };

  return (
    <Tooltip>
      <AlertDialog>
        <AlertDialogTrigger
          render={
            <TooltipTrigger
              render={
                <Button
                  variant="outline"
                  size="icon"
                  className={buttonClassName}
                  style={buttonStyle}
                >
                  <Power />
                </Button>
              }
            />
          }
        />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will delete your profile and
              you will not be able to access the related data. Continue if you
              are facing issues with the application.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={resetBtn}>Continue</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <TooltipContent>
        <p>Reset the account</p>
      </TooltipContent>
    </Tooltip>
  );
}
