"use client";
// <RobotIsland agents={[...3]} activeAgentId="scout" running /> — needs: npm i three
import { useEffect, useRef } from "react";
import { createRobotIsland } from "./createRobotIsland";

export default function RobotIsland({ agents, activeAgentId, running = true, className }) {
  const box = useRef(null);
  const api = useRef(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const THREE = await import("three");
      const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
      if (cancelled || !box.current) return;
      api.current = createRobotIsland({
        THREE, RoomEnvironment, container: box.current, agents,
        onReady: () => api.current?.setActive(activeAgentId),
      });
      api.current.setActive(activeAgentId);
      api.current.setRunning(running);
    })();
    return () => { cancelled = true; api.current?.dispose(); api.current = null; };
    // the scene is built once; agent changes after mount only update state below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { api.current?.setActive(activeAgentId); }, [activeAgentId]);
  useEffect(() => { api.current?.setRunning(running); }, [running]);

  return <div ref={box} className={className} style={{ width: "100%", height: "100%" }} aria-hidden="true" />;
}
