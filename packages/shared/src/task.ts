/** Bentuk data dari API daemon. Sumber aslinya: src-tauri/daemon/src/model.rs. */
export type TaskStatus =
  | "queued"
  | "downloading"
  | "paused"
  | "retrying"
  | "merging"
  | "completed"
  | "failed"
  | "canceled";

export interface Task {
  id: string;
  url: string;
  dir: string;
  /** Bisa kosong sampai server memberi tahu. */
  filename: string;
  status: TaskStatus;
  totalBytes: number;
  completedBytes: number;
  /** byte/detik */
  speed: number;
  connections: number;
  activeConnections: number;
  /** Diunduh yt-dlp, jadi tidak dibagi per rentang byte. */
  isMedia: boolean;
  /** Segmen stream HLS/DASH; 0 jika video berupa satu file. */
  fragmentsDone: number;
  fragmentCount: number;
  source: "manual" | "browser" | "clipboard" | "cli";
  retryCount: number;
  nextRetryAt: number | null;
  error: { code: string; message: string } | null;
  createdAt: number;
  updatedAt: number;
  completedAt: number | null;
}
