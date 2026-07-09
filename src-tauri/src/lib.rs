use calamine::{Reader, Xlsx, open_workbook_from_rs};
use polars::prelude::*;
use std::io::Cursor;
use std::sync::Mutex;
use tauri::State;
use std::sync::RwLock;

pub struct AppState {
    pub df: RwLock<Option<DataFrame>>,
}

#[tauri::command]
fn load_excel(
    file_name: String,
    file_bytes: Vec<u8>,
    state: State<AppState>
) -> Vec<String> {
    let cursor = Cursor::new(file_bytes);

    let mut workbook: Xlsx<_> = open_workbook_from_rs(cursor)
        .expect("failed to open xlsx");

    let sheet = workbook
        .worksheet_range_at(0)
        .expect("no sheets found")
        .expect("failed to read sheet");

    let mut rows = sheet.rows();

    let headers: Vec<String> = rows
        .next()
        .unwrap()
        .iter()
        .map(|c| c.to_string())
        .collect();

    let all_rows: Vec<Vec<String>> = rows
        .map(|row| row.iter().map(|c| c.to_string()).collect())
        .collect();

    let series: Vec<Series> = (0..headers.len())
        .map(|col_idx| {
            let values: Vec<String> = all_rows
                .iter()
                .map(|row| row.get(col_idx).cloned().unwrap_or_default())
                .collect();
            Series::new(headers[col_idx].as_str().into(), values)
        })
        .collect();

    let columns: Vec<Column> = series.into_iter().map(Column::from).collect();
    let df = DataFrame::new(columns).expect("failed to create dataframe");

    // Save the DataFrame into state
    *state.df.write().unwrap() = Some(df);

    // Return column names to TypeScript
    headers
}
#[tauri::command]
fn clear_file(state: State<AppState>){
    *state.df.write().unwrap() = None;
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // AppState functions as a global singleton
        // when load_excel is called, the df is overriden with an actual df
        .manage(AppState { df: RwLock::new(None) })  // register state
        .invoke_handler(tauri::generate_handler![load_excel, clear_file])
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}