"use client";

import React from "react";
import { Hero } from "@/components/Hero";
import { Workspaces } from "@/components/Workspaces";
import { LocalTools } from "@/components/LocalTools";
import { Proof } from "@/components/Proof";
import { FAQ, CTA } from "@/components/FAQ";
import { usePins } from "@/hooks/usePins";

export default function HomePage() {
  const { pins, toggle: togglePin } = usePins();

  return (
    <main>
      <Hero />
      <Workspaces pins={pins} onPin={togglePin} />
      <LocalTools />
      <Proof />
      <FAQ />
      <CTA />
    </main>
  );
}
