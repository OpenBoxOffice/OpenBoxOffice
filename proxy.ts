import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
    redirectAuthenticatedUsersFromAuthPage,
    redirectInvalidOrganizationAccess,
    redirectUsersWithActiveOrganizationFromSetup,
    redirectUsersWithoutActiveOrganizationToSetup,
    redirectSelfHostedRoot,
} from "@/lib/proxy/handlers";

const isHosted = process.env.HOSTED === "true";
const authEntryPaths = new Set(["/login", "/signup"]);
const publicAuthPaths = new Set([
    ...authEntryPaths,
    "/forgot-password",
    "/reset-password",
]);
const reservedSingleSegmentPaths = new Set([
    ...publicAuthPaths,
    "/logout",
    "/home",
    "/setup",
]);

function getOrganizationSlug(pathname: string) {
    if (reservedSingleSegmentPaths.has(pathname)) {
        return null;
    }

    const segments = pathname.split("/").filter(Boolean);

    return segments.length === 1 ? segments[0] : null;
}

export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;
    const organizationSlug = getOrganizationSlug(pathname);

    if (pathname === "/") {
        return isHosted ? NextResponse.next() : redirectSelfHostedRoot(request);
    }

    if (authEntryPaths.has(pathname)) {
        return redirectAuthenticatedUsersFromAuthPage(request);
    }

    if (pathname === "/setup") {
        return redirectUsersWithActiveOrganizationFromSetup(request);
    }

    if (pathname === "/home") {
        return redirectUsersWithoutActiveOrganizationToSetup(request);
    }

    if (organizationSlug) {
        return redirectInvalidOrganizationAccess(request, organizationSlug);
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
