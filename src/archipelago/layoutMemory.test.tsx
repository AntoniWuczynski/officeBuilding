import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { IslandMemoryContext, type IslandMemory, newIslandMemory, useIslandMemory } from "./layoutMemory";

function Probe({ seen }: { readonly seen: IslandMemory[] }): null {
  seen.push(useIslandMemory());
  return null;
}

describe("useIslandMemory", () => {
  it("gives a map opened again the layout the closed one left, so islands neither rise again nor move", () => {
    const shared = newIslandMemory();
    const seen: IslandMemory[] = [];
    const first = render(<IslandMemoryContext value={shared}><Probe seen={seen} /></IslandMemoryContext>);
    seen[0]?.risen.add("repo-a");
    seen[0]?.slots.set("repo-a", { cluster: "alpha", slot: 3 });
    first.unmount();
    render(<IslandMemoryContext value={shared}><Probe seen={seen} /></IslandMemoryContext>);
    const reopened = seen[seen.length - 1];
    expect(reopened).toBe(shared);
    expect(reopened?.risen.has("repo-a")).toBe(true);
    expect(reopened?.slots.get("repo-a")).toEqual({ cluster: "alpha", slot: 3 });
  });

  it("keeps a map with no provider to itself", () => {
    const a: IslandMemory[] = [];
    const b: IslandMemory[] = [];
    render(<Probe seen={a} />);
    render(<Probe seen={b} />);
    expect(a[0]).not.toBe(b[0]);
    expect(a[a.length - 1]).toBe(a[0]);
  });
});
