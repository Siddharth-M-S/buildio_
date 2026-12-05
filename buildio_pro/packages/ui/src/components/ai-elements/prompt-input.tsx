"use client";

import {
  type PromptInputFileOptions,
  usePromptInputFileAttachments,
} from "@workspace/ui/components/ai-elements/prompt-input-attachments";
import { convertBlobUrlToDataUrl } from "@workspace/ui/components/ai-elements/prompt-input-files";
import type { FileUIPart, SourceDocumentUIPart } from "ai";
import { nanoid } from "nanoid";
import type { HTMLAttributes, SubmitEvent, SubmitEventHandler } from "react";
import { useCallback, useMemo, useState } from "react";

import {
  LocalAttachmentsContext,
  type ReferencedSourcesContext,
  LocalReferencedSourcesContext,
} from "@workspace/ui/components/ai-elements/prompt-input-provider";
import { InputGroup } from "@workspace/ui/components/input-group";
import { cn } from "@workspace/ui/lib/utils";

export interface PromptInputMessage {
  text: string;
  files: FileUIPart[];
}

export type PromptInputProps = Omit<
  HTMLAttributes<HTMLFormElement>,
  "onSubmit" | "onError"
> &
  PromptInputFileOptions & {
    multiple?: boolean;
    onSubmit: (
      message: PromptInputMessage,
      event: SubmitEvent<HTMLFormElement>,
    ) => void | Promise<void>;
  };

export const PromptInput = ({
  className,
  accept,
  multiple,
  globalDrop,
  syncHiddenInput,
  maxFiles,
  maxFileSize,
  onError,
  onSubmit,
  children,
  ...props
}: PromptInputProps) => {
  const {
    controller,
    inputRef,
    formRef,
    files,
    clearAttachments,
    handleChange,
    attachmentsCtx,
  } = usePromptInputFileAttachments({
    accept,
    globalDrop,
    syncHiddenInput,
    maxFiles,
    maxFileSize,
    onError,
  });

  const usingProvider = !!controller;

  // Referenced sources are local to the form.
  const [referencedSources, setReferencedSources] = useState<
    (SourceDocumentUIPart & { id: string })[]
  >([]);

  const clearReferencedSources = useCallback(
    () => setReferencedSources([]),
    [],
  );

  const clear = useCallback(() => {
    clearAttachments();
    clearReferencedSources();
  }, [clearAttachments, clearReferencedSources]);

  const refsCtx = useMemo<ReferencedSourcesContext>(
    () => ({
      add: (incoming: SourceDocumentUIPart[] | SourceDocumentUIPart) => {
        const array = Array.isArray(incoming) ? incoming : [incoming];
        setReferencedSources((prev) => [
          ...prev,
          ...array.map((s) => ({ ...s, id: nanoid() })),
        ]);
      },
      clear: clearReferencedSources,
      remove: (id: string) => {
        setReferencedSources((prev) => prev.filter((s) => s.id !== id));
      },
      sources: referencedSources,
    }),
    [referencedSources, clearReferencedSources],
  );

  const handleSubmit: SubmitEventHandler<HTMLFormElement> = useCallback(
    async (event) => {
      event.preventDefault();

      const form = event.currentTarget;
      const text = usingProvider
        ? controller.textInput.value
        : (() => {
            const formData = new FormData(form);
            return (formData.get("message") as string) || "";
          })();

      // Reset form immediately after capturing text to avoid race condition
      // where user input during async blob conversion would be lost
      if (!usingProvider) {
        form.reset();
      }

      try {
        // Convert blob URLs to data URLs asynchronously
        const convertedFiles: FileUIPart[] = await Promise.all(
          files.map(async ({ filename, mediaType, type, url }) => {
            const dataUrl = url.startsWith("blob:")
              ? await convertBlobUrlToDataUrl(url)
              : null;
            return { filename, mediaType, type, url: dataUrl ?? url };
          }),
        );

        const result = onSubmit({ files: convertedFiles, text }, event);

        // Handle both sync and async onSubmit
        if (result instanceof Promise) {
          try {
            await result;
            clear();
            if (usingProvider) {
              controller.textInput.clear();
            }
          } catch {
            // Don't clear on error - user may want to retry
          }
        } else {
          // Sync function completed without throwing, clear inputs
          clear();
          if (usingProvider) {
            controller.textInput.clear();
          }
        }
      } catch {
        // Don't clear on error - user may want to retry
      }
    },
    [usingProvider, controller, files, onSubmit, clear],
  );

  // Render with or without local provider
  const inner = (
    <>
      <input
        accept={accept}
        aria-label="Upload files"
        className="hidden"
        multiple={multiple}
        onChange={handleChange}
        ref={inputRef}
        title="Upload files"
        type="file"
      />
      <form
        className={cn("w-full", className)}
        onSubmit={handleSubmit}
        ref={formRef}
        {...props}
      >
        <InputGroup className="overflow-hidden">{children}</InputGroup>
      </form>
    </>
  );

  const withReferencedSources = (
    <LocalReferencedSourcesContext.Provider value={refsCtx}>
      {inner}
    </LocalReferencedSourcesContext.Provider>
  );

  // Always provide LocalAttachmentsContext so children get validated add function
  return (
    <LocalAttachmentsContext.Provider value={attachmentsCtx}>
      {withReferencedSources}
    </LocalAttachmentsContext.Provider>
  );
};

export {
  type AttachmentsContext,
  type TextInputContext,
  type PromptInputControllerProps,
  usePromptInputController,
  useProviderAttachments,
  type PromptInputProviderProps,
  PromptInputProvider,
  usePromptInputAttachments,
  type ReferencedSourcesContext,
  LocalReferencedSourcesContext,
  usePromptInputReferencedSources,
} from "@workspace/ui/components/ai-elements/prompt-input-provider";
export * from "@workspace/ui/components/ai-elements/prompt-input-attachment-actions";
export * from "@workspace/ui/components/ai-elements/prompt-input-textarea";
export * from "@workspace/ui/components/ai-elements/prompt-input-controls";
export * from "@workspace/ui/components/ai-elements/prompt-input-commands";
