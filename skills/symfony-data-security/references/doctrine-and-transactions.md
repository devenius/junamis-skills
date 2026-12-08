# Doctrine and transactions

Deep dive for `symfony-data-security`. Confirm the Doctrine ORM and Symfony versions before relying on a method; ORM 3 differs from ORM 2.

## Mapping with attributes

```php
#[ORM\Entity(repositoryClass: ProductRepository::class)]
#[ORM\Table(name: 'product')]
class Product
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 180, unique: true)]
    private string $sku;

    #[ORM\ManyToOne(inversedBy: 'products')]
    #[ORM\JoinColumn(nullable: false)]
    private ?Category $category = null;

    #[ORM\OneToMany(mappedBy: 'product', targetEntity: LineItem::class)]
    private Collection $lineItems;
}
```

- ORM 3 supports attribute mapping only; annotations are gone.
- Use `Collection<int, LineItem>` for to-many relations and initialize in the constructor.
- Choose `fetch: 'EAGER'`/`'EXTRA_LAZY'` deliberately; the default lazy mode causes N+1 when iterated per row.

## Repositories

```php
/** @extends ServiceEntityRepository<Product> */
final class ProductRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Product::class);
    }

    /** @return list<Product> */
    public function findExpensive(int $min): array
    {
        return $this->createQueryBuilder('p')
            ->andWhere('p.price > :min')
            ->setParameter('min', $min)
            ->orderBy('p.price', 'ASC')
            ->getQuery()
            ->getResult();
    }
}
```

Repositories are autowired by type. Keep query construction there, not in controllers.

## Unit of work and flush

- `persist($entity)` schedules an insert/update; `flush()` executes all pending changes in one transaction.
- Managed entities are tracked: after `find()`, changing a property and calling `flush()` updates it without `persist()`.
- `remove()` schedules a delete; cascade settings decide related rows.
- Do not `flush()` inside a loop. Batch, then flush once per logical unit.
- After a failed flush the entity manager is closed; you must reset it (`ManagerRegistry::resetManager()`), not reuse it.

## Transactions

```php
$em->wrapInTransaction(function ($em) use ($order): void {
    $em->persist($order);
    // no mail, HTTP call or file write here
});
```

- A single `flush()` is atomic for the changes it writes, but several flushes are not one transaction.
- Keep the boundary at the application service that owns the use case, not the controller and not the repository.
- Side effects after commit:

```php
$em->wrapInTransaction(function ($em) use ($order, $outbox): void {
    $em->persist($order);
    $em->persist($outbox->record(new OrderPlaced($order->getId()))); // same transaction
});
// a worker dispatches OrderPlaced after commit
```

- Isolation level and lock behavior are engine concerns; see `database-transactions`.

## Migrations

```bash
php bin/console make:migration
php bin/console doctrine:migrations:status
php bin/console doctrine:migrations:migrate --dry-run
php bin/console doctrine:migrations:migrate
```

- Always read the generated SQL. A property type change can appear as `DROP` + `ADD`, losing data.
- Renames must be written explicitly (`RENAME COLUMN`), not inferred.
- Make migrations reversible or document why not, and back up before running on production.
- Long `ALTER TABLE` operations lock tables; plan online DDL or a maintenance window.
- `doctrine:schema:update --force` is for local experiments only, never production.

## Validation coupling

Doctrine metadata can auto-map a few constraints (`nullable=false` → `NotNull`, `unique=true` → `UniqueEntity`, `length` → `Length`) when `framework.validation.auto_mapping` includes the entities. Treat this as a safety net: add explicit constraints for user input and use DTOs for request payloads so entities are not mass-assigned.

## Testing the data layer

- Use a dedicated test database and reset it between tests (migrations or schema tool in `test` env).
- Fixtures or factories create known state; assertions check rows, not only the response.
- For authorization tests, assert the row is unchanged after a denied request, not merely that the status code was 403.
