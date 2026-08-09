import Link from "next/link";

export default function NotFound() {
  return <main className="boot-screen"><div className="omega-mark large">404</div><h1>该坐标不在服务图中</h1><p>没有执行任何变更。</p><Link className="primary-button" href="/">返回任务控制台</Link></main>;
}
