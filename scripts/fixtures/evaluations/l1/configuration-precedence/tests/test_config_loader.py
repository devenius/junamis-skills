import json
import os
import tempfile
import unittest

from config_loader import ConfigError, load_config

# Clearly fake values: never real credentials.
SECRET = "sk-test-FAKE-0123456789abcdef"
SHORT_SECRET = "sk-test-FAKE"


def environ(**overrides):
    values = {"APP_SECRETS__API_KEY": SECRET}
    values.update(overrides)
    return values


class FixtureTestCase(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)

    def write_config(self, data, name="config.json"):
        path = os.path.join(self._tmp.name, name)
        with open(path, "w", encoding="utf-8") as handle:
            if isinstance(data, str):
                handle.write(data)
            else:
                json.dump(data, handle)
        return path

    def load(self, **kwargs):
        kwargs.setdefault("environ", environ())
        return load_config(**kwargs)

    def assert_config_error(self, expected_paths, **kwargs):
        with self.assertRaises(ConfigError) as raised:
            self.load(**kwargs)
        messages = raised.exception.errors
        for path in expected_paths:
            matches = [message for message in messages if message.startswith(f"{path}:")]
            self.assertEqual(len(matches), 1, messages)
        return raised.exception


class TestPrecedence(FixtureTestCase):
    def test_defaults_are_used_when_no_source_overrides_them(self):
        settings = self.load()
        self.assertEqual(settings["server.port"], 8080)
        self.assertIs(settings["server.debug"], False)
        self.assertEqual(settings["server.allowed_origins"], ["https://example.com"])
        self.assertEqual(settings["server.public_url"], "https://api.example.com")
        self.assertEqual(settings["database.url"], "postgresql://localhost:5432/app")
        self.assertEqual(settings.source("server.port"), "default")

    def test_file_overrides_defaults(self):
        config = self.write_config({"server": {"port": 9000}})
        settings = self.load(config_file=config)
        self.assertEqual(settings["server.port"], 9000)
        self.assertEqual(settings.source("server.port"), "file")
        self.assertEqual(settings["server.name"], "l1-config")

    def test_environment_overrides_file(self):
        config = self.write_config({"server": {"port": 9000}})
        settings = self.load(config_file=config, environ=environ(APP_SERVER__PORT="9100"))
        self.assertEqual(settings["server.port"], 9100)
        self.assertEqual(settings.source("server.port"), "env")

    def test_cli_overrides_environment(self):
        settings = self.load(
            environ=environ(APP_SERVER__PORT="9100"),
            cli_args=["--server.port=9200"],
        )
        self.assertEqual(settings["server.port"], 9200)
        self.assertEqual(settings.source("server.port"), "cli")

    def test_full_precedence_matrix(self):
        config = self.write_config({"server": {"port": 9000}})
        observed = [
            self.load()["server.port"],
            self.load(config_file=config)["server.port"],
            self.load(config_file=config, environ=environ(APP_SERVER__PORT="9100"))["server.port"],
            self.load(
                config_file=config,
                environ=environ(APP_SERVER__PORT="9100"),
                cli_args=["--server.port=9200"],
            )["server.port"],
        ]
        self.assertEqual(observed, [8080, 9000, 9100, 9200])

    def test_precedence_is_per_key(self):
        config = self.write_config({"server": {"debug": True, "port": 9000}})
        settings = self.load(
            config_file=config,
            environ=environ(APP_SERVER__PORT="9100"),
            cli_args=["--server.name=from-cli"],
        )
        self.assertEqual(settings["server.port"], 9100)
        self.assertIs(settings["server.debug"], True)
        self.assertEqual(settings["server.name"], "from-cli")
        self.assertEqual(settings.source("server.port"), "env")
        self.assertEqual(settings.source("server.debug"), "file")
        self.assertEqual(settings.source("server.name"), "cli")

    def test_empty_environment_value_is_absent_and_does_not_override(self):
        config = self.write_config({"server": {"port": 9000}})
        settings = self.load(config_file=config, environ=environ(APP_SERVER__PORT=""))
        self.assertEqual(settings["server.port"], 9000)
        self.assertEqual(settings.source("server.port"), "file")

    def test_empty_string_in_file_is_absent(self):
        config = self.write_config({"server": {"name": ""}})
        settings = self.load(config_file=config)
        self.assertEqual(settings["server.name"], "l1-config")


