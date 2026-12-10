import { type ComponentType, lazy, Suspense, useEffect, useState } from "react"

type Loaded<P> = ComponentType<P> | { default: ComponentType<P> }
type Options = { ssr?: boolean; loading?: ComponentType<object> }

/** Framework-free stand-in for next/dynamic. */
export function lazyClient<P extends object>(loader: () => Promise<Loaded<P>>, options: Options = {}): ComponentType<P> {
  const Lazy = lazy(async () => {
    const m = await loader()
    return { default: "default" in m ? m.default : (m as ComponentType<P>) }
  })
  const Loading = options.loading
  return function LazyClient(props: P) {
    const [mounted, setMounted] = useState(false)
    useEffect(() => setMounted(true), [])
    if (options.ssr === false && !mounted) return Loading ? <Loading /> : null
    return (
      <Suspense fallback={Loading ? <Loading /> : null}>
        <Lazy {...(props as P & object)} />
      </Suspense>
    )
  }
}
