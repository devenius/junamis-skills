import unittest

from l1pkg import chunks, slugify


class TestPkg(unittest.TestCase):
    def test_slugify(self):
        self.assertEqual(slugify("Hello  World"), "hello-world")

    def test_chunks(self):
        self.assertEqual(chunks([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]])

    def test_chunks_rejects_negative(self):
        # range(0, n, -1) would return [] without the guard, so this asserts the guard itself.
        with self.assertRaisesRegex(ValueError, "size must be positive"):
            chunks([1], -1)


if __name__ == "__main__":
    unittest.main()