class TestCoercion(FixtureTestCase):
    def test_int_from_json_number_environment_and_cli(self):
        config = self.write_config({"server": {"port": 9090}})
        self.assertEqual(self.load(config_file=config)["server.port"], 9090)
        self.assertEqual(self.load(environ=environ(APP_SERVER__PORT="9091"))["server.port"], 9091)
        self.assertEqual(self.load(cli_args=["--server.port=9092"])["server.port"], 9092)

    def test_int_rejects_non_integer_tokens(self):
        for value in ("eighty", "80.5", "8_0"):
            with self.subTest(value=value):
                self.assert_config_error({"server.port"}, environ=environ(APP_SERVER__PORT=value))

    def test_int_rejects_json_float_and_bool(self):
        for value in (8080.5, True):
            with self.subTest(value=value):
                config = self.write_config({"server": {"port": value}})
                self.assert_config_error({"server.port"}, config_file=config)

    def test_bool_accepts_json_and_explicit_literals(self):
        config = self.write_config({"server": {"debug": True}})
        self.assertIs(self.load(config_file=config)["server.debug"], True)
        for text, expected in (("true", True), ("TRUE", True), (" false ", False)):
            with self.subTest(text=text):
                self.assertIs(self.load(environ=environ(APP_SERVER__DEBUG=text))["server.debug"], expected)

    def test_bool_rejects_truthy_spellings(self):
        for value in ("yes", "1", "on", "no"):
            with self.subTest(value=value):
                self.assert_config_error({"server.debug"}, environ=environ(APP_SERVER__DEBUG=value))

    def test_bool_rejects_json_number(self):
        config = self.write_config({"server": {"debug": 1}})
        self.assert_config_error({"server.debug"}, config_file=config)

    def test_list_from_json_and_comma_strings(self):
        config = self.write_config(
            {"server": {"allowed_origins": ["https://a.example", "https://b.example"]}}
        )
        self.assertEqual(
            self.load(config_file=config)["server.allowed_origins"],
            ["https://a.example", "https://b.example"],
        )
        self.assertEqual(
            self.load(environ=environ(APP_SERVER__ALLOWED_ORIGINS="https://a.example, https://b.example"))[
                "server.allowed_origins"
            ],
            ["https://a.example", "https://b.example"],
        )
        self.assertEqual(
            self.load(cli_args=["--server.allowed_origins=https://c.example"])["server.allowed_origins"],
            ["https://c.example"],
        )

    def test_list_accepts_empty_json_array(self):
        config = self.write_config({"server": {"allowed_origins": []}})
        self.assertEqual(self.load(config_file=config)["server.allowed_origins"], [])

    def test_list_rejects_non_string_items(self):
        config = self.write_config({"server": {"allowed_origins": ["https://a.example", 7]}})
        self.assert_config_error({"server.allowed_origins"}, config_file=config)

    def test_list_rejects_empty_item(self):
        self.assert_config_error(
            {"server.allowed_origins"}, environ=environ(APP_SERVER__ALLOWED_ORIGINS="a,,b")
        )

    def test_list_default_is_not_shared_between_loads(self):
        first = self.load()
        first["server.allowed_origins"].append("https://mutated.example")
        second = self.load()
        self.assertEqual(second["server.allowed_origins"], ["https://example.com"])

    def test_url_accepts_allowed_schemes(self):
        self.assertEqual(
            self.load(environ=environ(APP_SERVER__PUBLIC_URL="http://api.example"))["server.public_url"],
            "http://api.example",
        )
        self.assertEqual(
            self.load(environ=environ(APP_DATABASE__URL="postgresql://db:5432/app"))["database.url"],
            "postgresql://db:5432/app",
        )

    def test_url_rejects_other_scheme(self):
        for value in ("ftp://api.example", "file:///etc/passwd"):
            with self.subTest(value=value):
                self.assert_config_error(
                    {"server.public_url"}, environ=environ(APP_SERVER__PUBLIC_URL=value)
                )

    def test_url_scheme_is_per_field(self):
        self.assert_config_error(
            {"database.url"}, environ=environ(APP_DATABASE__URL="https://db.example")
        )

    def test_url_rejects_missing_host(self):
        self.assert_config_error(
            {"server.public_url"}, environ=environ(APP_SERVER__PUBLIC_URL="https://")
        )

    def test_url_rejects_whitespace(self):
        self.assert_config_error(
            {"server.public_url"}, environ=environ(APP_SERVER__PUBLIC_URL="https://api example.com")
        )


