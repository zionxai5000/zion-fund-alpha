import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

export const WEB_VIEWPORT =
  'width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover';

const VIEWPORT_CSS = `
html, body, #root {
  background: #04070A;
  height: 100svh;
  height: 100dvh;
  height: var(--zion-vvh, 100dvh);
  max-height: 100svh;
  max-height: 100dvh;
  max-height: var(--zion-vvh, 100dvh);
}
body { overflow: hidden; margin: 0; }
#root {
  display: flex;
  min-height: 0;
  transform: translateY(var(--zion-vv-top, 0px));
}
`;

export default function Root({ children }: PropsWithChildren) {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();
  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content={WEB_VIEWPORT} />
        <meta name="robots" content="noindex, nofollow" />
        <ScrollViewStyleReset />
        <style id="zion-viewport" dangerouslySetInnerHTML={{ __html: VIEWPORT_CSS }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
