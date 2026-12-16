import Image from "next/image";
import { cn } from "@/lib/utils";

const sizeConfig = {
	sm: { container: "h-10 w-10", image: 40 },
	md: { container: "h-12 w-12", image: 48 },
} as const;

type MohLogoProps = {
	size?: keyof typeof sizeConfig;
	className?: string;
};

/**
 * The Ministry of Health seal ("Health is Wealth"), shared with the POE
 * frontend. Round, on a thin white backing so its black outer ring still reads
 * on the crimson public headers.
 */
export function MohLogo({ size = "sm", className }: MohLogoProps) {
	const { container, image } = sizeConfig[size];

	return (
		<div
			className={cn(
				"flex shrink-0 items-center justify-center rounded-full bg-white p-0.5 shadow-sm",
				container,
				className
			)}
		>
			<Image
				src="/moh-seal.png"
				alt="Ministry of Health Uganda logo"
				width={image}
				height={image}
				className="h-full w-full object-contain"
			/>
		</div>
	);
}
