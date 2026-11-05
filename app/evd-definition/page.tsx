"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { AuthService } from "@/lib/auth";
import Link from "next/link";
import { MohLogo } from "@/components/moh-logo";
import { FlagStripe } from "@/components/flag-stripe";
import { useIsAuthenticated } from "@/hooks/use-auth-status";
import {
	Stethoscope,
	Users,
	AlertTriangle,
	CheckCircle,
	Microscope,
	Thermometer,
	Heart,
	Eye,
	Droplets,
	Brain,
	LogIn,
	Home,
} from "lucide-react";

const caseDefinitions = [
	{
		id: "community",
		title: "Community Case Definition",
		icon: Users,
		color: "bg-muted-foreground",
		description: "Basic definition for community-level identification",
		criteria: {
			primary: "Illness with onset of fever and no response to treatment",
			or: [
				"Bleeding (from the nose or any other part of the body, bloody diarrhea, blood in urine)",
				"Any sudden death",
			],
		},
	},
	{
		id: "suspect",
		title: "Suspect Case Definition",
		icon: AlertTriangle,
		color: "bg-warning",
		description: "Detailed criteria for suspected EVD cases",
		criteria: {
			primary: "Illness with onset of fever and no response to treatment for usual causes of fever",
			and: "At least three of the following signs:",
			signs: [
				"Headache",
				"Vomiting",
				"Diarrhea",
				"Anorexia/loss of appetite",
				"Lethargy",
				"Stomach pain",
				"Aching muscles or joints",
				"Difficulty swallowing",
				"Breathing difficulties",
				"Hiccups",
				"Convulsions",
			],
			or: [
				{
					condition:
						"Illness with onset of fever and no response to treatment AND at least one of the following signs of unexplained bleeding:",
					signs: [
						"Bloody diarrhea",
						"Bleeding from gums",
						"Bleeding into skin (purpura)",
						"Bleeding into eyes and urine",
						"Bleeding from the nose",
						"Sudden/unexplained death",
					],
				},
				"Any person with history of contact with a probable or confirmed Ebola case and having any one sign and symptom of Ebola Virus Disease",
				"Any person with history of travel to an area with a probable or confirmed Ebola case and having signs and symptoms of Ebola Virus Disease",
			],
		},
	},
	{
		id: "probable",
		title: "Probable Case",
		icon: Stethoscope,
		color: "bg-warning",
		description:
			"Signals with epidemiological links but no lab confirmation",
		criteria: {
			primary: "Any person who died from a 'suspected' EVD and had an epidemiological link to a confirmed case but was not tested and did not have laboratory confirmation of the disease",
		},
	},
	{
		id: "confirmed",
		title: "Confirmed Case",
		icon: CheckCircle,
		color: "bg-success",
		description: "Laboratory-confirmed EVD cases",
		criteria: {
			primary: "A suspected case with a positive laboratory result for either:",
			tests: [
				"Virus antigen",
				"Viral RNA detected by RT-PCR",
				"IgM antibodies against Ebola",
			],
		},
	},
];

const symptoms = [
	{ name: "Fever", icon: Thermometer, severity: "high" },
	{ name: "Headache", icon: Brain, severity: "high" },
	{ name: "Bleeding", icon: Droplets, severity: "critical" },
	{ name: "Vomiting", icon: Heart, severity: "medium" },
	{ name: "Diarrhea", icon: Heart, severity: "medium" },
	{ name: "Eye symptoms", icon: Eye, severity: "medium" },
];

/** Critical, high and medium must look different — they used to share one amber. */
const SEVERITY_TONE: Record<string, { tile: string; icon: string; badge: string }> = {
	critical: {
		tile: "surface-danger",
		icon: "text-destructive",
		badge: "bg-destructive/10 text-destructive",
	},
	high: {
		tile: "surface-warning",
		icon: "text-amber-600",
		badge: "bg-warning/20 text-amber-800",
	},
	medium: {
		tile: "border-border bg-card",
		icon: "text-muted-foreground",
		badge: "bg-muted text-muted-foreground",
	},
};

