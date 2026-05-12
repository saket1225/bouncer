use crate::types::PersistedState;
use anyhow::{Context, Result};
use std::fs::{self, File};
use std::io::Write;
use std::path::PathBuf;

const APP_DIR: &str = "Bouncer";
const FILE: &str = "data.json";

pub fn data_dir() -> Result<PathBuf> {
    let base = dirs::data_local_dir()
        .or_else(dirs::data_dir)
        .context("could not locate user data dir")?;
    let dir = base.join(APP_DIR);
    fs::create_dir_all(&dir).context("creating Bouncer data dir")?;
    Ok(dir)
}

fn file_path() -> Result<PathBuf> {
    Ok(data_dir()?.join(FILE))
}

pub fn load() -> Result<PersistedState> {
    let path = file_path()?;
    if !path.exists() {
        return Ok(PersistedState::default());
    }
    let bytes = fs::read(&path).with_context(|| format!("reading {}", path.display()))?;
    if bytes.is_empty() {
        return Ok(PersistedState::default());
    }
    let st: PersistedState =
        serde_json::from_slice(&bytes).context("parsing persisted state — file may be corrupt")?;
    Ok(st)
}

pub fn save(state: &PersistedState) -> Result<()> {
    let path = file_path()?;
    let tmp = path.with_extension("json.tmp");
    let bytes = serde_json::to_vec_pretty(state)?;
    {
        let mut f = File::create(&tmp).with_context(|| format!("creating {}", tmp.display()))?;
        f.write_all(&bytes)?;
        f.sync_all()?;
    }
    fs::rename(&tmp, &path).context("atomic rename of data.json")?;
    Ok(())
}
