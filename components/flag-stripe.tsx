import { cn } from "@/lib/utils";

/**
 * The national flag's black / yellow / red as a thin band — the one place the
 * flag colours appear as a motif (public page headers, the profile credential
 * card), so they read as identity rather than as status colours.
 */
export function FlagStripe({ className }: { className?: string }) {
	return (
		<div aria-hidden className={cn("flex h-1", className)}>
			<span className="flex-1 bg-uganda-black" />
			<span className="flex-1 bg-uganda-yellow" />
			<span className="flex-1 bg-uganda-red" />
		</div>
	);
}
