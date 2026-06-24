import { useEffect, useRef } from 'react';
import { World } from '../pixi/World';
import type { TownEvent, TownSnapshot } from '../api/types';

interface Props {
  snapshot: TownSnapshot | null;
  events: TownEvent[];
  selectedId: number | null;
  onSelect: (id: number | null) => void;
}

export function GameStage({ snapshot, events, selectedId, onSelect }: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<World | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    if (!hostRef.current) return;
    const w = new World({
      host: hostRef.current,
      onSelect: (id) => onSelectRef.current(id),
    });
    worldRef.current = w;
    let cancelled = false;
    void w.init().then(() => {
      if (cancelled) {
        w.destroy();
        worldRef.current = null;
      }
    });
    return () => {
      cancelled = true;
      w.destroy();
      worldRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (snapshot && worldRef.current) {
      worldRef.current.applySnapshot(snapshot);
    }
  }, [snapshot]);

  useEffect(() => {
    if (events && worldRef.current) {
      worldRef.current.applyEvents(events);
    }
  }, [events]);

  useEffect(() => {
    if (worldRef.current) {
      worldRef.current.setSelected(selectedId);
      if (selectedId != null) worldRef.current.focusAgent(selectedId);
    }
  }, [selectedId]);

  return <div ref={hostRef} className="w-full h-full" />;
}
