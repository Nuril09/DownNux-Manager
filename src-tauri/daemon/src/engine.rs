//! Memilih engine: yt-dlp untuk situs media dan stream, aria2 untuk sisanya.
use crate::aria2::Aria2;
use crate::model::{JobError, JobSpec, JobStatus, RequestHeaders};
use crate::ytdlp::{YtDlp, JOB_PREFIX};
use std::sync::Arc;

pub struct Engine {
    pub aria2: Arc<Aria2>,
    pub ytdlp: Arc<YtDlp>,
}

pub fn uses_ytdlp(url: &str, headers: Option<&RequestHeaders>) -> bool {
    headers.is_some_and(|h| h.media == Some(true)) || crate::media::is_media_url(url)
}

pub fn is_ytdlp_job(id: &str) -> bool {
    id.starts_with(JOB_PREFIX)
}

impl Engine {
    pub async fn add(&self, spec: &JobSpec) -> Result<String, JobError> {
        if uses_ytdlp(&spec.url, Some(&spec.headers)) {
            self.ytdlp.add(spec).await
        } else {
            self.aria2.add(spec).await
        }
    }

    pub async fn stop_job(&self, id: &str) {
        if is_ytdlp_job(id) {
            self.ytdlp.stop_job(id).await;
        } else {
            self.aria2.stop_job(id).await;
        }
    }

    /// Status tiap job; None = job tidak dikenal lagi. Job yang engine-nya tidak menjawab dilewati.
    pub async fn status_many(&self, ids: Vec<String>) -> Vec<(String, Option<JobStatus>)> {
        let (media, files): (Vec<_>, Vec<_>) = ids.into_iter().partition(|id| is_ytdlp_job(id));
        let mut out: Vec<_> = media
            .into_iter()
            .map(|id| {
                let status = self.ytdlp.status(&id);
                (id, status)
            })
            .collect();
        if !files.is_empty() {
            match self.aria2.status_many(&files).await {
                Ok(list) => out.extend(files.into_iter().zip(list)),
                Err(e) => crate::warning!("engine", "{e}"),
            }
        }
        out
    }

    pub async fn stop(&self) {
        tokio::join!(self.aria2.stop(), self.ytdlp.stop());
    }

    pub fn version(&self) -> String {
        format!("{} + yt-dlp", self.aria2.version())
    }
}
