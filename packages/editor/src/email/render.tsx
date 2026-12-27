import { Body, Container, Head, Html, Img, render, toPlainText } from "react-email"
import type { EditorContent } from "../content"
import { Blocks, EMAIL_CLASS, STACK_CSS } from "./blocks"

// Notes React leaves for a browser page; an email has no use for them.
const REACT_MARKERS = /<!--(?:\/?\$|html|head|body)-->/g

export type RenderedEmail = { html: string; text: string }

export async function renderEmail(content: EditorContent): Promise<RenderedEmail> {
  if (content.mode === "code") return { html: content.source, text: toPlainText(content.source) }
  const { theme, blocks } = content
  const page = await render(
    <Html>
      <Head>
        {content.surface === "page" && <meta name="viewport" content="width=device-width,initial-scale=1" />}
        <style dangerouslySetInnerHTML={{ __html: STACK_CSS }} />
      </Head>
      <Body style={{ margin: 0, background: theme.page, fontFamily: theme.font, color: theme.text }}>
        <Container className={EMAIL_CLASS} style={{ maxWidth: theme.width, background: theme.body, padding: 16 }}>
          {theme.logo && <Img src={theme.logo} alt="" height={40} style={{ margin: "0 0 16px" }} />}
          <Blocks blocks={blocks} theme={theme} />
        </Container>
      </Body>
    </Html>,
  )
  const html = page.replace(REACT_MARKERS, "")
  return { html, text: toPlainText(html) }
}
