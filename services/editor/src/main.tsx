import { App } from "@foundry/editor/app"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./styles.css"

// The app and this frame share an origin, so the controls follow the app's own light or dark class.
const host = window.parent.document.documentElement
const followTheme = () => document.documentElement.classList.toggle("dark", host.classList.contains("dark"))
if (host !== document.documentElement) {
  followTheme()
  new MutationObserver(followTheme).observe(host, { attributeFilter: ["class"] })
}

document.body.classList.add("admin-ui")
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
