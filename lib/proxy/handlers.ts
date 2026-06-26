import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@/app/lib/auth";
import db from "@/app/lib/db";
import { member, organization } from "@/db/schema/auth";

const HOME_PATH = "/home";
const LOGIN_PATH = "/login";
const SETUP_PATH = "/setup";

async function getSession(request: NextRequest) {
    return auth.api.getSession({
        headers: request.headers,
    });
}

async function canAccessActiveOrganization({
    activeOrganizationId,
    userId,
}: {
    activeOrganizationId: string;
    userId: string;
}) {
    const [activeOrganization] = await db
        .select({ id: organization.id, slug: organization.slug })
        .from(organization)
        .innerJoin(member, eq(member.organizationId, organization.id))
        .where(
            and(
                eq(organization.id, activeOrganizationId),
                eq(member.userId, userId),
            ),
        )
        .limit(1);

    return activeOrganization ?? null;
}

export async function redirectSelfHostedRoot(request: NextRequest) {
    const session = await getSession(request);

    if (!session) {
        return NextResponse.redirect(new URL(LOGIN_PATH, request.url));
    }

    const activeOrganizationId = session.session.activeOrganizationId;

    if (!activeOrganizationId) {
        return NextResponse.redirect(new URL(SETUP_PATH, request.url));
    }

    const activeOrganization = await canAccessActiveOrganization({
        activeOrganizationId,
        userId: session.user.id,
    });

    const destination = activeOrganization ? HOME_PATH : SETUP_PATH;

    return NextResponse.redirect(new URL(destination, request.url));
}

export async function redirectAuthenticatedUsersFromAuthPage(request: NextRequest) {
    const session = await getSession(request);

    if (!session) {
        return NextResponse.next();
    }

    if (!session.session.activeOrganizationId) {
        return NextResponse.redirect(new URL(SETUP_PATH, request.url));
    }

    const activeOrganization = await canAccessActiveOrganization({
        activeOrganizationId: session.session.activeOrganizationId,
        userId: session.user.id,
    });

    if (!activeOrganization) {
        return NextResponse.redirect(new URL(SETUP_PATH, request.url));
    }

    return NextResponse.redirect(new URL(HOME_PATH, request.url));
}

export async function redirectUsersWithActiveOrganizationFromSetup(request: NextRequest) {
    const session = await getSession(request);

    if (!session) {
        return NextResponse.redirect(new URL(LOGIN_PATH, request.url));
    }

    const activeOrganizationId = session.session.activeOrganizationId;

    if (!activeOrganizationId) {
        return NextResponse.next();
    }

    const activeOrganization = await canAccessActiveOrganization({
        activeOrganizationId,
        userId: session.user.id,
    });

    if (activeOrganization) {
        return NextResponse.redirect(new URL(HOME_PATH, request.url));
    }

    return NextResponse.next();
}

export async function redirectUsersWithoutActiveOrganizationToSetup(request: NextRequest) {
    const session = await getSession(request);

    if (!session) {
        return NextResponse.redirect(new URL(LOGIN_PATH, request.url));
    }

    const activeOrganizationId = session.session.activeOrganizationId;

    if (!activeOrganizationId) {
        return NextResponse.redirect(new URL(SETUP_PATH, request.url));
    }

    const activeOrganization = await canAccessActiveOrganization({
        activeOrganizationId,
        userId: session.user.id,
    });

    if (!activeOrganization) {
        return NextResponse.redirect(new URL(SETUP_PATH, request.url));
    }

    return NextResponse.next();
}

export async function redirectInvalidOrganizationAccess(
    request: NextRequest,
    slug: string,
) {
    const session = await getSession(request);

    if (!session) {
        return NextResponse.redirect(new URL(LOGIN_PATH, request.url));
    }

    const activeOrganizationId = session.session.activeOrganizationId;

    if (!activeOrganizationId) {
        return NextResponse.redirect(new URL(SETUP_PATH, request.url));
    }

    const activeOrganization = await canAccessActiveOrganization({
        activeOrganizationId,
        userId: session.user.id,
    });

    if (!activeOrganization) {
        return NextResponse.redirect(new URL(SETUP_PATH, request.url));
    }

    if (activeOrganization.slug !== slug) {
        return NextResponse.redirect(new URL(HOME_PATH, request.url));
    }

    return NextResponse.next();
}
