import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HorizonRoadmap } from "../src";
import "../src/styles.css";
import { openEndedData, releaseData } from "./sampleData";

function App() {
  return (
    <div className="wrap">
      <h1>Horizon — visual roadmap demo</h1>
      <section>
        <h2>Release mode · light · URL-synced</h2>
        <HorizonRoadmap data={releaseData} syncUrl showLinearLinks height={520} />
      </section>
      <section>
        <h2>Open-ended mode · dark · detail mode on</h2>
        <HorizonRoadmap
          data={openEndedData}
          theme="dark"
          defaultDetailMode
          height={520}
        />
      </section>
      <section>
        <h2>Loading skeleton</h2>
        <HorizonRoadmap data={{ initiatives: [], projects: [] }} loading height={280} />
      </section>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
