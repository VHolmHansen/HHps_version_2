mod running_rules;

use calamine::{Reader, Xlsx, open_workbook_from_rs, Data};
use polars::prelude::*;
use std::io::Cursor;
use std::sync::Mutex;
use tauri::State;
use std::sync::RwLock;
use chrono::NaiveDate;
use serde::{Deserialize, Serialize};
use crate::running_rules::run_rules_impl;
/*
On the ts side, there is a specific way of setting up the different rules, the following
is used fr the serializing of that
 */
// needed for Serializing
#[derive(Debug, Deserialize, Serialize)]
#[serde(rename_all = "UPPERCASE")]
enum Join {
    And,
    Or,
}
// needed for Serializing
#[derive(Debug, Deserialize, Serialize)]
struct Condition {
    column: String,
    operator: String,
    value: String,
}
// needed for Serializing
#[derive(Debug, Deserialize, Serialize)]
struct ConditionGroup {
    conditions: Vec<Condition>,
    joins: Vec<Join>,
}
// needed for Serializing
#[derive(Debug, Deserialize, Serialize)]
struct Rule {
    operation: String,
    conditions: ConditionGroup,
}
// This functions is called when run rules is called on ts side
#[tauri::command]
fn run_rules(rules: Vec<Rule>, state: State<AppState>) -> Result<(), String> {
    // because of the above things, matching other things in typescript, it can read the rules
    for rule in &rules {
        println!("{:?}", rule);
    }
    let df = {
        let guard = state.df.read().map_err(|_| "lock poisoned".to_string())?;
        guard.clone().ok_or_else(|| "no file loaded".to_string())?
    };

    let new_df = run_rules_impl(df, rules).map_err(|e| e.to_string())?;

    let mut guard = state.df.write().map_err(|_| "lock poisoned".to_string())?;
    *guard = Some(new_df);
    Ok(())
}
// the app state, i obviously holds a dataframe, because of how tauri is constructed it can send
// the dataframe across
pub struct AppState {
    pub df: RwLock<Option<DataFrame>>,
}
/*
a function for loading excel files, a big problem with rust polars is that there is no reading of excel
natively in the rust version, therefore something called calamine is used for that purpose,
 */
#[tauri::command]
fn load_excel(
    file_name: String,
    file_bytes: Vec<u8>,
    state: State<AppState>
) -> Vec<(String, String)> {
    /*
    Cursor is something from rust standard library, that gives it the seek, read and write abilities.
    This is needed later for the ability of calamine to open it. From the docs:
    "A Cursor wraps an in-memory buffer and provides it with a Seek implementation."
     */
    let cursor = Cursor::new(file_bytes);
    /*
    The rs part of it, is because it require an object that have the read seek functionality
    Calamine have the Xlsx type, that it can use, to read it, where we then have the workbook object
     */
    let mut workbook: Xlsx<_> = open_workbook_from_rs(cursor)
        .expect("failed to open xlsx");
    /*
    A function for getting a specific sheet of an xlsx file.
    As a xlsx file can have multiple sheets inside of it, this gets specifically the first one
    might need to change later, to focus on which sheet is to be used
     */
    let sheet = workbook
        .worksheet_range_at(0)
        .expect("no sheets found")
        .expect("failed to read sheet");
    // makes an iterator over all the different rows
    let mut rows = sheet.rows();
    // Finds the different titles to the different columns, by simply collecting the first row
    let headers: Vec<String> = rows
        .next()
        .unwrap()
        .iter()
        .map(|c| c.to_string())
        .collect();
    // this wants to collect the data into columns, we know this size by the headers
    let mut columns_data: Vec<Vec<Data>> = vec![vec![]; headers.len()];
    // this collects the data
    for row in rows {
        // iterates over the different rows
        for (col_idx, cell) in row.iter().enumerate() {
            // a sanity check
            if col_idx < headers.len() {
                // pushing it to the data cell
                columns_data[col_idx].push(cell.clone());
            }
        }
    }

    /*
    We need to make the data into a series such that it can be collected into a dataframe
    THe series are being build by checking what the different data types are
     */
    let series: Vec<Series> = headers.iter().enumerate().map(|(col_idx, name)| {
        let col_data = &columns_data[col_idx];

        let first_non_empty = col_data.iter().find(|c| !matches!(c, Data::Empty));

        match first_non_empty {
            Some(Data::Float(_)) | Some(Data::Int(_)) => {
                let values: Vec<Option<f64>> = col_data.iter().map(|c| match c {
                    Data::Float(f) => Some(*f),
                    Data::Int(i) => Some(*i as f64),
                    _ => None,
                }).collect();
                Series::new(name.as_str().into(), values)
            },
            _ => {
                let values: Vec<Option<String>> = col_data.iter().map(|c| match c {
                    Data::Empty => None,
                    other => Some(other.to_string()),
                }).collect();
                Series::new(name.as_str().into(), values)
            }
        }
    }).collect();

    let columns: Vec<Column> = series.into_iter().map(Column::from).collect();
    let df = DataFrame::new(columns).expect("failed to create dataframe");
    println!("{:?}", df.clone());
    // and at the end instead of just returning headers:
    let type_names: Vec<(String, String)> = headers.iter().enumerate().map(|(col_idx, name)| {
        let col_data = &columns_data[col_idx];
        let first_non_empty = col_data.iter().find(|c| !matches!(c, Data::Empty));

        let type_name = match first_non_empty {
            Some(Data::Float(_)) | Some(Data::Int(_)) => "number".to_string(),
            Some(Data::Bool(_)) => "boolean".to_string(),
            Some(Data::DateTime(_)) => "date".to_string(),
            _ => "text".to_string(),
        };

        (name.clone(), type_name)
    }).collect();

    *state.df.write().unwrap() = Some(df);

    type_names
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
        .invoke_handler(tauri::generate_handler![load_excel, clear_file, run_rules])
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

