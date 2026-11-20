import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { Workspaces } from "./components/Workspaces";
import { LocalTools } from "./components/LocalTools";
import { Proof } from "./components/Proof";
import { CTA, FAQ, Footer } from "./components/Footer";
import { usePins, useTheme } from "./hooks";

export default function App() {
  const { dark, toggle } = useTheme();
  const { pins, toggle: togglePin } = usePins();

  return (
    <div className="min-h-screen overflow-x-clip">
      <Header dark={dark} onToggle={toggle} />
      <main>
        <Hero />
        <Workspaces pins={pins} onPin={togglePin} />
        <LocalTools />
        <Proof />
        <FAQ />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}
