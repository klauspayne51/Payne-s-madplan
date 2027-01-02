export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/prej/search") {
      if (request.method !== "GET") {
        return new Response("Method not allowed", { status: 405 });
      }

      const terms = url.searchParams.getAll("q");

      if (terms.length < 1 || terms.length > 20) {
        return Response.json(
          { error: "Angiv mellem 1 og 20 varer" },
          { status: 400 }
        );
      }
async fetch(request, env) {
      if (!env.PREJ_API_KEY) {
        return Response.json(
          { error: "PREJ_API_KEY mangler" },
          { status: 500 }
        );
      }

      const apiUrl = new URL(
        "https://api.prej.app/v1/products/search-batch"
      );

      terms.forEach(term => apiUrl.searchParams.append("q", term));
      apiUrl.searchParams.set("grocery", "1");
      apiUrl.searchParams.set("exclude_border_trade", "1");
      apiUrl.searchParams.set("limit", "5");

      const response = await fetch(apiUrl, {
        headers: {
          Authorization: `Bearer ${env.PREJ_API_KEY}`
        }
      });

      return new Response(response.body, {
        status: response.status,
        headers: {
          "Content-Type": "application/json"
        }
      });
    }

    return env.ASSETS.fetch(request);
  }
};
