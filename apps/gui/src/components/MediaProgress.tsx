import type { Task } from "../App";
import type { Lang } from "../i18n";

/** Video tidak dibagi per rentang byte, jadi hanya angka dari yt-dlp yang ditampilkan. */
export function MediaProgress({ task, lang }: { task: Task; lang: Lang }) {
  const en = lang === "en";
  const count = task.fragmentCount || 0;
  const finished = task.status === "completed";
  const done = finished ? count : Math.min(task.fragmentsDone || 0, count);
  const active = task.status === "downloading" ? task.activeConnections || 1 : 0;
  const segmented = count > 1;
  const pct = finished
    ? 100
    : segmented
      ? (done / count) * 100
      : task.totalBytes > 0
        ? Math.min(100, (task.completedBytes / task.totalBytes) * 100)
        : 0;

  return (
    <div className="space-y-2 text-[11px]">
      <div className="flex items-center justify-between font-medium text-[#202631] dark:text-white">
        <span>
          {segmented
            ? en ? `${done} of ${count} segments` : `${done} dari ${count} segmen`
            : en ? "Single file" : "Satu file utuh"}
        </span>
        {active > 0 && (
          <span className="text-[#218163] dark:text-[#38d49a]">
            {active} {en ? (active === 1 ? "connection" : "connections") : "koneksi"}
          </span>
        )}
      </div>
      <div className="h-[7px] bg-[#eceaf4] dark:bg-[#252838] rounded-[3px] overflow-hidden">
        <div className="h-full bg-[#6554c0] dark:bg-[#8b7ce0] transition-all duration-300" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-[10px] text-[#6e7685] dark:text-[#9ea4b5]">
        {segmented
          ? en ? "This stream is made of small segments that download in parallel." : "Stream ini terdiri dari potongan kecil yang diunduh bersamaan."
          : en ? "Video sites send the file over one connection. Picture and sound may download one after the other."
            : "Situs video mengirim filenya lewat satu koneksi. Gambar dan suara bisa diunduh bergantian."}
      </p>
    </div>
  );
}
