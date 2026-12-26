import { NextResponse, type NextRequest } from "next/server";
import { authorizeAdminApiRequest } from "@/lib/auth/adminAuthorization";

export async function GET(request: NextRequest) {
  const requestedStoreId = request.nextUrl.searchParams.get("storeId");

  const auth = await authorizeAdminApiRequest({
    targetStoreId: requestedStoreId,
  });

  if (!auth.ok) {
    return auth.response;
  }

  return NextResponse.json({
    authorized: true,
    user: {
      id: auth.user.id,
      email: auth.user.email,
    },
    store: {
      id: auth.store.id,
      store_name: auth.store.store_name,
      slug: auth.store.slug,
    },
    permissions: auth.permissions,
  });
}