import { OmegaApp } from "@/components/omega-app";
import { OmegaProvider } from "@/components/omega-provider";

export default function Home() {
  return (
    <OmegaProvider>
      <OmegaApp />
    </OmegaProvider>
  );
}
