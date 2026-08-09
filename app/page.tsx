import type { Metadata } from "next";
import BloodGridApp from "./raktgrid-app";

export const metadata: Metadata = {
  title: "BloodGrid | Jharkhand Network Control System",
  description: "A local-first simulation and decision-support workspace for regional blood-network coordination.",
};

export default function Home() {
  return <BloodGridApp />;
}
