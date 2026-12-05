import { render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MockApi } from "../api/mockApi";
import type { FloorModel } from "../components/building/Storey";
import type { Cluster } from "../state/clusters";
import type { Present } from "../state/usePresence";
import { Archipelago } from "./Archipelago";
import { buildIsland } from "./build";
import { IslandMemoryContext, type IslandMemory, newIslandMemory } from "./layoutMemory";

// jsdom has no WebGL: a renderer that draws nothing lets the scene be built.
vi.mock("three", async (orig) => ({
  ...(await orig<typeof import("three")>()),
  WebGLRenderer: class {
    domElement = document.createElement("canvas");
    setPixelRatio(): void {}
    setClearColor(): void {}
    setSize(): void {}
    render(): void {}
    dispose(): void {}
    forceContextLoss(): void {}
  },
}));
vi.mock("./build", async (orig) => {
  const real = await orig<typeof import("./build")>();
  return { ...real, buildIsland: vi.fn(real.buildIsland) };
});

const ALPHA: Cluster = { id: "alpha", label: "Alpha", kind: "project", source: null, repoIds: [] };
const floor = (id: string): Present<FloorModel> => ({
  key: id,
  phase: "here",
  item: { project: { id, name: id, path: `/work/${id}`, sessionIds: [] }, sessions: [], light: "off", counts: { active: 0, total: 0 }, pending: 0, dimmed: false, plant: false, stamp: null, cluster: ALPHA },
});

/** Opens the map on `ids`, as BuildingView does each time the islands view is shown, and returns a close. */
async function open(ids: string[], memory: IslandMemory | null): Promise<() => void> {
  const snapshot = await new MockApi().getSnapshot();
  const noop = (): void => undefined;
  const map = <Archipelago snapshot={snapshot} entries={ids.map(floor)} onGone={noop} animate={false} onEnter={noop} onOpenSession={noop} onRenameIsland={noop} onMoveSession={noop} onAddFloor={noop} onDemolish={noop} />;
  const view = render(memory === null ? map : <IslandMemoryContext value={memory}>{map}</IslandMemoryContext>);
  return () => view.unmount();
}
const lastBuilt = (id: string): string => JSON.stringify(vi.mocked(buildIsland).mock.calls.map((c) => c[0]).filter((s) => s.projectId === id).map((s) => [s.x, s.z]).at(-1));

describe("the island map opened again", () => {
  beforeEach(() => { vi.mocked(buildIsland).mockClear(); });

  it("leaves an island where it was when a repo went while the map was closed, as it would with the map open", async () => {
    const memory = newIslandMemory();
    (await open(["a", "b", "c"], memory))();
    const before = lastBuilt("c");
    (await open(["a", "c"], memory))();
    expect(lastBuilt("c")).toBe(before);
    // Without the shared memory the map starts from nothing and closes the gap, which is what made islands jump.
    (await open(["a", "c"], null))();
    expect(lastBuilt("c")).not.toBe(before);
  });

  it("does not raise again an island that already rose, and raises one that went and came back", async () => {
    const memory = newIslandMemory();
    const close = await open(["a", "b"], memory);
    await waitFor(() => expect([...memory.risen].sort()).toEqual(["a", "b"]));
    close();
    (await open(["a"], memory))();
    expect([...memory.risen]).toEqual(["a"]);
  });
});
