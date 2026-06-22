export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const getBackendBaseUrl = () => {
  const baseUrl = process.env.BACKEND_API_URL;

  if (!baseUrl) {
    throw new Error("BACKEND_API_URL is missing in .env.local");
  }

  return baseUrl.replace(/\/$/, "");
};

export const GET = async (req) => {
  try {
    const backendUrl = `${getBackendBaseUrl()}/candidate/avatar`;
    const headers = new Headers();
    const cookie = req.headers.get("cookie");

    if (cookie) headers.set("cookie", cookie);

    const response = await fetch(backendUrl, {
      headers,
      cache: "no-store",
      redirect: "manual",
    });

    const location = response.headers.get("location");

    if (response.status >= 300 && response.status < 400 && location) {
      return new Response(null, {
        status: response.status,
        headers: {
          Location: location,
          "Cache-Control": "private, no-store",
        },
      });
    }

    return new Response(await response.arrayBuffer(), {
      status: response.status,
      headers: {
        "Content-Type":
          response.headers.get("content-type") || "application/octet-stream",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return Response.json(
      {
        success: false,
        message: error.message || "Avatar request failed.",
      },
      { status: 500 }
    );
  }
};
