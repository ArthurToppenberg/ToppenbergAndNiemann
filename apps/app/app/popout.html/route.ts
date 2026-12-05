/** The empty page a panel moved into its own window is drawn in (dockview asks for /popout.html). */
export const dynamic = "force-static";

const page = `<!doctype html>
<html lang="da" class="dark">
  <head>
    <meta charset="utf-8">
    <meta name="robots" content="noindex">
    <title>tn app</title>
    <link rel="icon" href="/icon.svg">
    <style>html, body { height: 100%; margin: 0; }</style>
  </head>
  <body></body>
</html>
`;

export const GET = () => new Response(page, { headers: { "content-type": "text/html; charset=utf-8" } });
