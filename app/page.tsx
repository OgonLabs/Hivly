"use client";

import React from "react";
import { Hero } from "@/components/Hero";
import { Workspaces } from "@/components/Workspaces";
import { LocalTools } from "@/components/LocalTools";
import { Proof } from "@/components/Proof";
import { FAQ, CTA } from "@/components/FAQ";
import { usePins } from "@/hooks/usePins";
import { ALL_TOOLS } from "@/lib/catalog";

export default function HomePage() {
  const { pins, toggle: togglePin } = usePins();

  return (
    <main>
      <script
        id="cmdk-index"
        type="application/json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ALL_TOOLS) }}
      />
      <script
        dangerouslySetInnerHTML={{
          __html: `function getIndexedTools(){return JSON.parse(document.getElementById("cmdk-index").textContent).map(function(t){return Object.assign({},t,{isTool:!0});});}`,
        }}
      />
      <Hero />
      <Workspaces pins={pins} onPin={togglePin} />
      <LocalTools />
      <Proof />
      <FAQ />
      <CTA />
    </main>
  );
}
