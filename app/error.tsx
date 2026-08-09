"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="boot-screen"><div className="omega-mark large">Ω</div><h1>控制平面已安全停止</h1><p>没有副作用被提交。可以从最近的确定性状态重新加载。</p><button className="primary-button" onClick={reset}>重新恢复</button></main>;
}
