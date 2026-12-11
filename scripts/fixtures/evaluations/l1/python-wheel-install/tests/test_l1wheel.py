import importlib.metadata as metadata
import pathlib
import subprocess
import sys
import unittest

import l1wheel

EXPECTED_VERSION = "1.2.3"
EXPECTED_GREETING = "hello from installed package data"


class InstalledWheelTest(unittest.TestCase):
    def test_imported_from_installed_site_packages(self):
        location = pathlib.Path(l1wheel.__file__).resolve()
        source = pathlib.Path(__file__).resolve().parents[1] / "src"
        self.assertNotIn(str(source), str(location), f"imported from source tree: {location}")
        self.assertIn("site-packages", location.parts, location)

    def test_distribution_metadata(self):
        self.assertEqual(l1wheel.__version__, EXPECTED_VERSION)
        self.assertEqual(metadata.version("l1-wheel-install"), EXPECTED_VERSION)

    def test_package_data_is_installed(self):
        self.assertEqual(l1wheel.greeting(), EXPECTED_GREETING)

    def test_console_script(self):
        script = pathlib.Path(sys.executable).with_name("l1wheel")
        self.assertTrue(script.exists(), script)
        greet = subprocess.run([str(script), "greet"], capture_output=True, text=True, check=True)
        self.assertEqual(greet.stdout.strip(), EXPECTED_GREETING)
        version = subprocess.run([str(script), "--version"], capture_output=True, text=True, check=True)
        self.assertEqual(version.stdout.strip(), EXPECTED_VERSION)

    def test_module_entry_point(self):
        result = subprocess.run([sys.executable, "-m", "l1wheel.cli", "greet"], capture_output=True, text=True, check=True)
        self.assertEqual(result.stdout.strip(), EXPECTED_GREETING)


if __name__ == "__main__":
    unittest.main()
