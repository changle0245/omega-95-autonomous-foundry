"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <html lang="zh-CN"><body><main className="boot-screen"><h1>OMEGA 安全熔断</h1><p>全局异常已被隔离。</p><button onClick={reset}>恢复控制平面</button></main></body></html>;
}
