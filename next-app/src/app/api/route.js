
const backendUrl =
  process.env.NEST_API_URL ||
  process.env.NEXT_PUBLIC_NEST_API_URL ||
  "http://localhost:3001";

async function forwardRequest(request, action) {
  try {
    const endpoints = {
      login: { method: "POST", path: "login" },
      register: { method: "POST", path: "register" },
      profile: { method: request.method, path: "profile" },
      logout: { method: "POST", path: "logout" },
      deactivate: { method: "POST", path: "deactivate" },
    };

    const endpoint = endpoints[action];

    if (!endpoint || endpoint.method !== request.method) {
      return Response.json(
        { success: false, message: "Invalid API action." },
        { status: 400 }
      );
    }

    const headers = new Headers();

    const contentType = request.headers.get("content-type");
    if (contentType) headers.set("Content-Type", contentType);

    // Forward the browser's session cookie to NestJS.
    const cookie = request.headers.get("cookie");
    if (cookie) headers.set("Cookie", cookie);

    const options = {
      method: request.method,
      headers,
      cache: "no-store",
    };

    if (!["GET", "HEAD"].includes(request.method)) {
      options.body = await request.arrayBuffer();
    }

    const response = await fetch(
      `${backendUrl}/api/auth/${endpoint.path}`,
      options
    );

    const body = await response.arrayBuffer();

    const responseHeaders = new Headers({
      "Content-Type":
        response.headers.get("content-type") || "application/json",
    });

    // Return the NestJS session cookie to the browser.
    const setCookie = response.headers.get("set-cookie");

    if (setCookie) {
      responseHeaders.set("Set-Cookie", setCookie);
    }

    return new Response(body, {
      status: response.status,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error("Authentication proxy error:", error);

    return Response.json(
      {
        success: false,
        message: "Unable to connect to the authentication server.",
      },
      { status: 502 }
    );
  }
}

export async function GET(request) {
  const action = new URL(request.url).searchParams.get("action");
  return forwardRequest(request, action);
}

export async function POST(request) {
  const action = new URL(request.url).searchParams.get("action");
  return forwardRequest(request, action);
}

export async function PATCH(request) {
  const action = new URL(request.url).searchParams.get("action");
  return forwardRequest(request, action);
}
