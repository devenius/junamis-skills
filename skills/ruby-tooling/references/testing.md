# Testing Ruby with RSpec and Minitest

## When to load this reference

Load this when setting up, reviewing or debugging a Ruby test suite, mocks, parallel runs or flaky examples.

## RSpec

```bash
bundle exec rspec --init
bundle exec rspec
bundle exec rspec spec/models/user_spec.rb:42
bundle exec rspec --seed 1234
```

Structure:

```ruby
RSpec.describe User do
  describe "#full_name" do
    subject(:user) { described_class.new(first: "Ada", last: "Lovelace") }

    it "joins the parts" do
      expect(user.full_name).to eq("Ada Lovelace")
    end

    context "when the last name is missing" do
      let(:user) { described_class.new(first: "Ada", last: nil) }

      it "returns the first name" do
        expect(user.full_name).to eq("Ada")
      end
    end
  end
end
```

- `describe` names the subject/class; `context` names a state; `it` states one behaviour.
- `let` is lazy and memoised per example; `let!` runs in `before`. `subject` is a named `let`.
- `before`/`after`/`around` hooks; `after` still runs if an example fails.
- Matchers: `eq`, `eql`, `equal`, `include`, `match`, `match_array`, `raise_error`, `change`, `have_attributes`, `be_within`.
- Mocks: `allow(obj).to receive(:m)` stubs; `expect(obj).to receive(:m)` verifies. Prefer `instance_double`, `class_double` and `object_double` so the mock checks the real interface.
- Shared examples and `it_behaves_like` reduce duplication; too much indirection hides the setup.
- `aggregate_failures` reports several expectations in one example.

Configuration (`spec/spec_helper.rb`):

```ruby
RSpec.configure do |config|
  config.expect_with(:rspec) { |c| c.syntax = :expect }
  config.mock_with(:rspec) { |m| m.verify_partial_doubles = true }
  config.disable_monkey_patching!
  config.order = :random
  Kernel.srand config.seed
end
```

- Random order plus a recorded seed makes order dependence reproducible.
- `--fail-fast` is for diagnosis; CI should run the full suite.
- Tag slow/external examples (`:slow`, `:external`) and exclude by default in `.rspec`.

## Minitest

```ruby
require "minitest/autorun"

class UserTest < Minitest::Test
  def setup
    @user = User.new(first: "Ada", last: "Lovelace")
  end

  def test_full_name
    assert_equal "Ada Lovelace", @user.full_name
  end

  def test_rejects_invalid_email
    assert_raises(ArgumentError) { @user.email = "nope" }
  end
end
```

- Assertions: `assert`, `refute`, `assert_equal`, `assert_nil`, `assert_includes`, `assert_match`, `assert_raises`, `assert_empty`, `assert_predicate`.
- `setup`/`teardown` per test; `Minitest::Spec` offers `describe`/`it` and `_().must_equal`.
- `parallelize_me!` runs test methods in parallel; only for isolated tests. `MT_CPU` controls the count.
- `minitest/test_task` generates `test`, `test:cmd`, `test:isolated` and `test:slow` Rake tasks.

## Choosing between them

- RSpec: richer DSL, expressive contexts, strong doubles.
- Minitest: plain Ruby, small, fast, shipped with Ruby as a bundled gem.
- Pick the one the project already uses. Do not run both for the same suite.

## Fast, trustworthy suites

- One behaviour per example; arrange/act/assert is visible.
- No real network, clock or randomness without control (`webmock`, `vcr`, `travel_to`, injected clocks).
- Factories/builders over large fixtures; valid data by default, explicit overrides.
- Database: transactional cleanup where the runner supports it; explicit truncation otherwise.
- Tests should fail for one reason and say why.
- Keep unit tests fast; push slow integration to a separate group.
- Avoid asserting on log strings or HTML unless that is the contract.

## Flakiness

Capture: seed, order, environment (Ruby, gems, timezone, time), and whether it fails alone or in the suite.

Common causes:

- shared mutable state between examples;
- time or timezone dependence;
- network or external service;
- random data without a seed;
- asynchronous work not awaited;
- database rows left behind;
- ordering assumptions in `Dir[...]` or hash iteration.

Fix the cause; retrying hides it. If a retry is unavoidable, record it and limit it.

## Coverage

Coverage is a guide, not a goal. Line coverage misses branches and behaviour. Use it to find untested paths, then write meaningful examples. Do not chase 100% with trivial assertions.

## Verification

- Run the suite twice with different seeds.
- Run one suspect file in isolation and in the full suite.
- Record the command and the result; never claim a suite passed without running it.
