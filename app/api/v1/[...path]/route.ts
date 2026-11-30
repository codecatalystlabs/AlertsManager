import { NextRequest } from "next/server";

import { getServerApiBaseUrl } from "@/lib/api-config";

export const dynamic = "force-dynamic";

/**
 * Only forward the headers the upstream API actually consumes. Forwarding the
 * whole browser header set leaks the localhost cookie jar (shared across every
 * dev app on localhost) and trips 431 Request Header Fields Too Large on the
 * upstream. Auth is a Bearer token, so cookies are never needed.
 */
const FORWARDED_REQUEST_HEADERS = [
	"accept",
	"accept-language",
	"authorization",
	"content-type",
	// Machine-to-machine integration key (EMS pull feed). Without this the
	// partner's key is stripped here and the upstream answers 401.
	"x-api-key",
];

const HOP_BY_HOP_RESPONSE_HEADERS = [
	"connection",
	"content-encoding",
	"content-length",
	"keep-alive",
	"proxy-authenticate",
	"proxy-authorization",
	"te",
	"trailer",
	"transfer-encoding",
	"upgrade",
];

type RouteContext = {
	params: Promise<{ path: string[] }>;
};

function buildUpstreamUrl(path: string[], search: string): string {
	const apiBase = getServerApiBaseUrl();
	const encodedPath = path.map((segment) => encodeURIComponent(segment)).join("/");
	return `${apiBase}/${encodedPath}${search}`;
}

/**
 * The MoH sign-in round trip (/auth/sso/start → Keycloak → /auth/callback) is
 * the one place the API uses a cookie: a short-lived state cookie that ties
 * the callback to the browser that started it. Only that cookie is forwarded,
 * and only on /auth paths — never the rest of the localhost jar.
 */
const SSO_COOKIE_PREFIX = "ebs_sso_";

function isAuthPath(path: string[]): boolean {
	return path[0] === "auth";
}

function ssoCookies(request: NextRequest): string {
	return request.cookies
		.getAll()
		.filter((c) => c.name.startsWith(SSO_COOKIE_PREFIX))
		.map((c) => `${c.name}=${c.value}`)
		.join("; ");
}

function getRequestHeaders(request: NextRequest, path: string[]): Headers {
	const headers = new Headers();
	for (const header of FORWARDED_REQUEST_HEADERS) {
		const value = request.headers.get(header);
		if (value) headers.set(header, value);
	}
	if (isAuthPath(path)) {
		const cookie = ssoCookies(request);
		if (cookie) headers.set("cookie", cookie);
	}
	return headers;
}

function getResponseHeaders(upstreamHeaders: Headers): Headers {
	const headers = new Headers(upstreamHeaders);
	for (const header of HOP_BY_HOP_RESPONSE_HEADERS) {
		headers.delete(header);
	}
	return headers;
}

async function getRequestBody(request: NextRequest): Promise<BodyInit | undefined> {
	if (request.method === "GET" || request.method === "HEAD") {
		return undefined;
	}

	const body = await request.arrayBuffer();
	return body.byteLength > 0 ? body : undefined;
}

async function proxyApiRequest(
	request: NextRequest,
	context: RouteContext
): Promise<Response> {
	const { path } = await context.params;
	const upstreamUrl = buildUpstreamUrl(path, request.nextUrl.search);

	try {
		const upstreamResponse = await fetch(upstreamUrl, {
			method: request.method,
			headers: getRequestHeaders(request, path),
			body: await getRequestBody(request),
			cache: "no-store",
			// Hand redirects to the browser (the MoH sign-in sends it to
			// Keycloak and back); following them here would fetch Keycloak's
			// sign-in page server-side instead.
			redirect: "manual",
		});

		return new Response(await upstreamResponse.arrayBuffer(), {
			status: upstreamResponse.status,
			statusText: upstreamResponse.statusText,
			headers: getResponseHeaders(upstreamResponse.headers),
		});
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		return Response.json(
			{
				error: "API proxy failed",
				details: `Cannot reach upstream API ${upstreamUrl}: ${message}`,
			},
			{ status: 502 }
		);
	}
}

export const GET = proxyApiRequest;
export const POST = proxyApiRequest;
export const PUT = proxyApiRequest;
export const PATCH = proxyApiRequest;
export const DELETE = proxyApiRequest;
