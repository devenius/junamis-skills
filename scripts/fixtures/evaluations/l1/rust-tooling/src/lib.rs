pub fn parse_port(input: &str) -> Result<u16, String> {
    let port: u16 = input.trim().parse().map_err(|_| format!("invalid port: {input}"))?;
    if port == 0 {
        return Err("port must be non-zero".into());
    }
    Ok(port)
}

pub fn dedup_keep_order(items: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for item in items {
        if !out.iter().any(|x| x == item) {
            out.push((*item).to_string());
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_valid_port() {
        assert_eq!(parse_port(" 8080 "), Ok(8080));
    }

    #[test]
    fn rejects_zero() {
        assert!(parse_port("0").is_err());
    }

    #[test]
    fn rejects_garbage() {
        assert!(parse_port("http").is_err());
    }

    #[test]
    fn dedups_in_order() {
        assert_eq!(dedup_keep_order(&["b", "a", "b"]), vec!["b", "a"]);
    }
}
