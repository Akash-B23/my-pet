use std::collections::HashMap;
use std::fmt::Display;
use std::time::Duration;

use chrono::{DateTime, Days, Duration as ChronoDuration, Local, NaiveDate, TimeZone, Timelike};
use reqwest::Client;
use serde::{Deserialize, Serialize};

const GITHUB_GRAPHQL_URL: &str = "https://api.github.com/graphql";
const USER_AGENT: &str = "github-streak-pet/0.1.0";
const REQUEST_TIMEOUT_SECS: u64 = 15;

const STREAK_QUERY: &str = r#"
query($username: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $username) {
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar {
        weeks {
          contributionDays {
            date
            contributionCount
          }
        }
      }
    }
  }
}
"#;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct StreakMetrics {
    pub commits_today: u32,
    pub current_streak: u32,
    pub hours_left_today: u32,
    pub last_updated_iso: String,
    pub local_date: NaiveDate,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum FetchError {
    Unconfigured,
    Offline(String),
    ApiError(String),
}

#[derive(Serialize)]
struct GraphQlRequest<'a> {
    query: &'static str,
    variables: GraphQlVariables<'a>,
}

#[derive(Serialize)]
struct GraphQlVariables<'a> {
    username: &'a str,
    from: String,
    to: String,
}

#[derive(Debug, Deserialize)]
struct GraphQlResponse {
    data: Option<GraphQlData>,
    errors: Option<Vec<GraphQlError>>,
}

#[derive(Debug, Deserialize)]
struct GraphQlError {
    message: String,
}

