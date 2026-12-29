import { useMemo } from "react";
import type { Task } from "../App";
import type { Lang } from "../i18n";

/** Bagian yang sudah terisi (0..1) tiap sel, dari bitfield aria2: hex, bit tertinggi = potongan pertama. */
function fillPerCell(bitfield: string, pieces: number, cells: number): number[] {
  const done = new Array<number>(cells).fill(0);
  const size = new Array<number>(cells).fill(0);
  for (let i = 0; i < pieces; i++) {
    const cell = Math.floor((i * cells) / pieces);
    size[cell]!++;
    if ((parseInt(bitfield[i >> 2] ?? "0", 16) >> (3 - (i & 3))) & 1) done[cell]!++;
  }
  return done.map((d, i) => d / size[i]!);
}

/** Letak data yang sudah tersimpan di dalam file. aria2 tidak melaporkan progres tiap koneksi. */
export function PieceMap({ task, lang, maxCells }: { task: Task; lang: Lang; maxCells: number }) {
  const en = lang === "en";
  const finished = task.status === "completed";
  const pieces = task.numPieces || 0;
  const known = pieces > 0 && Boolean(task.bitfield);
  const cells = useMemo(
    () => (known ? fillPerCell(task.bitfield!, pieces, Math.min(pieces, maxCells)) : []),
    [known, task.bitfield, pieces, maxCells],
  );
  const have = useMemo(() => {
    let n = 0;
    for (const c of task.bitfield || "") for (let v = parseInt(c, 16) || 0; v; v &= v - 1) n++;
    return Math.min(n, pieces);
  }, [task.bitfield, pieces]);
  const pct = finished ? 100 : task.totalBytes > 0 ? Math.min(100, (task.completedBytes / task.totalBytes) * 100) : 0;
  const active = task.status === "downloading" ? task.activeConnections || 0 : 0;

  return (
    <div className="space-y-2 text-[11px]">
      <div className="flex items-center justify-between font-medium text-[#202631] dark:text-white">
        <span>
          {finished
            ? en ? "All data saved" : "Semua data tersimpan"
            : known
              ? en ? `${have} of ${pieces} pieces` : `${have} dari ${pieces} potongan`
              : `${pct.toFixed(0)}%`}
        </span>
        {active > 0 && (
          <span className="text-[#218163] dark:text-[#38d49a]">
            {active} {en ? (active === 1 ? "connection" : "connections") : "koneksi"}
          </span>
        )}
      </div>
      {known && !finished ? (
        <div className="grid gap-[3px]" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(12px, 1fr))" }}>
          {cells.map((fill, i) => (
            <div key={i} className="h-[12px] g-track rounded-[3px] overflow-hidden">
              <div className="h-full bg-[#6554c0] dark:bg-[#8b7ce0]" style={{ width: `${fill * 100}%` }} />
            </div>
          ))}
        </div>
      ) : (
        <div className="h-[7px] g-track rounded-[3px] overflow-hidden">
          <div className="h-full bg-[#6554c0] dark:bg-[#8b7ce0] transition-all duration-300" style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}