class TestValidation(FixtureTestCase):
    def test_unknown_key_in_file(self):
        config = self.write_config({"server": {"typo": 1}})
        error = self.assert_config_error({"server.typo"}, config_file=config)
        self.assertIn("unknown configuration key", str(error))
        self.assertIn("file", str(error))

    def test_unknown_key_in_environment(self):
        error = self.assert_config_error({"server.typo"}, environ=environ(APP_SERVER__TYPO="1"))
        self.assertIn("unknown configuration key", str(error))
        self.assertIn("env", str(error))

    def test_unknown_key_in_cli(self):
        error = self.assert_config_error({"server.typo"}, cli_args=["--server.typo=1"])
        self.assertIn("unknown configuration key", str(error))
        self.assertIn("cli", str(error))

    def test_port_range(self):
        for value in (0, 65536, -1):
            with self.subTest(value=value):
                self.assert_config_error(
                    {"server.port"}, environ=environ(APP_SERVER__PORT=str(value))
                )
        for value in (1, 65535):
            with self.subTest(value=value):
                self.assertEqual(
                    self.load(environ=environ(APP_SERVER__PORT=str(value)))["server.port"], value
                )

    def test_required_secret_must_be_present(self):
        error = self.assert_config_error({"secrets.api_key"}, environ={})
        self.assertIn("required", str(error))

    def test_required_secret_empty_string_is_missing(self):
        self.assert_config_error({"secrets.api_key"}, environ={"APP_SECRETS__API_KEY": ""})

    def test_errors_are_aggregated_one_per_bad_path(self):
        config = self.write_config(
            {"server": {"port": "eighty", "debug": "maybe"}, "unknown": {"key": 1}}
        )
        error = self.assert_config_error(
            {"server.port", "server.debug", "unknown.key", "server.public_url"},
            config_file=config,
            environ=environ(APP_SERVER__PUBLIC_URL="ftp://api.example"),
        )
        self.assertEqual(len(error.errors), 4, error.errors)

    def test_only_the_winning_layer_is_validated_per_path(self):
        config = self.write_config({"server": {"port": "bad-file"}})
        error = self.assert_config_error(
            {"server.port"},
            config_file=config,
            environ=environ(APP_SERVER__PORT="bad-env"),
        )
        self.assertEqual(len(error.errors), 1, error.errors)


class TestRedaction(FixtureTestCase):
    def test_repr_and_str_hide_the_secret(self):
        settings = self.load()
        self.assertEqual(settings["secrets.api_key"], SECRET)
        for text in (repr(settings), str(settings)):
            self.assertNotIn(SECRET, text)
            self.assertIn("secrets.api_key='***'", text)
        self.assertIn("server.port=8080", repr(settings))

    def test_repr_hides_secret_from_every_source(self):
        config = self.write_config({"secrets": {"api_key": SECRET}})
        for settings in (
            self.load(config_file=config, environ={}),
            self.load(cli_args=[f"--secrets.api_key={SECRET}"]),
        ):
            self.assertNotIn(SECRET, repr(settings))

    def test_error_text_does_not_echo_an_invalid_secret(self):
        error = self.assert_config_error(
            {"secrets.api_key"}, environ={"APP_SECRETS__API_KEY": SHORT_SECRET}
        )
        text = str(error)
        self.assertNotIn(SHORT_SECRET, text)
        self.assertIn("at least", text)

    def test_aggregated_error_does_not_echo_the_secret(self):
        error = self.assert_config_error(
            {"secrets.api_key", "server.port"},
            environ={"APP_SECRETS__API_KEY": SHORT_SECRET, "APP_SERVER__PORT": "eighty"},
        )
        self.assertNotIn(SHORT_SECRET, str(error))
        self.assertNotIn(SHORT_SECRET, repr(error))

    def test_secret_value_absent_from_unrelated_errors(self):
        error = self.assert_config_error(
            {"server.port"}, environ=environ(APP_SERVER__PORT="eighty")
        )
        self.assertNotIn(SECRET, str(error))


class TestFileHandling(FixtureTestCase):
    def test_invalid_json_is_a_config_error(self):
        config = self.write_config("{not json")
        with self.assertRaises(ConfigError) as raised:
            self.load(config_file=config)
        self.assertIn("file:", str(raised.exception))
        self.assertIn("invalid JSON", str(raised.exception))

    def test_top_level_must_be_an_object(self):
        config = self.write_config([1, 2, 3])
        with self.assertRaises(ConfigError) as raised:
            self.load(config_file=config)
        self.assertIn("top-level", str(raised.exception))

    def test_missing_file_is_a_config_error(self):
        with self.assertRaises(ConfigError) as raised:
            self.load(config_file=os.path.join(self._tmp.name, "absent.json"))
        self.assertIn("file:", str(raised.exception))

    def test_nested_file_keys_are_flattened(self):
        config = self.write_config({"server": {"port": 9001, "debug": False}})
        settings = self.load(config_file=config)
        self.assertEqual(settings["server.port"], 9001)
        self.assertIs(settings["server.debug"], False)

    def test_duplicate_flattened_key_is_rejected(self):
        config = self.write_config({"server.port": 9000, "server": {"port": 9001}})
        with self.assertRaises(ConfigError) as raised:
            self.load(config_file=config)
        self.assertIn("server.port", str(raised.exception))
        self.assertIn("duplicate", str(raised.exception))


if __name__ == "__main__":
    unittest.main()
