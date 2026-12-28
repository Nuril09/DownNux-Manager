//! Klien HTTP yang mengikuti pengaturan proxy.
use crate::settings::SettingsStore;
use std::sync::{Arc, Mutex};
use std::time::Duration;

pub struct Http {
    settings: Arc<SettingsStore>,
    cached: Mutex<Option<(String, reqwest::Client)>>,
}

impl Http {
    pub fn new(settings: Arc<SettingsStore>) -> Self {
        Self { settings, cached: Mutex::new(None) }
    }

    pub fn client(&self) -> reqwest::Result<reqwest::Client> {
        let proxy = self.settings.proxy();
        let mut cached = self.cached.lock().unwrap();
        if let Some((key, client)) = &*cached {
            if *key == proxy {
                return Ok(client.clone());
            }
        }
        let mut b = reqwest::Client::builder().user_agent(crate::model::USER_AGENT).connect_timeout(Duration::from_secs(10));
        if !proxy.is_empty() {
            b = b.proxy(reqwest::Proxy::all(&proxy)?);
        }
        let client = b.build()?;
        *cached = Some((proxy, client.clone()));
        Ok(client)
    }

    pub async fn get(&self, url: &str, timeout: Duration) -> reqwest::Result<reqwest::Response> {
        self.client()?.get(url).timeout(timeout).header("Accept-Language", "en-US,en;q=0.9").send().await?.error_for_status()
    }
}
