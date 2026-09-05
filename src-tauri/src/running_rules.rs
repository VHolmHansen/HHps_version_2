use polars::error::{PolarsError, PolarsResult};
use polars::frame::DataFrame;
use crate::{ConditionGroup, Rule};

pub fn run_rules_impl(df: DataFrame, rules : Vec<Rule>) -> PolarsResult<DataFrame>{
    let mut current = df;
    for rule in rules{
        current = match rule.operation.as_str() {
             "filter-rows" => {
                current
            },
            "remove-column" => {
                remove_columns(current, &rule.conditions)
            }
            other => {
                return Err(PolarsError::ComputeError(
                    format!("unknown operation: {other}").into(),
                ));
            }
        }
    }
    Ok(current)
}

fn remove_columns(df : DataFrame, condition_group: &ConditionGroup) -> DataFrame{
    let column_to_remove = &condition_group.conditions[0].column;
    println!("{:?}", column_to_remove);

    df
}