import unittest

from l1pkg import chunks, slugify


class TestPkg(unittest.TestCase):
    def test_slugify(self):
        self.assertEqual(slugify("Hello  World"), "hello-world")

    def test_chunks(self):
        self.assertEqual(chunks([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]])

    def test_chunks_rejects_zero(self):
        with self.assertRaises(ValueError):
            chunks([1], 0)


if __name__ == "__main__":
    unittest.main()
