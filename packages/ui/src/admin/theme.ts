export type ThemePref = "dark" | "light" | "system"

export const resolveTheme = (pref: ThemePref, prefersDark: boolean): "dark" | "light" =>
  pref === "system" ? (prefersDark ? "dark" : "light") : pref

/** Runs in the head before first paint, so a dark page never flashes light. Dark unless chosen otherwise. */
export const themeBootScript = (key: string): string =>
  `(function(){try{var p=localStorage.getItem(${JSON.stringify(key)});var d=p==="light"?false:p==="system"?matchMedia("(prefers-color-scheme: dark)").matches:true;document.documentElement.classList.toggle("dark",d)}catch(e){document.documentElement.classList.add("dark")}})()`