#[derive(Debug, Deserialize)]
struct GraphQlData {
    user: Option<UserNode>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct UserNode {
    contributions_collection: ContributionsCollection,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct ContributionsCollection {
    contribution_calendar: ContributionCalendar,
}

#[derive(Debug, Deserialize)]
pub struct ContributionCalendar {
    pub weeks: Vec<ContributionWeek>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ContributionWeek {
    pub contribution_days: Vec<ContributionDay>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ContributionDay {
    pub date: String,
    pub contribution_count: u32,
}

pub fn build_http_client() -> Client {
    Client::builder()
        .timeout(Duration::from_secs(REQUEST_TIMEOUT_SECS))
        .build()
        .unwrap_or_else(|_| Client::new())
}

/// Compute local-timezone RFC3339 `(from, to)` bounds spanning 365 local calendar days
/// (within GitHub's 1-year `contributionsCollection` limit).
pub fn compute_query_range<Tz: TimeZone>(now: &DateTime<Tz>) -> (String, String)
where
    Tz::Offset: Display,
{
    let today = now.date_naive();
    let tz = now.timezone();
    let from_date = today - Days::new(364);

    let from_dt = from_date
        .and_hms_opt(0, 0, 0)
        .and_then(|naive| tz.from_local_datetime(&naive).earliest())
        .unwrap_or_else(|| now.clone() - ChronoDuration::days(364));

    let to_dt = today
        .and_hms_opt(23, 59, 59)
        .and_then(|naive| tz.from_local_datetime(&naive).latest())
        .unwrap_or_else(|| now.clone());

    (from_dt.to_rfc3339(), to_dt.to_rfc3339())
}

/// Compute whole hours remaining until local midnight for `now`.
pub fn compute_hours_left_today<Tz: TimeZone>(now: &DateTime<Tz>) -> u32 {
    let today = now.date_naive();
    if let Some(tomorrow) = today.succ_opt() {
        if let Some(midnight_naive) = tomorrow.and_hms_opt(0, 0, 0) {
            if let Some(next_midnight) = now.timezone().from_local_datetime(&midnight_naive).earliest() {
                let secs = (next_midnight.timestamp() - now.timestamp()).max(0);
                return (secs / 3600) as u32;
            }
        }
    }
    23u32.saturating_sub(now.hour())
}

/// Compute `(commits_today, current_streak)` from a date-to-count map using `today` (local date).
pub fn calculate_streak(days: &HashMap<NaiveDate, u32>, today: NaiveDate) -> (u32, u32) {
    let commits_today = days.get(&today).copied().unwrap_or(0);
    let mut cursor = if commits_today >= 1 {
        Some(today)
    } else {
        today.pred_opt()
    };

    let mut streak = 0u32;
    while let Some(date) = cursor {
        let count = days.get(&date).copied().unwrap_or(0);
        if count >= 1 {
            streak += 1;
            cursor = date.pred_opt();
        } else {
            break;
        }
    }

    (commits_today, streak)
}

/// Parse a GraphQL `ContributionCalendar` into `StreakMetrics` evaluated at `now`.
pub fn evaluate_calendar_at<Tz: TimeZone>(
    calendar: &ContributionCalendar,
    now: &DateTime<Tz>,
) -> StreakMetrics
where
    Tz::Offset: Display,
{
    let mut days = HashMap::new();
    for week in &calendar.weeks {
        for day in &week.contribution_days {
            if let Ok(parsed_date) = NaiveDate::parse_from_str(&day.date, "%Y-%m-%d") {
                days.entry(parsed_date)
                    .and_modify(|existing: &mut u32| {
                        *existing = (*existing).max(day.contribution_count);
                    })
                    .or_insert(day.contribution_count);
            }
        }
    }

    let local_date = now.date_naive();
    let (commits_today, current_streak) = calculate_streak(&days, local_date);

    StreakMetrics {
        commits_today,
        current_streak,
        hours_left_today: compute_hours_left_today(now),
        last_updated_iso: now.to_rfc3339(),
        local_date,
    }
}

pub async fn fetch_streak(
    client: &Client,
    username: &str,
    token: &str,
) -> Result<StreakMetrics, FetchError> {
    fetch_streak_at(client, GITHUB_GRAPHQL_URL, username, token, Local::now()).await
}

async fn fetch_streak_at<Tz: TimeZone>(
    client: &Client,
    endpoint: &str,
    username: &str,
    token: &str,
    now: DateTime<Tz>,
) -> Result<StreakMetrics, FetchError>
where
    Tz::Offset: Display,
{
    let trimmed_user = username.trim();
    let trimmed_token = token.trim();
    if trimmed_user.is_empty() || trimmed_token.is_empty() {
        return Err(FetchError::Unconfigured);
    }

    let (from, to) = compute_query_range(&now);
    let body = GraphQlRequest {
        query: STREAK_QUERY,
        variables: GraphQlVariables {
            username: trimmed_user,
            from,
            to,
        },
    };

    let response = client
        .post(endpoint)
        .header(reqwest::header::USER_AGENT, USER_AGENT)
        .bearer_auth(trimmed_token)
        .json(&body)
        .send()
        .await
        .map_err(|err| {
            if err.is_connect() || err.is_timeout() || err.is_request() {
                FetchError::Offline(format!("network error contacting GitHub: {err}"))
            } else {
                FetchError::ApiError(format!("request failure: {err}"))
            }
        })?;

    let status = response.status();
    if status.is_server_error() {
        return Err(FetchError::Offline(format!(
            "GitHub returned server status {status}"
        )));
    }
    if !status.is_success() {
        return Err(FetchError::ApiError(format!(
            "GitHub API returned HTTP {status}"
        )));
    }

    let parsed: GraphQlResponse = response
        .json()
        .await
        .map_err(|err| FetchError::ApiError(format!("invalid GraphQL JSON response: {err}")))?;

    if let Some(errors) = parsed.errors {
        if !errors.is_empty() {
            let joined = errors
                .into_iter()
                .map(|e| e.message)
                .collect::<Vec<_>>()
                .join("; ");
            return Err(FetchError::ApiError(joined));
        }
    }

    let calendar = parsed
        .data
        .and_then(|d| d.user)
        .map(|u| u.contributions_collection.contribution_calendar)
        .ok_or_else(|| FetchError::ApiError("GitHub user not found".to_string()))?;

    Ok(evaluate_calendar_at(&calendar, &now))
}

#[cfg(test)]
mod tests {
    use super::*;
    use chrono::FixedOffset;

    fn day(y: i32, m: u32, d: u32) -> NaiveDate {
        NaiveDate::from_ymd_opt(y, m, d).expect("valid test date")
    }

    fn make_calendar(entries: &[(&str, u32)]) -> ContributionCalendar {
        ContributionCalendar {
            weeks: vec![ContributionWeek {
                contribution_days: entries
                    .iter()
                    .map(|(date, count)| ContributionDay {
                        date: (*date).to_string(),
                        contribution_count: *count,
                    })
                    .collect(),
            }],
        }
    }

    #[test]
    fn active_streak_with_zero_commits_today_counts_through_yesterday() {
        let mut days = HashMap::new();
        days.insert(day(2026, 12, 26), 2);
        days.insert(day(2026, 12, 27), 1);
        days.insert(day(2026, 12, 28), 4);
        days.insert(day(2026, 12, 29), 0);

        let (commits_today, current_streak) = calculate_streak(&days, day(2026, 12, 29));
        assert_eq!(commits_today, 0);
        assert_eq!(current_streak, 3);
    }

    #[test]
    fn active_streak_with_commits_today_includes_today() {
        let mut days = HashMap::new();
        days.insert(day(2026, 12, 26), 2);
        days.insert(day(2026, 12, 27), 1);
        days.insert(day(2026, 12, 28), 4);
        days.insert(day(2026, 12, 29), 3);

        let (commits_today, current_streak) = calculate_streak(&days, day(2026, 12, 29));
        assert_eq!(commits_today, 3);
        assert_eq!(current_streak, 4);
    }

    #[test]
    fn broken_streak_when_yesterday_and_today_are_zero() {
        let mut days = HashMap::new();
        days.insert(day(2026, 12, 25), 5);
        days.insert(day(2026, 12, 26), 3);
        days.insert(day(2026, 12, 27), 2);
        days.insert(day(2026, 12, 28), 0);
        days.insert(day(2026, 12, 29), 0);

        let (commits_today, current_streak) = calculate_streak(&days, day(2026, 12, 29));
        assert_eq!(commits_today, 0);
        assert_eq!(current_streak, 0);
    }

    #[test]
    fn fresh_streak_of_one_when_only_today_has_commits() {
        let mut days = HashMap::new();
        days.insert(day(2026, 12, 28), 0);
        days.insert(day(2026, 12, 29), 2);

        let (commits_today, current_streak) = calculate_streak(&days, day(2026, 12, 29));
        assert_eq!(commits_today, 2);
        assert_eq!(current_streak, 1);
    }

    #[test]
    fn local_midnight_rollover_and_timezone_offset_math() {
        // +05:30 local time: 2026-12-30 01:00+05:30 is still 2026-12-29 19:30 UTC.
        // Local streak evaluation must use Dec 30 as today, not UTC Dec 29.
        let ist = FixedOffset::east_opt(5 * 3600 + 30 * 60).expect("valid IST offset");
        let before_midnight = ist.with_ymd_and_hms(2026, 12, 29, 19, 45, 0).unwrap();
        let after_midnight = ist.with_ymd_and_hms(2026, 12, 30, 1, 0, 0).unwrap();

        let calendar = make_calendar(&[
            ("2026-12-27", 1),
            ("2026-12-28", 2),
            ("2026-12-29", 5),
            ("2026-12-30", 0),
        ]);

        let before = evaluate_calendar_at(&calendar, &before_midnight);
        assert_eq!(before.local_date, day(2026, 12, 29));
        assert_eq!(before.commits_today, 5);
        assert_eq!(before.current_streak, 3);
        assert_eq!(before.hours_left_today, 4);
        assert_eq!(before.last_updated_iso, "2026-12-29T19:45:00+05:30");

        let after = evaluate_calendar_at(&calendar, &after_midnight);
        assert_eq!(after.local_date, day(2026, 12, 30));
        assert_eq!(after.commits_today, 0);
        assert_eq!(after.current_streak, 3);
        assert_eq!(after.hours_left_today, 23);

        // Negative offset (-08:00): 2026-12-29 22:15-08:00 is 2026-12-30 06:15 UTC.
        // Local evaluation must still treat Dec 29 as today with 1h left.
        let pst = FixedOffset::west_opt(8 * 3600).expect("valid PST offset");
        let late_pst = pst.with_ymd_and_hms(2026, 12, 29, 22, 15, 0).unwrap();
        let pst_metrics = evaluate_calendar_at(&calendar, &late_pst);
        assert_eq!(pst_metrics.local_date, day(2026, 12, 29));
        assert_eq!(pst_metrics.commits_today, 5);
        assert_eq!(pst_metrics.hours_left_today, 1);

        let (from_iso, to_iso) = compute_query_range(&late_pst);
        assert!(from_iso.ends_with("-08:00"));
        assert!(to_iso.ends_with("-08:00"));
        assert!(to_iso.starts_with("2026-12-29T23:59:59"));
    }
}