export default function EVDDefinitionPage() {
	const isAuthenticated = useIsAuthenticated();

	return (
		<div className="min-h-screen bg-gray-50">
			{/* Header */}
			<div className="bg-primary text-primary-foreground shadow-sm">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="flex flex-col gap-2 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-3">
						<div className="flex min-w-0 items-center gap-3">
							<MohLogo className="h-9 w-9" />
							<div className="min-w-0">
								<p className="text-base font-bold leading-tight sm:text-lg">
									Uganda Health Alert System
								</p>
								<p className="text-xs text-white/90 sm:text-sm">
									Ministry of Health Uganda
								</p>
							</div>
						</div>
						<div className="flex flex-wrap items-center gap-2">
							{isAuthenticated ? (
								<>
									<Button asChild variant="inverse" size="sm" className="h-8">
										<Link href="/dashboard">
											<Home className="w-4 h-4" />
											Dashboard
										</Link>
									</Button>
									<Button
										variant="inverse"
										size="sm"
										className="h-8"
										onClick={async () => {
											try {
												await AuthService.logout();
												window.location.href =
													"/evd-definition";
											} catch (error) {
												console.error(
													"Logout error:",
													error
												);
												window.location.href =
													"/evd-definition";
											}
										}}
									>
										<LogIn className="w-4 h-4 rotate-180" />
										Logout
									</Button>
								</>
							) : (
								<>
									<Button asChild variant="inverse" size="sm" className="h-8">
										<Link href="/add-alert">
											<Home className="w-4 h-4" />
											Report Alert
										</Link>
									</Button>
									<Button asChild variant="inverse" size="sm" className="h-8">
										<Link href="/login">
											<LogIn className="w-4 h-4" />
											Login
										</Link>
									</Button>
								</>
							)}
						</div>
					</div>
				</div>
			</div>
			<FlagStripe />

			<div className="max-w-6xl mx-auto py-5 px-4 sm:px-6 lg:px-8">
				<div className="space-y-5">
					{/* Page heading. Plain on the page: the crimson band above is
					    already the page's colour, and a second red block under it
					    made the two read as one shouting header. */}
					<div className="flex flex-col gap-3 sm:flex-row sm:items-center">
						<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10">
							<Stethoscope className="h-6 w-6 text-primary" aria-hidden />
						</div>
						<div className="min-w-0">
							<h1 className="text-balance text-2xl font-bold text-foreground">
								Case Definitions and Clinical Guidelines
							</h1>
							<div className="mt-2 flex flex-wrap items-center gap-1.5">
								<Badge variant="outline" className="font-medium">
									WHO Guidelines
								</Badge>
								<Badge variant="outline" className="font-medium">
									Updated 2024
								</Badge>
								<Badge variant="outline" className="font-medium">
									Ministry of Health Uganda
								</Badge>
							</div>
						</div>
					</div>

					{/* Quick Reference Symptoms */}
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-2">
								<Microscope className="h-5 w-5 text-destructive" />
								Key Symptoms Quick Reference
							</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
								{symptoms.map((symptom) => {
									const tone = SEVERITY_TONE[symptom.severity] ?? SEVERITY_TONE.medium;
									return (
										<div
											key={symptom.name}
											className={`rounded-lg border p-3 text-center ${tone.tile}`}
										>
											<symptom.icon
												className={`mx-auto mb-1.5 h-7 w-7 ${tone.icon}`}
												aria-hidden
											/>
											<p className="text-sm font-medium text-foreground">
												{symptom.name}
											</p>
											<span
												className={`mt-1 inline-block rounded-full px-2 text-[11px] font-semibold capitalize ${tone.badge}`}
											>
												{symptom.severity}
											</span>
										</div>
									);
								})}
							</div>
						</CardContent>
					</Card>

					{/* Case Definitions */}
					<div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
						{caseDefinitions.map((definition, index) => (
							<Card
								key={definition.id}
								className="min-w-0"
							>
								<CardHeader>
									<div className="flex items-center gap-3">
										<div
											className={`h-11 w-11 shrink-0 ${definition.color} rounded-xl flex items-center justify-center`}
										>
											<definition.icon className="h-6 w-6 text-white" />
										</div>
										<div>
											<CardTitle className="text-lg">
												{definition.title}
											</CardTitle>
											<p className="text-sm text-gray-600 mt-1">
												{
													definition.description
												}
											</p>
										</div>
									</div>
								</CardHeader>
								<CardContent>
									<div>
										<div className="space-y-4">
											{/* Primary Criteria */}
											<div className="bg-gray-50 p-4 rounded-lg">
												<h4 className="font-semibold text-gray-900 mb-2">
													Primary
													Criteria:
												</h4>
												<p className="text-sm text-gray-700">
													{
														definition
															.criteria
															.primary
													}
												</p>
											</div>

											{/* Additional Criteria */}
											{definition.criteria
												.and && (
												<div>
													<h4 className="font-semibold text-gray-900 mb-2">
														AND{" "}
														{
															definition
																.criteria
																.and
														}
													</h4>
													{definition
														.criteria
														.signs && (
														<div className="grid grid-cols-1 gap-2">
															{definition.criteria.signs.map(
																(
																	sign,
																	idx
																) => (
																	<div
																		key={
																			idx
																		}
																		className="flex items-center space-x-2"
																	>
																		<div className="h-2 w-2 bg-muted-foreground rounded-full"></div>
																		<span className="text-sm text-gray-700">
																			{
																				sign
																			}
																		</span>
																	</div>
																)
															)}
														</div>
													)}
												</div>
											)}

											{/* OR Criteria */}
											{definition.criteria
												.or && (
												<div>
													<Separator className="my-4" />
													<h4 className="font-semibold text-gray-900 mb-3">
														OR any of
														the
														following:
													</h4>
													<div className="space-y-3">
														{definition.criteria.or.map(
															(
																item,
																idx
															) => (
																<div
																	key={
																		idx
																	}
																	className="surface-info p-3 rounded-lg"
																>
																	{typeof item ===
																	"string" ? (
																		<p className="text-sm text-gray-700">
																			{
																				item
																			}
																		</p>
																	) : (
																		<div>
																			<p className="text-sm font-medium text-gray-900 mb-2">
																				{
																					item.condition
																				}
																			</p>
																			<div className="grid grid-cols-1 gap-1 ml-4">
																				{item.signs.map(
																					(
																						sign,
																						signIdx
																					) => (
																						<div
																							key={
																								signIdx
																							}
																							className="flex items-center space-x-2"
																						>
																							<div className="h-1.5 w-1.5 bg-destructive rounded-full"></div>
																							<span className="text-xs text-gray-600">
																								{
																									sign
																								}
																							</span>
																						</div>
																					)
																				)}
																			</div>
																		</div>
																	)}
																</div>
															)
														)}
													</div>
												</div>
											)}

											{/* Laboratory Tests */}
											{definition.criteria
												.tests && (
												<div>
													<Separator className="my-4" />
													<h4 className="font-semibold text-gray-900 mb-3">
														Laboratory
														Tests:
													</h4>
													<div className="space-y-2">
														{definition.criteria.tests.map(
															(
																test,
																idx
															) => (
																<div
																	key={
																		idx
																	}
																	className="flex items-center space-x-2 surface-success p-2 rounded"
																>
																	<Microscope className="h-4 w-4 text-success" />
																	<span className="text-sm text-gray-700">
																		{
																			test
																		}
																	</span>
																</div>
															)
														)}
													</div>
												</div>
											)}
										</div>
									</div>
								</CardContent>
							</Card>
						))}
					</div>

					{/* Important Notes */}
					<Card className="surface-danger">
						<CardHeader>
							<CardTitle className="flex items-center gap-2 text-destructive">
								<AlertTriangle className="h-5 w-5" />
								Important Clinical Notes
							</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div>
									<h4 className="font-semibold text-destructive mb-3">
										Immediate Actions Required:
									</h4>
									<ul className="space-y-2 text-sm text-destructive">
										<li className="flex items-start space-x-2">
											<div className="h-1.5 w-1.5 bg-destructive rounded-full mt-2"></div>
											<span>
												Isolate suspected
												cases immediately
											</span>
										</li>
										<li className="flex items-start space-x-2">
											<div className="h-1.5 w-1.5 bg-destructive rounded-full mt-2"></div>
											<span>
												Use appropriate PPE
												for all interactions
											</span>
										</li>
										<li className="flex items-start space-x-2">
											<div className="h-1.5 w-1.5 bg-destructive rounded-full mt-2"></div>
											<span>
												Report to health
												authorities within
												24 hours
											</span>
										</li>
										<li className="flex items-start space-x-2">
											<div className="h-1.5 w-1.5 bg-destructive rounded-full mt-2"></div>
											<span>
												Collect samples for
												laboratory testing
											</span>
										</li>
									</ul>
								</div>
								<div>
									<h4 className="font-semibold text-destructive mb-3">
										Contact Tracing:
									</h4>
									<ul className="space-y-2 text-sm text-destructive">
										<li className="flex items-start space-x-2">
											<div className="h-1.5 w-1.5 bg-destructive rounded-full mt-2"></div>
											<span>
												Identify all close
												contacts in past 21
												days
											</span>
										</li>
										<li className="flex items-start space-x-2">
											<div className="h-1.5 w-1.5 bg-destructive rounded-full mt-2"></div>
											<span>
												Monitor contacts for
												symptoms daily
											</span>
										</li>
										<li className="flex items-start space-x-2">
											<div className="h-1.5 w-1.5 bg-destructive rounded-full mt-2"></div>
											<span>
												Document all contact
												information
											</span>
										</li>
										<li className="flex items-start space-x-2">
											<div className="h-1.5 w-1.5 bg-destructive rounded-full mt-2"></div>
											<span>
												Provide health
												education to
												contacts
											</span>
										</li>
									</ul>
								</div>
							</div>
						</CardContent>
					</Card>
				</div>
			</div>
		</div>
	);
}
