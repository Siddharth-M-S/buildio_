import { JSX } from "react";

export default function Loading(): JSX.Element {
	return (
		<div className="flex min-h-[calc(100vh-15rem)] items-center justify-center p-4">
			<div className="flex flex-col items-center gap-4" role="status" aria-live="polite">
				<div
					aria-hidden="true"
					className="h-12 w-12 motion-reduce:animate-none animate-spin rounded-full border-4 border-muted-foreground/20 border-t-primary"
				/>
				<div className="text-center text-lg font-medium text-muted-foreground">
					Loading portfolio…
				</div>
			</div>
		</div>
	);
}
